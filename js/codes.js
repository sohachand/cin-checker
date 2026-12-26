/*
 * Code tables. MCA publishes no formal CIN specification that we could find,
 * so correct anything here as you verify it. No other file needs to change.
 */
(function (root) {
  "use strict";

  var STATES = {
    AN: "Andaman and Nicobar Islands", AP: "Andhra Pradesh", AR: "Arunachal Pradesh",
    AS: "Assam", BR: "Bihar", CH: "Chandigarh", CT: "Chhattisgarh", DD: "Daman and Diu",
    DL: "Delhi", DN: "Dadra and Nagar Haveli", GA: "Goa", GJ: "Gujarat",
    HP: "Himachal Pradesh", HR: "Haryana", JH: "Jharkhand", JK: "Jammu and Kashmir",
    KA: "Karnataka", KL: "Kerala", LD: "Lakshadweep", MH: "Maharashtra", ML: "Meghalaya",
    MN: "Manipur", MP: "Madhya Pradesh", MZ: "Mizoram", NL: "Nagaland", PB: "Punjab",
    PY: "Puducherry", RJ: "Rajasthan", SK: "Sikkim", TN: "Tamil Nadu", TR: "Tripura",
    UP: "Uttar Pradesh", WB: "West Bengal",

    // Two spellings in use for the same state
    OR: "Odisha", OD: "Odisha",
    TG: "Telangana", TS: "Telangana",
    UR: "Uttarakhand", UT: "Uttarakhand",

    // Ladakh: not verified which spelling MCA uses. "LA" raises a warning.
    LH: "Ladakh", LA: "Ladakh",

    // City registrar codes
    PN: "Maharashtra (Pune registrar)",
    TZ: "Tamil Nadu (Coimbatore registrar)",

    // New registrar codes (offices from 16 February 2026).
    // The codes are seen on real company CINs.
    // UNCONFIRMED: the code-to-office mapping below has NOT been checked against MCA.
    DC: "Delhi (Delhi II registrar)",
    UW: "Uttar Pradesh (UP II registrar)",
    MR: "Maharashtra (Mumbai II registrar)",
    ME: "Maharashtra (Nagpur registrar)",
    WR: "West Bengal (Kolkata II registrar)"
  };

  // Codes that are only expected with a year of NEW_CODE_YEAR or later
  var NEW_CODES = ["DC", "UW", "MR", "ME", "WR"];
  var NEW_CODE_YEAR = 2026;

  // Common wrong spellings, used only to suggest a fix
  var STATE_HINTS = { CG: "CT", UK: "UT", UA: "UT" };

  // confirmed: false shows a "not fully confirmed" note next to the meaning
  var TYPES = {
    PLC: { name: "Public limited company", confirmed: true },
    PTC: { name: "Private limited company", confirmed: true },
    OPC: { name: "One-person company", confirmed: true },
    GOI: { name: "Central government company", confirmed: true },
    SGC: { name: "State government company", confirmed: true },
    NPL: { name: "Not-for-profit company (Section 8)", confirmed: true },
    ULL: { name: "Public unlimited company", confirmed: true },
    ULT: { name: "Private unlimited company", confirmed: true },
    FTC: { name: "Private subsidiary of a foreign company", confirmed: false },
    FLC: { name: "Public financial lease company or foreign subsidiary", confirmed: false },
    GAP: { name: "Public guarantee or association company", confirmed: false },
    GAT: { name: "Private guarantee or association company", confirmed: false }
  };

  var api = {
    STATES: STATES, NEW_CODES: NEW_CODES, NEW_CODE_YEAR: NEW_CODE_YEAR,
    STATE_HINTS: STATE_HINTS, TYPES: TYPES
  };
  if (typeof module !== "undefined") module.exports = api;
  else root.CinCodes = api;
})(this);
