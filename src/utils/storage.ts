import { AUTH_KEY, DATA_KEY, SETTINGS_KEY } from "../constants/config";
import type { Case, UserSession } from "../types";
import { initialCaseData } from "../data/caseData";

export function loadSession(): UserSession | null {
  try {
    const raw = sessionStorage.getItem(AUTH_KEY) || localStorage.getItem(AUTH_KEY);
    if (raw) return JSON.parse(raw) as UserSession;
  } catch {}
  return null;
}

export function saveSession(s: UserSession): void {
  const raw = JSON.stringify(s);
  sessionStorage.setItem(AUTH_KEY, raw);
  localStorage.setItem(AUTH_KEY, raw);
}

export function clearSession(): void {
  sessionStorage.removeItem(AUTH_KEY);
  localStorage.removeItem(AUTH_KEY);
}

export function loadCases(): Case[] {
  try {
    const raw = localStorage.getItem(DATA_KEY);
    if (raw) {
      const d = JSON.parse(raw) as Case[];
      if (Array.isArray(d) && d.length > 0) return d;
    }
  } catch {}
  return [...initialCaseData];
}

export function saveCases(cases: Case[]): void {
  localStorage.setItem(DATA_KEY, JSON.stringify(cases));
}

export function loadSettings<T>(defaults: T): T {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return Object.assign({}, defaults, JSON.parse(raw) as Partial<T>);
  } catch {}
  return defaults;
}

export function saveSettings(settings: object): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
