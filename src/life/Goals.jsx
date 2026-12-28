import { useState } from "react";
import Icon from "./Icon";
import { CATEGORIES, goalProgress } from "./model";
export default function Goals({ items, save, onEdit, onNew, onArchive }) {
  const [filter, setFilter] = useState("All");
  const goals = items.filter(
    (i) => i.kind === "goal" && (i.data.year || 2027) === 2027,
  );
  const visible = goals.filter(
    (g) => filter === "All" || g.data.category === filter,
  );
  const complete = goals.filter((g) => goalProgress(g) >= 100).length;
  return (
    <>
      <div className="life-page-heading">
        <div>
          <span className="life-eyebrow">A YEAR WITH INTENTION</span>
          <h1>
            Make room
            <br />
            for <em>what’s next.</em>
          </h1>
          <p>Not a different you. More of the life you want to live.</p>
        </div>
        <div className="year-mark" aria-label="2027">
          20<span>27</span>
        </div>
      </div>
      <div className="goals-toolbar">
        <div className="life-tabs" aria-label="Goal category">
          {["All", ...CATEGORIES].map((c) => (
            <button
              key={c}
              aria-pressed={filter === c}
              onClick={() => setFilter(c)}
            >
              {c}
            </button>
          ))}
        </div>
        <button className="life-button" onClick={() => onNew("goal")}>
          <Icon name="plus" size={18} />
          New goal
        </button>
      </div>
      {goals.length > 0 && (
        <div className="goals-summary">
          <span>
            <strong>{goals.length}</strong> intentions for 2027
          </span>
          <span>
            <i />
            {complete} completed
          </span>
        </div>
      )}
      {visible.length ? (
        <div className="goal-grid">
          {visible.map((g, index) => {
            const progress = goalProgress(g);
            const milestones =
              g.data.milestones?.filter((m) => m.title.trim()) || [];
            return (
              <article
                key={g.id}
                className={`goal-card life-panel tone-${["sage", "peach", "blue", "lilac"][index % 4]}`}
              >
                <header>
                  <span className="life-pill">
                    {g.data.category || "Personal"}
                  </span>
                  <button
                    className="life-icon-button"
                    aria-label={`Edit ${g.title}`}
                    onClick={() => onEdit(g)}
                  >
                    <Icon name="diagonal" size={18} />
                  </button>
                </header>
                <button className="goal-name" onClick={() => onEdit(g)}>
                  <h2>{g.title}</h2>
                </button>
                {g.body && <p>{g.body}</p>}
                <div className="goal-progress-label">
                  <span>
                    {milestones.length
                      ? `${milestones.filter((m) => m.done).length} of ${milestones.length} milestones`
                      : `${g.data.current || 0} / ${g.data.target || 1} ${g.data.unit || ""}`}
                  </span>
                  <strong>{progress}%</strong>
                </div>
                <div className="life-progress">
                  <span style={{ width: `${progress}%` }} />
                </div>
                {milestones.length ? (
                  <ul className="goal-milestones">
                    {milestones.map((m) => (
                      <li key={m.id}>
                        <button
                          type="button"
                          aria-pressed={m.done}
                          onClick={() =>
                            save({
                              ...g,
                              data: {
                                ...g.data,
                                milestones: g.data.milestones.map((v) =>
                                  v.id === m.id ? { ...v, done: !v.done } : v,
                                ),
                              },
                            })
                          }
                        >
                          <span
                            className={`life-check ${m.done ? "checked" : ""}`}
                          >
                            {m.done && <Icon name="check" size={13} />}
                          </span>
                          {m.title}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <label className="goal-range">
                    <span className="visually-hidden">
                      Progress for {g.title}
                    </span>
                    <input
                      type="range"
                      min="0"
                      max={g.data.target || 1}
                      step="1"
                      value={g.data.current || 0}
                      onChange={(e) =>
                        save({
                          ...g,
                          data: { ...g.data, current: Number(e.target.value) },
                        })
                      }
                    />
                  </label>
                )}
                <footer>
                  <span>
                    {g.data.deadline
                      ? new Date(
                          `${g.data.deadline}T12:00:00`,
                        ).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })
                      : "At your own pace"}
                  </span>
                  <button
                    className="life-icon-button"
                    aria-label={`Archive ${g.title}`}
                    onClick={() => onArchive(g)}
                  >
                    <Icon name="archive" size={16} />
                  </button>
                </footer>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="life-empty">
          <span className="empty-orbit">
            <Icon name="goals" size={32} />
          </span>
          <h2>
            {goals.length
              ? "Nothing in this life area yet."
              : "Your next chapter is unwritten."}
          </h2>
          <p>
            Give your intentions a home.
            <br />A meaningful goal begins with a small first step.
          </p>
          <button className="life-button" onClick={() => onNew("goal")}>
            Set an intention for 2027
            <Icon name="arrow" size={17} />
          </button>
        </div>
      )}
    </>
  );
}
