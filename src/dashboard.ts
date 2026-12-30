import { useSyncExternalStore } from "react";
import type { Sale } from "./analytics";
type Metrics = { records:Sale[]; owner:boolean; todayBills: {number: string; total: number}[]; sales: number; bills: number; items: number; due: number };
let snapshot: Metrics = {records:[], owner:false, todayBills: [], sales: 0, bills: 0, items: 0, due: 0};
const listeners = new Set<() => void>();
export function updateDashboard(next: Metrics) {
  if (Object.keys(next).every(key => next[key as keyof Metrics] === snapshot[key as keyof Metrics])) return;
  snapshot = next;
  listeners.forEach(listener => listener());
}
export function useDashboard() {
  return useSyncExternalStore(listener => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }, () => snapshot);
}
