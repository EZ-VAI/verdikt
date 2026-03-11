import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * IRON LAW: Percentages must always total exactly 100.
 * Normalizes any two raw values so they sum to 100.
 */
export function normalizePercents(rawA: number, rawB: number): [number, number] {
  const total = rawA + rawB;
  if (total <= 0) return [50, 50];
  const a = Math.round((rawA / total) * 100);
  return [a, 100 - a];
}
