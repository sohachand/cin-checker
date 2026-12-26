/* Screen behaviour. All pasted text is written with textContent, never as HTML. */
(function () {
  "use strict";
  var PAGE = 100, CHUNK = 500;
  var $ = function (id) { return document.getElementById(id); };
  var results = [], filter = "all", page = 0, run = 0;

  var EXAMPLE = ["L17110MH1973PLC019786", "u62099dc2026ptc471612", "U47721ME2026PTC475632", "AAA-1234",
    "AAA1234", "U62O99DC2026PTC471612", "L17110MH1973PLC01978", "", "L17110MH1973PLC019786"].join("\n");

  function el(tag, text, cls) {
    var e = document.createElement(tag);
    if (text !== undefined) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  }

  function stop() { run++; $("progress").hidden = true; }

  function reset() {
    stop();
    results = [];
    $("results").hidden = true;
    $("message").textContent = "";
  }

  function start() {
    reset();
    var lines = $("input").value.split(/\r\n|\r|\n/);
    var mine = run, check = CinCheck.createChecker(), i = 0;
    $("progress").hidden = false;
    $("message").textContent = "Checking\u2026";
    (function step() {
      if (mine !== run) return; // a newer check or Clear cancelled this one
      var end = Math.min(i + CHUNK, lines.length);
      for (; i < end; i++) {
        if (CinCheck.clean(lines[i]).value) results.push(check(lines[i], i + 1));
      }
      $("progress").value = 100 * i / lines.length;
      if (i < lines.length) { setTimeout(step, 0); return; }
      finish();
    })();
  }

  function finish() {
    $("progress").hidden = true;
    if (!results.length) {
      $("message").textContent = "Nothing to check yet. Paste at least one number, or press \u201CTry an example\u201D.";
      $("input").focus();
      return;
    }
    $("message").textContent = "Checked " + results.length.toLocaleString() +
      (results.length === 1 ? " number." : " numbers.") + " Blank lines are skipped.";
    filter = "all"; page = 0;
    $("results").hidden = false;
    render();
  }

  function visible() {
    return filter === "all" ? results : results.filter(function (r) { return r.status === filter; });
  }

  var LABEL = { valid: "\u2713 Valid", warning: "! Check", invalid: "\u2717 Invalid" };

  function cell(label, text, cls, note) {
    var td = el("td"), span = el("span", text || "\u2014", cls);
    td.setAttribute("data-label", label);
    if (note) span.appendChild(el("span", note, "small"));
    td.appendChild(span);
    return td;
  }

  function render() {
    var counts = { all: results.length, valid: 0, warning: 0, invalid: 0 };
    results.forEach(function (r) { counts[r.status]++; });
    var names = { all: "All", valid: "Valid", warning: "Check", invalid: "Invalid" };
    $("filters").textContent = "";
    Object.keys(names).forEach(function (key) {
      var b = el("button", names[key] + " (" + counts[key].toLocaleString() + ")");
      b.setAttribute("aria-pressed", String(filter === key));
      b.onclick = function () { filter = key; page = 0; render(); };
      $("filters").appendChild(b);
    });

    var list = visible(), pages = Math.max(1, Math.ceil(list.length / PAGE));
    var body = document.createDocumentFragment();
    list.slice(page * PAGE, (page + 1) * PAGE).forEach(function (r) {
      var tr = el("tr", undefined, r.status);
      var chars = Array.from(r.value);
      var shown = chars.length > 60 ? chars.slice(0, 60).join("") + "\u2026" : r.value;
      tr.appendChild(cell("Line", String(r.line)));
      tr.appendChild(cell("Number", shown, r.value.length > 22 ? "number long" : "number"));
      tr.appendChild(cell("Result", LABEL[r.status], "badge"));
      tr.appendChild(cell("Kind", r.kind));
      tr.appendChild(cell("Listing", r.listing));
      tr.appendChild(cell("State", r.state));
      tr.appendChild(cell("Year", r.year));
      tr.appendChild(cell("Company type", r.type, "", r.typeNote));
      body.appendChild(tr);

      var ul = el("ul");
      r.errors.forEach(function (m) { ul.appendChild(el("li", m, "error")); });
      if (r.suggestion) ul.appendChild(el("li", "Did you mean " + r.suggestion + "?", "note"));
      r.warnings.forEach(function (m) { ul.appendChild(el("li", m, "warn")); });
      r.notes.forEach(function (m) { ul.appendChild(el("li", m, "note")); });
      if (ul.children.length) {
        tr.className += " has-detail";
        var extra = el("tr", undefined, "detail " + r.status), td = el("td");
        td.colSpan = 8;
        td.appendChild(ul);
        extra.appendChild(td);
        body.appendChild(extra);
      }
    });
    $("rows").textContent = "";
    $("rows").appendChild(body);
    $("page").textContent = list.length ? "Page " + (page + 1) + " of " + pages : "Nothing in this group";
    $("prev").disabled = page === 0;
    $("next").disabled = page >= pages - 1;
  }

  // Stops spreadsheet programs from running pasted text as a formula
  function csv(v) {
    v = String(v);
    if (/^[=+\-@\t\r]/.test(v)) v = "'" + v;
    return '"' + v.replace(/"/g, '""') + '"';
  }

  function download() {
    var head = ["Line", "Input", "Number", "Result", "Kind", "Listing", "State", "Year",
      "Company type", "Type note", "Errors", "Warnings", "Suggestion"];
    var out = [head.map(csv).join(",")];
    results.forEach(function (r) {
      out.push([r.line, r.input, r.value, r.status, r.kind, r.listing, r.state, r.year, r.type,
        r.typeNote, r.errors.join("; "), r.warnings.join("; "), r.suggestion].map(csv).join(","));
    });
    var a = el("a");
    a.href = URL.createObjectURL(new Blob(["\uFEFF" + out.join("\r\n")], { type: "text/csv" }));
    a.download = "cin-results.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  $("check").onclick = start;
  $("example").onclick = function () { $("input").value = EXAMPLE; start(); };
  $("clear").onclick = function () { $("input").value = ""; reset(); $("input").focus(); };
  $("prev").onclick = function () { page--; render(); $("filters").scrollIntoView(); };
  $("next").onclick = function () { page++; render(); $("filters").scrollIntoView(); };
  $("download").onclick = download;
  $("input").addEventListener("keydown", function (e) {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) start();
  });
})();
