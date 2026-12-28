import { useEffect, useState } from "react";
import { supabase, isSupabaseConfigured } from "../lib/supabase";
const DEV_PREVIEW =
  import.meta.env.DEV &&
  new URLSearchParams(window.location.search).get("preview") === "design";
const previewSession = {
  user: { id: "design-preview", user_metadata: { display_name: "Michael" } },
  access_token: null,
};
let current = DEV_PREVIEW ? previewSession : null;
let loading = !DEV_PREVIEW;
const listeners = new Set();
let initialized = false;
function notify() {
  for (const fn of listeners) fn({ session: current, loading });
}
function init() {
  if (initialized) return;
  initialized = true;
  if (!isSupabaseConfigured) {
    loading = false;
    notify();
    return;
  }
  const startupTimeout = setTimeout(() => { if (loading) { loading = false; notify(); } }, 10000);
  supabase.auth
    .getSession()
    .then(({ data }) => {
      clearTimeout(startupTimeout);
      current = data.session;
      loading = false;
      notify();
    })
    .catch(() => {
      clearTimeout(startupTimeout);
      loading = false;
      notify();
    });
  supabase.auth.onAuthStateChange((_event, session) => {
    current = session;
    loading = false;
    notify();
  });
}
export function useAuth() {
  const [state, setState] = useState({ session: current, loading });
  useEffect(() => {
    listeners.add(setState);
    if (!DEV_PREVIEW) init();
    return () => listeners.delete(setState);
  }, []);
  return {
    ...state,
    available: isSupabaseConfigured && !DEV_PREVIEW,
    user: state.session?.user || null,
    email: state.session?.user?.email || null,
    preview: DEV_PREVIEW,
    signIn: async (username, password) => {
      if (!supabase)
        return { error: "Your private workspace is not connected yet." };
      const normalized = username.trim().toLowerCase();
      if (normalized !== "michael")
        return { error: "Check your username and password." };
      try {
        const { error } = await supabase.auth.signInWithPassword({
          email:
            import.meta.env.VITE_OWNER_EMAIL || "michael@accounts.piarulli.app",
          password,
        });
        return {
          error: error
            ? error.message.includes("fetch")
              ? "The private workspace could not be reached. Please try again."
              : "Check your username and password."
            : null,
        };
      } catch {
        return {
          error:
            "The private workspace could not be reached. Please try again.",
        };
      }
    },
    signOut: async () => {
      if (supabase) await supabase.auth.signOut();
    },
  };
}
