/**
 * IDKstream — Country Code Normalization Service
 *
 * Normalizes non-standard country codes from the iptv-org API
 * to ISO 3166-1 alpha-2 codes used by GeoJSON data and the
 * geographic guessing game globe.
 *
 * Primary bug: iptv-org uses "UK" for United Kingdom, but
 * ISO 3166-1 (and all GeoJSON datasets) use "GB".
 */

// ── Non-standard → ISO 3166-1 alpha-2 code aliases ───────
// These are codes that iptv-org uses which differ from the
// official ISO 3166-1 alpha-2 standard.
const COUNTRY_CODE_ALIASES: Record<string, string> = {
  UK: 'GB',  // United Kingdom — the primary bug
};

// ── Territory → Parent country mapping ────────────────────
// Small territories/dependencies that may not appear as
// separate clickable regions on simplified GeoJSON globes.
// Maps them to their parent/sovereign country so the game
// can still match them.
const TERRITORY_TO_PARENT: Record<string, string> = {
  // British Crown Dependencies & Overseas Territories
  GG: 'GB', // Guernsey
  JE: 'GB', // Jersey
  IM: 'GB', // Isle of Man
  AI: 'GB', // Anguilla
  BM: 'GB', // Bermuda
  IO: 'GB', // British Indian Ocean Territory
  VG: 'GB', // British Virgin Islands
  KY: 'GB', // Cayman Islands
  FK: 'GB', // Falkland Islands
  GI: 'GB', // Gibraltar
  MS: 'GB', // Montserrat
  SH: 'GB', // Saint Helena
  TC: 'GB', // Turks and Caicos Islands
  PN: 'GB', // Pitcairn Islands

  // French Overseas Territories
  GP: 'FR', // Guadeloupe
  MQ: 'FR', // Martinique
  GF: 'FR', // French Guiana
  RE: 'FR', // Réunion
  YT: 'FR', // Mayotte
  BL: 'FR', // Saint Barthélemy
  MF: 'FR', // Saint Martin
  PM: 'FR', // Saint Pierre and Miquelon
  PF: 'FR', // French Polynesia
  NC: 'FR', // New Caledonia
  WF: 'FR', // Wallis and Futuna
  TF: 'FR', // French Southern Territories

  // Dutch Territories
  AW: 'NL', // Aruba
  CW: 'NL', // Curaçao
  SX: 'NL', // Sint Maarten
  BQ: 'NL', // Bonaire

  // US Territories
  AS: 'US', // American Samoa
  GU: 'US', // Guam
  MP: 'US', // Northern Mariana Islands
  PR: 'US', // Puerto Rico
  VI: 'US', // U.S. Virgin Islands
  UM: 'US', // U.S. Minor Outlying Islands

  // Danish Territories
  GL: 'DK', // Greenland
  FO: 'DK', // Faroe Islands

  // Australian Territories
  CX: 'AU', // Christmas Island
  CC: 'AU', // Cocos (Keeling) Islands
  NF: 'AU', // Norfolk Island
  HM: 'AU', // Heard Island and McDonald Islands

  // New Zealand Territories
  CK: 'NZ', // Cook Islands
  NU: 'NZ', // Niue
  TK: 'NZ', // Tokelau

  // Chinese Special Administrative Regions
  HK: 'CN', // Hong Kong
  MO: 'CN', // Macao

  // Norwegian Territories
  SJ: 'NO', // Svalbard and Jan Mayen
  BV: 'NO', // Bouvet Island

  // Other
  AX: 'FI', // Åland Islands → Finland
  GS: 'GB', // South Georgia and the South Sandwich Islands
};

/**
 * Normalizes a country code from the iptv-org API to an
 * ISO 3166-1 alpha-2 code that matches GeoJSON globe data.
 *
 * Applies three normalization passes in order:
 * 1. Uppercases the code for case-insensitive matching
 * 2. Resolves non-standard aliases (e.g. UK → GB)
 * 3. Maps territories to parent countries (e.g. GG → GB)
 *
 * @param code - Raw country code from iptv-org
 * @returns Normalized ISO 3166-1 alpha-2 code
 */
export function normalizeCountryCode(code: string): string {
  if (!code || code === 'Unknown') return 'Unknown';

  // Step 1: Uppercase for case-insensitive comparison
  let normalized = code.trim().toUpperCase();

  // Step 2: Resolve known non-standard aliases
  if (COUNTRY_CODE_ALIASES[normalized]) {
    normalized = COUNTRY_CODE_ALIASES[normalized];
  }

  // Step 3: Map territories to parent countries
  // (Only applies if the territory code isn't directly
  //  present on the GeoJSON globe)
  if (TERRITORY_TO_PARENT[normalized]) {
    normalized = TERRITORY_TO_PARENT[normalized];
  }

  return normalized;
}

/**
 * Checks whether a country code represents a valid,
 * guessable location for the geographic game.
 *
 * Returns false for unknown, empty, or unmappable codes
 * that can't correspond to any region on the globe.
 *
 * @param code - Country code to validate
 * @returns true if the code is a valid game target
 */
export function isValidGameCountry(code: string): boolean {
  if (!code) return false;
  const normalized = code.trim().toUpperCase();
  if (normalized === '' || normalized === 'UNKNOWN') return false;

  // Must be a 2-letter code after normalization
  if (normalized.length !== 2) return false;

  return true;
}
