export const dateKey = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
export const lastDays = (count, end = new Date()) =>
  Array.from({ length: count }, (_, i) => {
    const d = new Date(end);
    d.setDate(d.getDate() - count + i + 1);
    return d;
  });
export function goalProgress(goal) {
  const d = goal.data || {};
  if (d.milestones?.length)
    return Math.round(
      (d.milestones.filter((m) => m.done).length / d.milestones.length) * 100,
    );
  return Math.min(
    100,
    Math.max(
      0,
      Math.round(((Number(d.current) || 0) / (Number(d.target) || 1)) * 100),
    ),
  );
}
export function habitStreak(habit, today = new Date()) {
  let streak = 0;
  for (let i = 0; i < 3660; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    if (habit.data?.schedule && !habit.data.schedule.includes(d.getDay()))
      continue;
    if (habit.data?.completions?.[dateKey(d)]) streak++;
    else if (i > 0) break;
  }
  return streak;
}
export const minutes = (seconds) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
export const CATEGORIES = [
  "Personal",
  "Health",
  "Work",
  "Faith",
  "Relationships",
  "Creative",
];
export const MOODS = [
  { id: "clear", label: "Clear", icon: "sun" },
  { id: "grateful", label: "Grateful", icon: "spark" },
  { id: "steady", label: "Steady", icon: "leaf" },
  { id: "heavy", label: "Heavy", icon: "cloud" },
];
export function newItem(kind, values = {}) {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    kind,
    title: "",
    body: "",
    data: {},
    created_at: now,
    updated_at: now,
    archived_at: null,
    ...values,
  };
}
export function mergeRecords(remote, local, pendingIds = new Set()) {
  const map = new Map(remote.map((i) => [i.id, i]));
  for (const item of local) {
    const existing = map.get(item.id);
    if (
      pendingIds.has(item.id) ||
      !existing ||
      new Date(item.updated_at) > new Date(existing.updated_at)
    )
      map.set(item.id, item);
  }
  return [...map.values()].sort((a, b) =>
    b.updated_at.localeCompare(a.updated_at),
  );
}
export function validateLifeBackup(value) {
  const record = (v) =>
    v !== null && typeof v === "object" && !Array.isArray(v);
  const uuid = (v) =>
    typeof v === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      v,
    );
  const timestamp = (v) =>
    typeof v === "string" && !Number.isNaN(Date.parse(v));
  if (
    value?.app !== "piarulli-life" ||
    value.version !== 1 ||
    !Array.isArray(value.entries)
  )
    throw new Error("Choose a Piarulli Life backup.");
  const seen = new Set();
  for (const i of value.entries) {
    if (
      !record(i) ||
      !uuid(i.id) ||
      seen.has(i.id) ||
      !["habit", "goal", "note", "journal", "voice"].includes(i.kind) ||
      typeof i.title !== "string" ||
      i.title.length > 180 ||
      typeof i.body !== "string" ||
      i.body.length > 1048576 ||
      !record(i.data) ||
      !timestamp(i.created_at) ||
      !timestamp(i.updated_at)
    )
      throw new Error("This backup contains an invalid entry.");
    seen.add(i.id);
    const d = i.data;
    if (
      i.kind === "habit" &&
      (!Array.isArray(d.schedule) ||
        !d.schedule.length ||
        d.schedule.some((n) => !Number.isInteger(n) || n < 0 || n > 6) ||
        !record(d.completions) ||
        Object.values(d.completions).some((v) => typeof v !== "boolean"))
    )
      throw new Error("This backup contains an invalid habit.");
    if (
      i.kind === "goal" &&
      (!Number.isFinite(d.current) ||
        d.current < 0 ||
        !Number.isFinite(d.target) ||
        d.target <= 0 ||
        (d.milestones !== undefined &&
          (!Array.isArray(d.milestones) ||
            d.milestones.some(
              (m) =>
                !record(m) ||
                typeof m.id !== "string" ||
                typeof m.title !== "string" ||
                typeof m.done !== "boolean",
            ))))
    )
      throw new Error("This backup contains an invalid goal.");
    if (
      ["note", "journal"].includes(i.kind) &&
      d.tags !== undefined &&
      (!Array.isArray(d.tags) || d.tags.some((t) => typeof t !== "string"))
    )
      throw new Error("This backup contains invalid note tags.");
    if (
      i.kind === "voice" &&
      ((d.path !== undefined && typeof d.path !== "string") ||
        (d.localAudioKey !== undefined &&
          typeof d.localAudioKey !== "string") ||
        !Number.isFinite(d.duration) ||
        d.duration < 0)
    )
      throw new Error("This backup contains invalid recording details.");
  }
  return value.entries;
}
