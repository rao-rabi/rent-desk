import { create } from "zustand";

export type ToastKind = "success" | "info" | "error";
export interface Toast {
  id: number;
  message: string;
  kind: ToastKind;
}

export type SheetState =
  | { kind: "tenant"; unitId?: string; propertyId?: string }
  | { kind: "payment"; tenantId?: string; month?: string }
  | { kind: "document"; tenantId?: string }
  | null;

interface UIState {
  toasts: Toast[];
  sheet: SheetState;
  resetOpen: boolean;
  pushToast: (message: string, kind?: ToastKind) => void;
  dismissToast: (id: number) => void;
  openSheet: (s: SheetState) => void;
  closeSheet: () => void;
  setResetOpen: (open: boolean) => void;
}

let nextId = 1;

export const useUI = create<UIState>()((set, get) => ({
  toasts: [],
  sheet: null,
  resetOpen: false,
  pushToast: (message, kind = "success") => {
    const id = nextId++;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, message, kind }] }));
    setTimeout(() => get().dismissToast(id), 3500);
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  openSheet: (sheet) => set({ sheet }),
  closeSheet: () => set({ sheet: null }),
  setResetOpen: (resetOpen) => set({ resetOpen }),
}));

export const toast = (message: string, kind?: ToastKind) => useUI.getState().pushToast(message, kind);
