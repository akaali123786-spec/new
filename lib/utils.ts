import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Alias for cn (for compatibility with Tremor components)
export const cx = cn

// Focus ring styles
export const focusRing = "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"

// Focus input styles
export const focusInput = "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"

// Error input styles
export const hasErrorInput = "ring-red-500 border-red-500"

// Convert number to words in Indian format
export function numberToWords(num: number): string {
  // Handle invalid inputs
  if (isNaN(num) || !isFinite(num)) return "";
  if (num === 0) return "Zero Rupees";
  if (num < 0) return "Negative " + numberToWords(Math.abs(num));

  const ones = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
    "Seventeen", "Eighteen", "Nineteen"
  ];

  const tens = [
    "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"
  ];

  const scales = [
    "", "Thousand", "Lakh", "Crore"
  ];

  function convertHundreds(n: number): string {
    let result = "";
    if (n >= 100) {
      result += ones[Math.floor(n / 100)] + " Hundred";
      n %= 100;
      if (n > 0) result += " ";
    }
    if (n >= 20) {
      result += tens[Math.floor(n / 10)];
      if (n % 10 > 0) result += " " + ones[n % 10];
    } else if (n > 0) {
      result += ones[n];
    }
    return result;
  }

  function convertGroup(n: number, scale: string): string {
    if (n === 0) return "";
    return convertHundreds(n) + (scale ? " " + scale : "");
  }

  // Handle decimal part (paise)
  const integerPart = Math.floor(num);
  const decimalPart = Math.round((num - integerPart) * 100);

  let result = "";

  // Convert integer part using Indian numbering system
  if (integerPart === 0) {
    result = "Zero";
  } else {
    let n = integerPart;
    let parts: string[] = [];

    // Crores
    if (n >= 10000000) {
      const crores = Math.floor(n / 10000000);
      parts.push(convertGroup(crores, "Crore"));
      n %= 10000000;
    }

    // Lakhs
    if (n >= 100000) {
      const lakhs = Math.floor(n / 100000);
      parts.push(convertGroup(lakhs, "Lakh"));
      n %= 100000;
    }

    // Thousands
    if (n >= 1000) {
      const thousands = Math.floor(n / 1000);
      parts.push(convertGroup(thousands, "Thousand"));
      n %= 1000;
    }

    // Hundreds, Tens, Ones
    if (n > 0) {
      parts.push(convertHundreds(n));
    }

    result = parts.filter(p => p).join(" ");
  }

  result += " Rupees";

  // Add paise if present
  if (decimalPart > 0) {
    result += " and " + convertHundreds(decimalPart) + " Paise";
  }

  return result.trim();
}
