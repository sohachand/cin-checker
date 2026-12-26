/* Validation rules only: no screen code in this file. */
(function (root) {
  "use strict";
  var C = typeof module !== "undefined" ? require("./codes.js") : root.CinCodes;
  var has = function (obj, key) { return Object.prototype.hasOwnProperty.call(obj, key); };

  function clean(raw) {
    var notes = [], s = String(raw), t;
    t = s.replace(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g, "").trim();
    if (t !== s.trim()) notes.push("Removed invisible characters");
    s = t;
    t = s.replace(/^["'\u201C\u2018]+|["'\u201D\u2019,;]+$/g, "").trim();
    if (t !== s) notes.push("Removed surrounding quotes or commas");
    s = t;
    t = s.replace(/\s+/g, "");
    if (t !== s) notes.push("Removed spaces");
    s = t;
    t = s.replace(/[\u2010-\u2015\u2212]/g, "-");
    if (t !== s) notes.push("Changed a long dash to a hyphen");
    s = t;
    t = s.replace(/[a-z]/g, function (c) { return c.toUpperCase(); });
    if (t !== s) notes.push("Converted to capital letters");
    return { value: t, notes: notes };
  }

  function quote(v) { return v ? "\u201C" + v + "\u201D" : "nothing"; }

  function digitsProblem(label, v, n) {
    if (v.length === n && /^\d+$/.test(v)) return null;
    var msg = label + " must be " + n + " digits, found " + quote(v);
    if (/O/.test(v)) msg += " (letter O where the digit 0 may be meant)";
    if (/I/.test(v)) msg += " (letter I where the digit 1 may be meant)";
    return msg;
  }

  // The six parts of a CIN: [key, start, end, check]
  var PARTS = [
    ["listing", 0, 1, function (v) {
      return v === "L" || v === "U" ? null :
        "1st character must be L (listed) or U (unlisted), found " + quote(v);
    }],
    ["industry", 1, 6, function (v) { return digitsProblem("Industry code (characters 2-6)", v, 5); }],
    ["state", 6, 8, function (v) {
      if (has(C.STATES, v)) return null;
      var msg = "Unknown state code (characters 7-8): " + quote(v);
      if (has(C.STATE_HINTS, v)) msg += ". Did you mean " + C.STATE_HINTS[v] + "?";
      return msg;
    }],
    ["year", 8, 12, function (v, year) {
      var p = digitsProblem("Year of incorporation (characters 9-12)", v, 4);
      if (p) return p;
      if (+v > year) return "Year " + v + " is in the future";
      if (+v < 1850) return "Year " + v + " is before 1850, too early for an Indian company";
      return null;
    }],
    ["type", 12, 15, function (v) {
      return has(C.TYPES, v) ? null : "Unknown company type (characters 13-15): " + quote(v);
    }],
    ["reg", 15, 21, function (v) { return digitsProblem("Registration number (characters 16-21)", v, 6); }]
  ];

  var FULL_WIDTH = /[\uFF01-\uFF5E]/;

  // The value of a digit in any script: each script's digits run 0 to 9 in order
  function digitValue(c) {
    var code = c.codePointAt(0), start = code;
    while (/\p{Nd}/u.test(String.fromCodePoint(start - 1))) start--;
    return String((code - start) % 10);
  }
  function isOtherDigit(c) { return /[^\x00-\x7F]/.test(c) && /\p{Nd}/u.test(c); }

  // Turns full-width characters and other scripts' digits into normal ones and drops emoji and other
  // non-English symbols, so that the rest of the number can still be checked
  function plain(s) {
    return Array.from(s).map(function (c) {
      if (FULL_WIDTH.test(c)) return c.normalize("NFKC").toUpperCase();
      if (isOtherDigit(c)) return digitValue(c);
      return /[^\x00-\x7F]/.test(c) && /[\p{S}\uFE0F\u20E3]/u.test(c) ? "" : c;
    }).join("");
  }

  // How many complete CINs or LLPINs were typed on one line
  function numbersOnLine(raw) {
    return String(raw).replace(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g, "")
      .replace(/[\u2010-\u2015\u2212]/g, "-").toUpperCase()
      .split(/[\s,;|"'\u201C\u201D]+/)
      .filter(function (w) {
        if (/^[A-Z]{3}-?\d{4}$/.test(w)) return true;
        return /^[LU][A-Z0-9-]{18,25}$/.test(w) && w.replace(/\D/g, "").length >= 8;
      }).length;
  }

  var NOT_A_NUMBER = "This is not a CIN or LLPIN (a CIN has 21 characters, an LLPIN looks like AAA-1234)";

  function badCharacters(s, allowed) {
    var found = [];
    Array.from(s).forEach(function (c, i) {
      if (allowed.test(c)) return;
      var text = quote(c) + " at position " + (i + 1);
      if (FULL_WIDTH.test(c)) {
        text = "full-width " + text + " (it looks like " + quote(c.normalize("NFKC")) +
          " but is a different character)";
      } else if (isOtherDigit(c)) {
        var script = /\p{Script=Devanagari}/u.test(c) ? "a Hindi" : "a non-English";
        text += " (" + script + " digit, type " + digitValue(c) + " instead)";
      }
      found.push(text);
    });
    if (!found.length) return null;
    var shown = found.slice(0, 5).join(", ");
    if (found.length > 5) shown += " and " + (found.length - 5) + " more";
    return "Characters that are not allowed: " + shown;
  }

  // Swap O/0 and I/1 according to what each position expects
  function lookalikeFix(s, isLetterAt) {
    return s.split("").map(function (c, i) {
      if (isLetterAt(i)) return c === "0" ? "O" : c === "1" ? "I" : c;
      return c === "O" ? "0" : c === "I" ? "1" : c;
    }).join("");
  }

  function checkCin(s, r, year) {
    r.kind = "Company";
    var bad = badCharacters(s, /[A-Z0-9]/);
    if (bad) r.errors.push(bad);

    if (s.length === 21) {
      PARTS.forEach(function (p) {
        var v = s.slice(p[1], p[2]), problem = p[3](v, year);
        if (problem) { r.errors.push(problem); return; }
        if (p[0] === "listing") r.listing = v === "L" ? "Listed" : "Unlisted";
        if (p[0] === "state") { r.state = C.STATES[v]; r.stateCode = v; }
        if (p[0] === "year") r.year = v;
        if (p[0] === "type") {
          r.type = C.TYPES[v].name; r.typeCode = v;
          if (!C.TYPES[v].confirmed) r.typeNote = "Not fully confirmed";
        }
        if (p[0] === "reg" && v === "000000") r.warnings.push("Registration number is all zeros");
      });
      if (r.stateCode === "LA") r.warnings.push("LA for Ladakh is not verified; LH may be the correct code");
      if (C.NEW_CODES.indexOf(r.stateCode) !== -1 && r.year && +r.year < C.NEW_CODE_YEAR) {
        r.warnings.push("Suspicious: registrar code " + r.stateCode + " started in " +
          C.NEW_CODE_YEAR + " but the year is " + r.year);
      }
      if (r.listing === "Listed" && r.typeCode && r.typeCode !== "PLC") {
        r.warnings.push("Unusual: marked listed (L) but the type is " + r.typeCode + ", not PLC");
      }
      return;
    }

    var diff = s.length - 21;
    r.errors.unshift("Wrong length: " + s.length + " characters, a CIN has 21 (" +
      Math.abs(diff) + (diff < 0 ? " missing" : " too many") + ")");
    // A missing or extra character shifts everything after it. Read each part
    // from the left and from the right, and report it only if both fail.
    PARTS.forEach(function (p) {
      var left = p[3](s.slice(p[1], p[2]), year);
      if (!left) return;
      var from = p[1] + diff;
      if (from >= 0 && !p[3](s.slice(from, p[2] + diff), year)) return;
      r.errors.push(left);
    });
  }

  // One message for each side of the hyphen that is wrong
  function llpinSides(before, after) {
    var out = [];
    function side(v, ok, only, need) {
      if (ok.test(v)) return;
      var msg = "An LLPIN needs " + need + ", found " + (only.test(v) ? v.length : quote(v));
      if (only === DIGITS && /O/.test(v)) msg += " (letter O where the digit 0 may be meant)";
      if (only === DIGITS && /I/.test(v)) msg += " (letter I where the digit 1 may be meant)";
      out.push(msg);
    }
    side(before, /^[A-Z]{3}$/, LETTERS, "3 letters before the hyphen");
    side(after, /^\d{4}$/, DIGITS, "4 digits after the hyphen");
    return out;
  }
  var LETTERS = /^[A-Z]*$/, DIGITS = /^\d*$/;

  function checkLlpin(s, r) {
    r.kind = "LLP";
    if (/^[A-Z]{3}-\d{4}$/.test(s)) return;

    var parts = s.split("-"), core = parts.join("");
    if (parts.length === 2) {
      // Right letters and digits, only the hyphen is in the wrong spot
      if (/^[A-Z]{3}\d{4}$/.test(core)) {
        r.errors.push("Hyphen is in the wrong place: it goes after the 3rd letter");
      } else {
        r.errors = r.errors.concat(llpinSides(parts[0], parts[1]));
      }
      return;
    }

    r.errors.push(parts.length === 1 ?
      "Missing hyphen: an LLPIN is written like AAA-1234" :
      "Too many hyphens: there must be exactly one");
    if (/^[A-Z]{3}\d{4}$/.test(core)) return;
    var split = core.match(/^([A-Z]*)(\d*)$/);
    if (split) {
      r.errors = r.errors.concat(llpinSides(split[1], split[2]));
    } else {
      var bad = badCharacters(s, /[A-Z0-9-]/);
      r.errors.push(bad || "An LLPIN is 3 letters, a hyphen and 4 digits");
    }
  }

  function checkOne(s, r, year) {
    var llpinLike = /^[A-Z]{3}-?\d{4}$/.test(s) ||
      (s.length <= 12 && s.indexOf("-") !== -1) ||
      (s.length <= 10 && /^[A-Z]{2,4}[0-9OI]{2,6}$/.test(s));

    var symbols = (s.match(/[^A-Z0-9\-._\/\\]/g) || []).length;

    if (!s) {
      r.errors.push("Nothing to check");
    } else if (/^F\d{5}$/.test(s)) {
      r.errors.push("Looks like a foreign company registration number (FCRN), which this tool does not check");
    } else if (symbols >= 3) {
      r.errors.push(NOT_A_NUMBER);
    } else if (llpinLike) {
      checkLlpin(s, r);
      if (r.errors.length) {
        var core = s.replace(/-/g, "");
        if (core.length === 7) {
          var fixed = lookalikeFix(core, function (i) { return i < 3; });
          if (/^[A-Z]{3}\d{4}$/.test(fixed)) r.suggestion = fixed.slice(0, 3) + "-" + fixed.slice(3);
        }
      } else {
        r.listing = "Not applicable";
        r.state = r.year = "Not part of an LLPIN";
        r.type = "Limited liability partnership";
      }
    } else if ((s.length >= 15 || /^[LU]\d/.test(s)) && (s.match(/\p{Nd}/gu) || []).length >= 8) {
      // Check the number without hyphens or dots, so they do not shift every part
      var bare = s.replace(/[-.]/g, "");
      checkCin(bare, r, year);
      if (bare !== s) {
        var used = [];
        if (s.indexOf("-") !== -1) used.push("hyphens");
        if (s.indexOf(".") !== -1) used.push("dots");
        r.errors.unshift("A CIN has no " + used.join(" or ") + ", remove them");
      }
      if (r.errors.length && bare.length === 21) {
        var guess = lookalikeFix(bare, function (i) { return i === 0 || i === 6 || i === 7 || (i >= 12 && i < 15); });
        if (guess !== s && PARTS.every(function (p) { return !p[3](guess.slice(p[1], p[2]), year); })) {
          r.suggestion = guess;
        }
      }
    } else {
      r.errors.push(NOT_A_NUMBER);
    }
  }

  function validate(raw, options) {
    var year = (options && options.currentYear) || new Date().getFullYear();
    var c = clean(raw), s = c.value;
    var r = {
      input: String(raw), value: s, kind: "Unknown", status: "valid",
      errors: [], warnings: [], notes: c.notes, suggestion: "",
      listing: "", state: "", stateCode: "", year: "", type: "", typeCode: "", typeNote: ""
    };
    var count = numbersOnLine(raw);
    if (count > 1) {
      r.value = String(raw).trim().toUpperCase();
      r.notes = [];
      r.errors.push("Looks like " + count + " numbers on one line, put one per line");
    } else {
      var shown = s;
      s = plain(shown);
      checkOne(s, r, year);
      if (s !== shown) {
        // Report the odd characters first, then any real problem that remains
        var odd = badCharacters(shown, /[\x00-\x7F]/);
        if (!r.errors.length) r.suggestion = s;
        r.errors.unshift(odd);
      }
    }

    r.status = r.errors.length ? "invalid" : r.warnings.length ? "warning" : "valid";
    return r;
  }

  // Checks one line, remembering what has been seen so duplicates can be flagged
  function createChecker(options) {
    var seen = new Map();
    return function (raw, lineNumber) {
      var r = validate(raw, options);
      r.line = lineNumber;
      var key = r.value.replace(/[-.]/g, "");
      if (seen.has(key)) {
        r.warnings.push("Duplicate of line " + seen.get(key));
        if (r.status === "valid") r.status = "warning";
      } else if (key) {
        seen.set(key, lineNumber);
      }
      return r;
    };
  }

  function checkList(text, options) {
    var check = createChecker(options), out = [];
    String(text).split(/\r\n|\r|\n/).forEach(function (line, i) {
      if (clean(line).value) out.push(check(line, i + 1));
    });
    return out;
  }

  var api = { validate: validate, createChecker: createChecker, checkList: checkList, clean: clean };
  if (typeof module !== "undefined") module.exports = api;
  else root.CinCheck = api;
})(this);
