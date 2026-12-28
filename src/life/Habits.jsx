import Icon from "./Icon";
import { dateKey, habitStreak, lastDays } from "./model";
export function HabitCheck({ habit, date, onToggle }) {
  const done = Boolean(habit.data?.completions?.[dateKey(date)]);
  return (
    <button
      type="button"
      data-day={date.toLocaleDateString(undefined, { weekday: "short" })}
      className={`habit-day-toggle ${done ? "done" : ""}`}
      aria-label={`${habit.title}, ${date.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}`}
      aria-pressed={done}
      onClick={() => onToggle(habit, date)}
    >
      {done ? <Icon name="check" size={15} /> : <span />}
    </button>
  );
}
export function toggleHabit(habit, date, save) {
  const completions = { ...habit.data?.completions };
  const key = dateKey(date);
  if (completions[key]) delete completions[key];
  else completions[key] = true;
  save({ ...habit, data: { ...habit.data, completions } });
}
export default function Habits({ items, save, onEdit, onNew, onArchive }) {
  const habits = items.filter((i) => i.kind === "habit"),
    week = lastDays(7),
    today = dateKey();
  const due = habits.filter(
    (h) => !h.data.schedule || h.data.schedule.includes(new Date().getDay()),
  );
  const done = due.filter((h) => h.data.completions?.[today]).length;
  return (
    <>
      <div className="life-page-heading">
        <div>
          <span className="life-eyebrow">THE COMPOUND EFFECT</span>
          <h1>
            Small things.
            <br />
            <em>Every day.</em>
          </h1>
          <p>
            A rhythm you can come back to. Progress, one repetition at a time.
          </p>
        </div>
        <button className="life-button" onClick={() => onNew("habit")}>
          <Icon name="plus" size={18} />
          New habit
        </button>
      </div>
      <div className="habit-summary life-panel">
        <div>
          <span className="life-overline">TODAY’S RHYTHM</span>
          <h2>
            {done}
            <span> / {due.length}</span>
          </h2>
          <p>
            {due.length
              ? done === due.length
                ? "You showed up for everything today."
                : "A few small promises to yourself."
              : "Build a rhythm that feels like you."}
          </p>
        </div>
        <div className="habit-summary-bars">
          {week.map((d) => {
            const scheduled = habits.filter(
              (h) => !h.data.schedule || h.data.schedule.includes(d.getDay()),
            );
            const n = scheduled.filter(
              (h) => h.data.completions?.[dateKey(d)],
            ).length;
            return (
              <div
                key={dateKey(d)}
                title={`${n} of ${scheduled.length} habits on ${d.toLocaleDateString()}`}
              >
                <div>
                  <span
                    style={{
                      height: `${scheduled.length ? (n / scheduled.length) * 100 : 0}%`,
                    }}
                  />
                </div>
                <small>
                  {d.toLocaleDateString(undefined, { weekday: "narrow" })}
                </small>
              </div>
            );
          })}
        </div>
      </div>
      {habits.length ? (
        <div className="habit-table life-panel">
          <div className="habit-table-heading">
            <span>YOUR HABITS</span>
            <div className="habit-week-days">
              {week.map((d) => (
                <span
                  key={dateKey(d)}
                  className={dateKey(d) === today ? "today" : ""}
                >
                  {d.toLocaleDateString(undefined, { weekday: "narrow" })}
                  <small>{d.getDate()}</small>
                </span>
              ))}
            </div>
          </div>
          {habits.map((h) => (
            <div
              key={h.id}
              className={`habit-table-row tone-${h.data.color || "sage"}`}
            >
              <button className="habit-title-button" onClick={() => onEdit(h)}>
                <span className="life-symbol">
                  <Icon name={h.data.icon || "leaf"} />
                </span>
                <span>
                  <strong>{h.title}</strong>
                  <small>
                    {habitStreak(h)} day streak ·{" "}
                    {h.data.schedule?.length === 7
                      ? "Every day"
                      : "Your chosen days"}
                  </small>
                </span>
              </button>
              <div className="habit-week-days">
                {week.map((d) => (
                  <HabitCheck
                    key={dateKey(d)}
                    habit={h}
                    date={d}
                    onToggle={(habit, date) => toggleHabit(habit, date, save)}
                  />
                ))}
              </div>
              <button
                className="life-icon-button row-archive"
                title="Archive habit"
                aria-label={`Archive ${h.title}`}
                onClick={() => onArchive(h)}
              >
                <Icon name="archive" size={17} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="life-empty">
          <span className="empty-orbit">
            <Icon name="leaf" size={32} />
          </span>
          <h2>Start with one small thing.</h2>
          <p>
            A walk. A page. A glass of water.
            <br />
            Choose something worth showing up for.
          </p>
          <button className="life-button" onClick={() => onNew("habit")}>
            Create your first habit
            <Icon name="arrow" size={17} />
          </button>
        </div>
      )}
    </>
  );
}
