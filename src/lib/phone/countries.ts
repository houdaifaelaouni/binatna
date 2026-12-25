/**
 * Country calling codes for the phone field (ISO 3166-1 alpha-2 → code).
 * Names come from Intl.DisplayNames in the visitor's language; flags are
 * built from the ISO code. Where several countries share a code (+1, +7,
 * +44…), the first one listed wins when a pasted number is matched.
 */
// prettier-ignore
export const DIAL_CODES: Record<string, string> = {
  ES: "34", MA: "212", FR: "33",
  US: "1", CA: "1", PR: "1", DO: "1", JM: "1", TT: "1", BS: "1", BB: "1", AG: "1",
  AI: "1", BM: "1", VG: "1", KY: "1", DM: "1", GD: "1", MS: "1", KN: "1", LC: "1",
  VC: "1", SX: "1", TC: "1", VI: "1", GU: "1", MP: "1", AS: "1",
  RU: "7", KZ: "7",
  EG: "20", ZA: "27", GR: "30", NL: "31", BE: "32", HU: "36", IT: "39", VA: "39",
  RO: "40", CH: "41", AT: "43", GB: "44", GG: "44", IM: "44", JE: "44", DK: "45",
  SE: "46", NO: "47", SJ: "47", PL: "48", DE: "49", PE: "51", MX: "52", CU: "53",
  AR: "54", BR: "55", CL: "56", CO: "57", VE: "58", MY: "60", AU: "61", CX: "61",
  CC: "61", ID: "62", PH: "63", NZ: "64", SG: "65", TH: "66", JP: "81", KR: "82",
  VN: "84", CN: "86", TR: "90", IN: "91", PK: "92", AF: "93", LK: "94", MM: "95",
  IR: "98", SS: "211", EH: "212", DZ: "213", TN: "216", LY: "218", GM: "220",
  SN: "221", MR: "222", ML: "223", GN: "224", CI: "225", BF: "226", NE: "227",
  TG: "228", BJ: "229", MU: "230", LR: "231", SL: "232", GH: "233", NG: "234",
  TD: "235", CF: "236", CM: "237", CV: "238", ST: "239", GQ: "240", GA: "241",
  CG: "242", CD: "243", AO: "244", GW: "245", IO: "246", SC: "248", SD: "249",
  RW: "250", ET: "251", SO: "252", DJ: "253", KE: "254", TZ: "255", UG: "256",
  BI: "257", MZ: "258", ZM: "260", MG: "261", RE: "262", YT: "262", ZW: "263",
  NA: "264", MW: "265", LS: "266", BW: "267", SZ: "268", KM: "269", SH: "290",
  ER: "291", AW: "297", FO: "298", GL: "299", GI: "350", PT: "351", LU: "352",
  IE: "353", IS: "354", AL: "355", MT: "356", CY: "357", FI: "358", AX: "358",
  BG: "359", LT: "370", LV: "371", EE: "372", MD: "373", AM: "374", BY: "375",
  AD: "376", MC: "377", SM: "378", UA: "380", RS: "381", ME: "382", XK: "383",
  HR: "385", SI: "386", BA: "387", MK: "389", CZ: "420", SK: "421", LI: "423",
  FK: "500", BZ: "501", GT: "502", SV: "503", HN: "504", NI: "505", CR: "506",
  PA: "507", PM: "508", HT: "509", GP: "590", BL: "590", MF: "590", BO: "591",
  GY: "592", EC: "593", GF: "594", PY: "595", MQ: "596", SR: "597", UY: "598",
  CW: "599", BQ: "599", TL: "670", NF: "672", BN: "673", NR: "674", PG: "675",
  TO: "676", SB: "677", VU: "678", FJ: "679", PW: "680", WF: "681", CK: "682",
  NU: "683", WS: "685", KI: "686", NC: "687", TV: "688", PF: "689", TK: "690",
  FM: "691", MH: "692", KP: "850", HK: "852", MO: "853", KH: "855", LA: "856",
  BD: "880", TW: "886", MV: "960", LB: "961", JO: "962", SY: "963", IQ: "964",
  KW: "965", SA: "966", YE: "967", OM: "968", PS: "970", AE: "971", IL: "972",
  BH: "973", QA: "974", BT: "975", MN: "976", NP: "977", TJ: "992", TM: "993",
  AZ: "994", GE: "995", KG: "996", UZ: "998",
};

