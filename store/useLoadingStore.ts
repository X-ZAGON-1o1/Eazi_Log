import { create } from "zustand";

interface LoadingState {
  activeRequests: number;
  isNavigating: boolean;
  isLoading: boolean;
  startRequest: () => void;
  endRequest: () => void;
  startNavigation: () => void;
  endNavigation: () => void;
}

let delayTimer: ReturnType<typeof setTimeout> | null = null;

export const useLoadingStore = create<LoadingState>((set, get) => ({
  activeRequests: 0,
  isNavigating: false,
  isLoading: false,

  startRequest: () => {
    const nextCount = get().activeRequests + 1;
    set({ activeRequests: nextCount });

    if (nextCount === 1 && !get().isLoading) {
      if (delayTimer) clearTimeout(delayTimer);
      delayTimer = setTimeout(() => {
        if (get().activeRequests > 0 || get().isNavigating) {
          set({ isLoading: true });
        }
      }, 250);
    }
  },

  endRequest: () => {
    const nextCount = Math.max(0, get().activeRequests - 1);
    set({ activeRequests: nextCount });

    if (nextCount === 0 && !get().isNavigating) {
      if (delayTimer) {
        clearTimeout(delayTimer);
        delayTimer = null;
      }
      set({ isLoading: false });
    }
  },

  // Immediate loader for heavy screen transitions (no 250ms delay)
  startNavigation: () => {
    if (delayTimer) clearTimeout(delayTimer);
    set({ isNavigating: true, isLoading: true });
  },

  endNavigation: () => {
    set({ isNavigating: false });
    if (get().activeRequests === 0) {
      set({ isLoading: false });
    }
  },
}));