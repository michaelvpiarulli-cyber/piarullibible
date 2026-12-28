import { useEffect, useState } from "react";
import Dialog from "./Dialog";
import Icon from "./Icon";
import { CATEGORIES, MOODS, dateKey, newItem } from "./model";
const labels = {
  habit: "habit",
  goal: "2027 goal",
  note: "note",
  journal: "journal entry",
};
export default function Editor({ kind, item, onClose, onSave, userId }) {
  const draftKey = `piarulli-draft:${userId}:${kind}`;
  const [form, setForm] = useState(() => {
    if (item) return structuredClone(item);
    try {
      const draft = JSON.parse(localStorage.getItem(draftKey));
      if (draft?.kind === kind) return draft;
    } catch {
      /* empty draft */
    }
    return newItem(kind, {
      data:
        kind === "goal"
          ? {
              year: 2027,
              category: "Personal",
              target: 1,
              current: 0,
              unit: "milestones",
              deadline: "2027-12-31",
              milestones: [],
            }
          : kind === "habit"
            ? {
                schedule: [0, 1, 2, 3, 4, 5, 6],
                completions: {},
                color: "sage",
                icon: "leaf",
              }
            : { date: dateKey(), mood: "steady", tags: [] },
    });
  });
  const [error, setError] = useState("");
  useEffect(() => {
    if (!item)
      try {
        localStorage.setItem(draftKey, JSON.stringify(form));
      } catch {
        /* The open editor retains the draft. */
      }
  }, [form, item, draftKey]);
  const change = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const data = (key, value) =>
    setForm((f) => ({ ...f, data: { ...f.data, [key]: value } }));
  const save = (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError("Give this a name so you can find it again.");
      return;
    }
    if (kind === "habit" && !form.data.schedule?.length) {
      setError("Choose at least one day.");
      return;
    }
    if (
      kind === "goal" &&
      (!Number.isFinite(Number(form.data.target)) ||
        Number(form.data.target) <= 0)
    ) {
      setError("Set a target greater than zero.");
      return;
    }
    const normalized = {
      ...form,
      title: form.title.trim(),
      body: form.body.trim(),
      data: { ...form.data },
    };
    if (kind === "goal")
      normalized.data.milestones = (normalized.data.milestones || [])
        .filter((m) => m.title.trim())
        .map((m) => ({ ...m, title: m.title.trim() }));
    if (kind === "note" || kind === "journal")
      normalized.data.tags = [
        ...new Set(
          (normalized.data.tags || []).map((t) => t.trim()).filter(Boolean),
        ),
      ];
    onSave(normalized);
    try {
      localStorage.removeItem(draftKey);
    } catch {
      /* ignore */
    }
    onClose();
  };
  return (
    <Dialog
      title={`${item ? "Edit" : "New"} ${labels[kind]}`}
      onClose={onClose}
    >
      <form className="life-editor" onSubmit={save}>
        <label>
          <span>
            {kind === "habit"
              ? "The habit"
              : kind === "goal"
                ? "The intention"
                : "Title"}
          </span>
          <input
            autoFocus
            required
            maxLength={180}
            value={form.title}
            onChange={(e) => change("title", e.target.value)}
            placeholder={
              kind === "habit"
                ? "Something worth showing up for"
                : kind === "goal"
                  ? "What would make 2027 meaningful?"
                  : "Give this moment a name"
            }
          />
        </label>
        {(kind === "note" || kind === "journal") && (
          <>
            <div className="editor-two">
              <label>
                <span>Date</span>
                <input
                  type="date"
                  required
                  value={form.data.date || dateKey()}
                  onChange={(e) => data("date", e.target.value)}
                />
              </label>
              <label>
                <span>Kind</span>
                <select
                  value={kind}
                  onChange={(e) => {
                    const next = e.target.value;
                    setForm((f) => ({ ...f, kind: next }));
                  }}
                  disabled
                >
                  <option value={kind}>
                    {kind === "journal" ? "Journal" : "Note"}
                  </option>
                </select>
              </label>
            </div>
            {kind === "journal" && (
              <fieldset className="mood-picker">
                <legend>How does today feel?</legend>
                {MOODS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={form.data.mood === m.id}
                    onClick={() => data("mood", m.id)}
                  >
                    <Icon name={m.icon} />
                    {m.label}
                  </button>
                ))}
              </fieldset>
            )}
          </>
        )}
        {kind === "habit" && (
          <>
            <fieldset className="schedule-picker">
              <legend>Make it a rhythm</legend>
              {["S", "M", "T", "W", "T", "F", "S"].map((day, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={
                    [
                      "Sunday",
                      "Monday",
                      "Tuesday",
                      "Wednesday",
                      "Thursday",
                      "Friday",
                      "Saturday",
                    ][i]
                  }
                  aria-pressed={form.data.schedule.includes(i)}
                  onClick={() =>
                    data(
                      "schedule",
                      form.data.schedule.includes(i)
                        ? form.data.schedule.filter((v) => v !== i)
                        : [...form.data.schedule, i],
                    )
                  }
                >
                  {day}
                </button>
              ))}
            </fieldset>
            <div className="editor-two">
              <label>
                <span>Color</span>
                <select
                  value={form.data.color || "sage"}
                  onChange={(e) => data("color", e.target.value)}
                >
                  <option value="sage">Sage</option>
                  <option value="blue">Sky</option>
                  <option value="peach">Apricot</option>
                  <option value="lilac">Lavender</option>
                </select>
              </label>
              <label>
                <span>Symbol</span>
                <select
                  value={form.data.icon || "leaf"}
                  onChange={(e) => data("icon", e.target.value)}
                >
                  <option value="leaf">Leaf</option>
                  <option value="sun">Sun</option>
                  <option value="book">Book</option>
                  <option value="goals">Target</option>
                  <option value="spark">Spark</option>
                </select>
              </label>
            </div>
          </>
        )}
        {kind === "goal" && (
          <>
            <div className="editor-two">
              <label>
                <span>Life area</span>
                <select
                  value={form.data.category}
                  onChange={(e) => data("category", e.target.value)}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label>
                <span>Target date</span>
                <input
                  type="date"
                  required
                  value={form.data.deadline}
                  onChange={(e) => data("deadline", e.target.value)}
                />
              </label>
            </div>
            <div className="editor-three">
              <label>
                <span>Current</span>
                <input
                  type="number"
                  min="0"
                  value={form.data.current}
                  onChange={(e) => data("current", Number(e.target.value))}
                />
              </label>
              <label>
                <span>Target</span>
                <input
                  type="number"
                  min="1"
                  required
                  value={form.data.target}
                  onChange={(e) => data("target", Number(e.target.value))}
                />
              </label>
              <label>
                <span>Unit</span>
                <input
                  value={form.data.unit}
                  onChange={(e) => data("unit", e.target.value)}
                  placeholder="books, miles…"
                  maxLength={40}
                />
              </label>
            </div>
            <label>
              <span>
                Milestones <small>Optional · one per line</small>
              </span>
              <textarea
                rows={3}
                value={(form.data.milestones || [])
                  .map((m) => m.title)
                  .join("\n")}
                onChange={(e) => {
                  const old = form.data.milestones || [];
                  data(
                    "milestones",
                    e.target.value
                      .split("\n")
                      .map((title, i) => ({
                        id: old[i]?.id || crypto.randomUUID(),
                        title,
                        done: old[i]?.done || false,
                      })),
                  );
                }}
                placeholder="The first small step\nThe next meaningful step"
              />
            </label>
          </>
        )}
        <label>
          <span>
            {kind === "note" || kind === "journal"
              ? "Your words"
              : "A little context"}{" "}
            <small>
              {kind === "note" || kind === "journal" ? "" : "Optional"}
            </small>
          </span>
          <textarea
            className={
              kind === "note" || kind === "journal" ? "entry-writing" : ""
            }
            rows={kind === "note" || kind === "journal" ? 8 : 3}
            value={form.body}
            onChange={(e) => change("body", e.target.value)}
            placeholder={
              kind === "journal"
                ? "What stayed with you today? What are you making space for?"
                : kind === "note"
                  ? "An idea, a thought, something you don’t want to lose…"
                  : "Why does this matter to you?"
            }
          />
        </label>
        {(kind === "note" || kind === "journal") && (
          <label>
            <span>
              Tags <small>Comma separated</small>
            </span>
            <input
              value={(form.data.tags || []).join(", ")}
              onChange={(e) =>
                data(
                  "tags",
                  e.target.value.split(",").map((s) => s.trim()),
                )
              }
              placeholder="personal, ideas, gratitude"
            />
          </label>
        )}
        {error && (
          <p className="life-error" role="alert">
            {error}
          </p>
        )}
        <footer>
          <span>
            {item
              ? "Make room for a little change."
              : "Your draft stays here until you save."}
          </span>
          <button
            className="life-button secondary"
            type="button"
            onClick={onClose}
          >
            Cancel
          </button>
          <button className="life-button" type="submit">
            Save {kind === "journal" ? "entry" : labels[kind]}
          </button>
        </footer>
      </form>
    </Dialog>
  );
}
