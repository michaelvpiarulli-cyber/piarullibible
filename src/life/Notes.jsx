import { useState } from "react";
import Icon from "./Icon";
import { MOODS } from "./model";
export default function Notes({
  items,
  save,
  onEdit,
  onNew,
  onArchive,
  query = "",
}) {
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const entries = items.filter((i) => ["note", "journal"].includes(i.kind));
  const visible = entries
    .filter(
      (i) =>
        (filter === "all" || i.kind === filter) &&
        `${i.title} ${i.body} ${(i.data.tags || []).join(" ")}`
          .toLowerCase()
          .includes((query || search).toLowerCase()),
    )
    .sort(
      (a, b) =>
        Number(Boolean(b.data.pinned)) - Number(Boolean(a.data.pinned)) ||
        b.updated_at.localeCompare(a.updated_at),
    );
  return (
    <>
      <div className="life-page-heading">
        <div>
          <span className="life-eyebrow">A PLACE TO THINK</span>
          <h1>
            Nothing is
            <br />
            <em>too small to keep.</em>
          </h1>
          <p>Ideas, reflections, and the things you notice along the way.</p>
        </div>
        <div className="page-heading-actions">
          <button
            className="life-button secondary"
            onClick={() => onNew("journal")}
          >
            Journal
          </button>
          <button className="life-button" onClick={() => onNew("note")}>
            <Icon name="plus" size={18} />
            New note
          </button>
        </div>
      </div>
      <div className="notes-toolbar">
        <div className="life-tabs">
          {[
            ["all", "Everything"],
            ["note", "Notes"],
            ["journal", "Journal"],
          ].map(([id, label]) => (
            <button
              key={id}
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="life-search">
          <Icon name="search" size={17} />
          <input
            type="search"
            aria-label="Search your notes"
            placeholder="Find a thought…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
      </div>
      {visible.length ? (
        <div className="notes-grid">
          {visible.map((n, index) => {
            const mood = MOODS.find((m) => m.id === n.data.mood);
            return (
              <article
                key={n.id}
                className={`life-note life-panel ${n.kind === "journal" ? "is-journal" : ""} tone-${["sage", "peach", "lilac", "blue"][index % 4]}`}
              >
                <header>
                  <span className="life-overline">
                    {n.kind === "journal" ? "JOURNAL" : "NOTE"}
                  </span>
                  <button
                    className={`life-icon-button ${n.data.pinned ? "is-pinned" : ""}`}
                    aria-label={`${n.data.pinned ? "Unpin" : "Pin"} ${n.title}`}
                    aria-pressed={Boolean(n.data.pinned)}
                    onClick={() =>
                      save({
                        ...n,
                        data: { ...n.data, pinned: !n.data.pinned },
                      })
                    }
                  >
                    <Icon name="spark" size={16} />
                  </button>
                </header>
                <button className="note-open" onClick={() => onEdit(n)}>
                  <h2>{n.title}</h2>
                  <p>{n.body || "A little room for your thoughts."}</p>
                </button>
                <div className="note-tags">
                  {(n.data.tags || [])
                    .filter(Boolean)
                    .slice(0, 3)
                    .map((t) => (
                      <span key={t}>{t}</span>
                    ))}
                </div>
                <footer>
                  <time dateTime={n.data.date || n.created_at}>
                    {new Date(
                      n.data.date ? `${n.data.date}T12:00:00` : n.created_at,
                    ).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                  </time>
                  {n.kind === "journal" && mood && (
                    <span>
                      <Icon name={mood.icon} size={14} />
                      {mood.label}
                    </span>
                  )}
                  <button
                    className="life-icon-button"
                    aria-label={`Archive ${n.title}`}
                    onClick={() => onArchive(n)}
                  >
                    <Icon name="archive" size={15} />
                  </button>
                </footer>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="life-empty">
          <span className="empty-orbit">
            <Icon name="notes" size={32} />
          </span>
          <h2>
            {search || query
              ? "No matching thoughts."
              : "A little space for your mind."}
          </h2>
          <p>
            {search || query
              ? "Try another word or phrase."
              : "Capture an idea before it disappears.\nOr take a moment to notice your day."}
          </p>
          <button className="life-button" onClick={() => onNew("note")}>
            Write your first note
            <Icon name="arrow" size={17} />
          </button>
        </div>
      )}
    </>
  );
}
