import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabase";
import { mergeRecords } from "./model";
const cacheKey = (id) => `piarulli-life:${id}`;
function readCache(id) {
  try {
    const value = JSON.parse(localStorage.getItem(cacheKey(id)));
    return { items: Array.isArray(value?.items) ? value.items : [], pending: Array.isArray(value?.pending) ? value.pending : [] };
  } catch {
    return { items: [], pending: [] };
  }
}
export function useLifeStore(user, preview = false) {
  const [items, setItems] = useState(() => readCache(user.id).items);
  const [pending, setPending] = useState(() => readCache(user.id).pending);
  const [status, setStatus] = useState(preview ? "preview" : "connecting");
  const [error, setError] = useState("");
  const state = useRef({ items, pending });
  state.current = { items, pending };
  const cachePersisted = useRef(true);
  const busy = useRef(false),
    active = useRef(true);
  const commit = useCallback(
    (nextItems, nextPending) => {
      state.current = { items: nextItems, pending: nextPending };
      setItems(nextItems);
      setPending(nextPending);
      try {
        localStorage.setItem(
          cacheKey(user.id),
          JSON.stringify({ items: nextItems, pending: nextPending }),
        );
        cachePersisted.current = true;
      } catch {
        cachePersisted.current = false;
        setError(
          "Device storage is full. Keep this page open until your changes sync.",
        );
      }
    },
    [user.id],
  );
  const sync = useCallback(async () => {
    if (preview || !supabase || busy.current) return;
    busy.current = true;
    try {
      setStatus("syncing");
      for (const id of [...state.current.pending]) {
        const item = state.current.items.find((i) => i.id === id);
        if (!item) continue;
        const { error: writeError } = await supabase
          .from("life_entries")
          .upsert({ ...item, user_id: user.id }, { onConflict: "id" });
        if (writeError) throw writeError;
        if (!active.current) return;
        const currentItem = state.current.items.find((i) => i.id === id);
        if (currentItem?.updated_at === item.updated_at)
          commit(
            state.current.items,
            state.current.pending.filter((x) => x !== id),
          );
      }
      const { data, error: readError } = await supabase
        .from("life_entries")
        .select("*")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false });
      if (readError) throw readError;
      if (!active.current) return;
      commit(
        mergeRecords(
          data || [],
          state.current.items,
          new Set(state.current.pending),
        ),
        state.current.pending,
      );
      setStatus(state.current.pending.length ? "syncing" : "synced");
      setError("");
    } catch (err) {
      if (active.current) {
        setStatus("offline");
        setError(
          !cachePersisted.current ? "Device storage is full. Keep this page open until your changes sync." : err.code === "PGRST205" || err.code === "42P01"
            ? "Your database setup needs to finish. Changes are kept on this device until it is ready."
            : "Changes are saved on this device. Sync will retry when your connection returns.",
        );
      }
    } finally {
      busy.current = false;
    }
  }, [preview, user.id, commit]);
  useEffect(() => {
    active.current = true;
    void sync();
    const interval = setInterval(sync, 15000);
    const online = () => void sync();
    window.addEventListener("online", online);
    const visible = () => {
      if (document.visibilityState === "visible") void sync();
    };
    document.addEventListener("visibilitychange", visible);
    return () => {
      active.current = false;
      clearInterval(interval);
      window.removeEventListener("online", online);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [sync]);
  useEffect(() => {
    if (pending.length && !preview) {
      const timer = setTimeout(sync, 400);
      return () => clearTimeout(timer);
    }
  }, [pending, sync, preview]);
  const save = useCallback(
    (item) => {
      const updated = {
        ...item,
        user_id: user.id,
        updated_at: new Date().toISOString(),
      };
      commit(
        [updated, ...state.current.items.filter((i) => i.id !== updated.id)],
        [...new Set([...state.current.pending, updated.id])],
      );
      if (!preview) setStatus("syncing");
      return updated;
    },
    [user.id, commit, preview],
  );
  const archive = useCallback(
    (item) => save({ ...item, archived_at: new Date().toISOString() }),
    [save],
  );
  const restore = useCallback(
    (item) => save({ ...item, archived_at: null }),
    [save],
  );
  return {
    items: items.filter((i) => !i.archived_at),
    allItems: items,
    pending: pending.length,
    status,
    error,
    save,
    archive,
    restore,
    sync,
  };
}
