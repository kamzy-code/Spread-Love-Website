import { create } from "zustand";
import { AdminUser, AuthStatus } from "@/lib/types";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const publicRoutes = ["/admin"];
// The login button spins until this call settles, so it must not hang.
const AUTH_TIMEOUT_MS = 30_000;

interface AdminAuthState {
  user: AdminUser | null;
  loading: boolean;
  authError: string | null;
  authStatus: AuthStatus;
  hasInitialized: boolean;

  fetchUser: () => Promise<void>;
  init: () => void;
  reload: () => Promise<void>;
  setLoggedOut: () => void;
}

export const useAdminAuthStore = create<AdminAuthState>((set, get) => ({
  user: null,
  loading: true,
  authError: null,
  authStatus: "checking",
  hasInitialized: false,

  fetchUser: async () => {
    let retries = 2;

    while (retries >= 0) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), AUTH_TIMEOUT_MS);
      try {
        const res = await fetch(`${apiUrl}/auth/me`, {
          credentials: "include",
          signal: controller.signal,
        });

        if (res.status === 401) {
          set({ user: null, authStatus: "unauthenticated", authError: null });
          break;
        }
        if (!res.ok) {
          throw new Error("Server error");
        }
        const data = await res.json();
        set({ user: data.user, authStatus: "authenticated", authError: null });
        break;
      } catch (err) {
        // A timeout isn't retried — that would triple the wait.
        if (controller.signal.aborted) retries = 0;
        if (retries === 0) {
          const message = err instanceof Error ? err.message : "Network error";
          set({ authError: message, authStatus: "error" });
        }
      } finally {
        clearTimeout(timeoutId);
      }
      retries--;
    }
    set({ loading: false });
  },

  init: () => {
    if (get().hasInitialized) return;
    set({ hasInitialized: true });

    const path = window.location.pathname;
    if (!publicRoutes.includes(path)) {
      get().fetchUser();
    } else {
      set({ loading: false, authStatus: "unauthenticated" });
    }
  },

  reload: async () => {
    set({ authStatus: "checking", loading: true });
    await get().fetchUser();
  },

  setLoggedOut: () => {
    set({ user: null, authStatus: "unauthenticated", authError: null });
  },
}));
