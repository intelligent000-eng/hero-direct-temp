import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

const PRO_TOKEN_KEY = "hd_pro_bearer_token";
const RECENT_LEADS_KEY = "hd_recent_submitted_leads";

const memoryFallback = new Map<string, string>();

async function setItem(key: string, value: string): Promise<void> {
  if (Platform.OS === "web") {
    try {
      globalThis.localStorage?.setItem(key, value);
    } catch {
      memoryFallback.set(key, value);
    }
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === "web") {
    try {
      return globalThis.localStorage?.getItem(key) ?? memoryFallback.get(key) ?? null;
    } catch {
      return memoryFallback.get(key) ?? null;
    }
  }
  return SecureStore.getItemAsync(key);
}

async function deleteItem(key: string): Promise<void> {
  if (Platform.OS === "web") {
    try {
      globalThis.localStorage?.removeItem(key);
    } catch {
      memoryFallback.delete(key);
    }
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export async function saveContractorToken(token: string): Promise<void> {
  await setItem(PRO_TOKEN_KEY, token);
}

export async function loadContractorToken(): Promise<string | null> {
  return getItem(PRO_TOKEN_KEY);
}

export async function clearContractorToken(): Promise<void> {
  await deleteItem(PRO_TOKEN_KEY);
}

export interface SavedLeadReceipt {
  id: string;
  serviceName: string;
  subTask: string;
  cityName: string;
  postalCode: string;
  urgency: string;
  createdAt: string;
  matchedProsCount: number;
}

export async function loadSavedLeadReceipts(): Promise<SavedLeadReceipt[]> {
  try {
    const raw = await getItem(RECENT_LEADS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedLeadReceipt[]) : [];
  } catch {
    return [];
  }
}

export async function appendSavedLeadReceipt(
  receipt: SavedLeadReceipt
): Promise<SavedLeadReceipt[]> {
  const existing = await loadSavedLeadReceipts();
  const next = [receipt, ...existing.filter((r) => r.id !== receipt.id)].slice(
    0,
    10
  );
  await setItem(RECENT_LEADS_KEY, JSON.stringify(next));
  return next;
}
