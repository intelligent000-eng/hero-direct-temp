import { GTA_CITIES, type GtaCity } from "@/data/gta";

export interface PostalLookupResult {
  raw: string;
  normalized: string;
  formatted: string;
  isCompleteFormat: boolean;
  isGtaMatch: boolean;
  city: GtaCity | null;
  fsa: string;
  message: string;
}

const FULL_CANADIAN_POSTAL_RE = /^[A-Z]\d[A-Z]\d[A-Z]\d$/;
const PARTIAL_FSA_RE = /^[A-Z]\d[A-Z]?/;

export function normalizePostal(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
}

export function formatPostal(input: string): string {
  const norm = normalizePostal(input);
  if (norm.length <= 3) return norm;
  return `${norm.slice(0, 3)} ${norm.slice(3)}`;
}

export function lookupGtaPostal(input: string): PostalLookupResult {
  const normalized = normalizePostal(input);
  const formatted = formatPostal(normalized);
  const isCompleteFormat = FULL_CANADIAN_POSTAL_RE.test(normalized);
  const fsa = normalized.slice(0, 3);

  if (!normalized) {
    return {
      raw: input,
      normalized,
      formatted,
      isCompleteFormat: false,
      isGtaMatch: false,
      city: null,
      fsa: "",
      message: "Enter a GTA postal code (e.g., M5V 2T6 or L5B 1M2).",
    };
  }

  // Match Toronto first via M1..M9 prefix (2-char prefix), then 3-char FSA prefixes
  let matchedCity: GtaCity | null = null;
  if (normalized.length >= 2 && normalized.startsWith("M")) {
    const mPrefix = normalized.slice(0, 2);
    matchedCity = GTA_CITIES.find((c) => c.fsaPrefixes.includes(mPrefix)) ?? null;
  } else if (fsa.length === 3) {
    matchedCity = GTA_CITIES.find((c) => c.fsaPrefixes.includes(fsa)) ?? null;
  }

  if (matchedCity) {
    return {
      raw: input,
      normalized,
      formatted,
      isCompleteFormat,
      isGtaMatch: true,
      city: matchedCity,
      fsa,
      message: isCompleteFormat
        ? `Verified GTA zone: ${matchedCity.name} (${matchedCity.region}) — ${matchedCity.activeProsCount} vetted heroes nearby.`
        : `Detected ${matchedCity.name} (${matchedCity.region}). Finish entering your 6-character postal code.`,
    };
  }

  if (normalized.length >= 3 && PARTIAL_FSA_RE.test(normalized)) {
    return {
      raw: input,
      normalized,
      formatted,
      isCompleteFormat,
      isGtaMatch: false,
      city: null,
      fsa,
      message:
        "That postal prefix is outside our core GTA coverage (M1–M9, L1S–L7T). You can still select your closest GTA city manually.",
    };
  }

  return {
    raw: input,
    normalized,
    formatted,
    isCompleteFormat: false,
    isGtaMatch: false,
    city: null,
    fsa,
    message: "Keep typing your 6-character Canadian postal code (e.g., M5V 2T6).",
  };
}
