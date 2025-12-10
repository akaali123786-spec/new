/**
 * Sanitizes a number input string by removing invalid characters
 * @param value - The input string to sanitize
 * @param allowDecimals - Whether to allow decimal points
 * @param allowNegative - Whether to allow negative signs
 * @returns A sanitized string containing only valid numeric characters
 */
export function sanitizeNumberInput(
  value: string,
  allowDecimals: boolean = false,
  allowNegative: boolean = false
): string {
  // Remove all non-numeric characters except those we want to allow
  let sanitized = value.replace(/[^\d.-]/g, "");

  // If decimals are not allowed, remove decimal points
  if (!allowDecimals) {
    sanitized = sanitized.replace(/\./g, "");
  } else {
    // If decimals are allowed, only allow one decimal point
    const parts = sanitized.split(".");
    if (parts.length > 2) {
      sanitized = parts[0] + "." + parts.slice(1).join("");
    }
  }

  // If negative is not allowed, remove minus signs
  if (!allowNegative) {
    sanitized = sanitized.replace(/-/g, "");
  } else {
    // If negative is allowed, only allow minus at the start
    if (sanitized.includes("-")) {
      const parts = sanitized.split("-");
      sanitized = parts[0] === "" ? "-" + parts.slice(1).join("") : parts[0];
    }
  }

  return sanitized;
}

/**
 * Parses a string to a number
 * @param value - The string value to parse
 * @param allowDecimals - Whether to allow decimal numbers
 * @returns A number or NaN if the value is invalid
 */
export function parseNumber(
  value: string,
  allowDecimals: boolean = false
): number {
  if (!value || value.trim() === "") {
    return NaN;
  }

  // Remove any whitespace
  const trimmed = value.trim();

  // If decimals are not allowed, parse as integer
  if (!allowDecimals) {
    return parseInt(trimmed, 10);
  }

  // Otherwise parse as float
  return parseFloat(trimmed);
}