/**
 * Shown first in the list, in this order (owner 2026-12-25): Spain, Morocco,
 * then Arab countries starting with Algeria, Saudi Arabia, Tunisia, Egypt.
 * Every other country follows alphabetically.
 */
// prettier-ignore
export const TOP_COUNTRIES = [
  "ES", "MA", "DZ", "SA", "TN", "EG", "LY", "MR", "AE", "QA", "KW", "BH", "OM",
  "JO", "LB", "SY", "IQ", "PS", "YE", "SD", "SO", "DJ", "KM",
];
export const DEFAULT_COUNTRY = "ES";

/**
 * Grey hint in the number box, per country: starts with the 6 of a mobile and
 * stars for the rest, so it can't be taken for a filled-in number (owner).
 */
export const PLACEHOLDERS: Record<string, string> = {
  ES: "666 6** ***",
  MA: "666 6** ***",
  FR: "6 ** ** ** **",
};

/** Exact number of digits after the code, where it is fixed and well known. */
export const NATIONAL_LENGTH: Record<string, number> = { "34": 9, "212": 9, "33": 9 };

export function flagEmoji(iso: string) {
  return String.fromCodePoint(...[...iso.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

/** Countries whose code keeps a leading 0 in international format. */
const KEEPS_ZERO = new Set(["39"]);

/** Digits after the country code: a trunk 0 (e.g. Moroccan "06…") is dropped. */
export function nationalDigits(dial: string, raw: string) {
  const digits = raw.replace(/\D/g, "");
  return KEEPS_ZERO.has(dial) ? digits : digits.replace(/^0+/, "");
}

/**
 * Splits a stored or pasted number ("+212 612…", "0034 6…", "612…") into a
 * country and the rest. Numbers without a code keep `fallback`.
 */
export function splitPhone(
  value: string,
  fallback = DEFAULT_COUNTRY,
): { country: string; rest: string } {
  const v = value.trim();
  const intl = v.startsWith("+") ? v.slice(1) : v.startsWith("00") ? v.slice(2) : null;
  if (intl === null) return { country: fallback, rest: v };
  const digits = intl.replace(/\D/g, "");
  if (DIAL_CODES[fallback] && digits.startsWith(DIAL_CODES[fallback])) {
    return { country: fallback, rest: digits.slice(DIAL_CODES[fallback].length) };
  }
  for (const len of [3, 2, 1]) {
    const code = digits.slice(0, len);
    const iso = Object.keys(DIAL_CODES).find((k) => DIAL_CODES[k] === code);
    if (iso) return { country: iso, rest: digits.slice(len) };
  }
  return { country: fallback, rest: digits };
}

/** "+34 612345678", or "" when no number was typed. */
export function joinPhone(country: string, rest: string) {
  const dial = DIAL_CODES[country] ?? DIAL_CODES[DEFAULT_COUNTRY];
  const digits = nationalDigits(dial, rest);
  return digits ? `+${dial} ${digits}` : "";
}

/** True when a "+code digits" number has a sensible length for its code. */
export function phoneLooksValid(value: string) {
  const m = /^\+(\d{1,3}) (\d+)$/.exec(value.trim());
  if (!m) return /^\+?[0-9 ()-]{9,20}$/.test(value.trim());
  const [, dial, rest] = m;
  const fixed = NATIONAL_LENGTH[dial];
  if (fixed) return rest.length === fixed;
  return rest.length >= 5 && dial.length + rest.length <= 15;
}
