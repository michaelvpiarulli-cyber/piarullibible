import Icon from "./Icon";
import { dateKey, goalProgress, lastDays } from "./model";
import { toggleHabit } from "./Habits";
export default function Overview({ items, save, onNew, onEdit, onNavigate }) {
  const today = dateKey(),
    now = new Date(),
    hour = now.getHours(),
    greeting =
      hour < 12
        ? "Good morning"
        : hour < 18
          ? "Good afternoon"
          : "Good evening";
  const habits = items.filter(
      (i) =>
        i.kind === "habit" &&
        (!i.data.schedule || i.data.schedule.includes(now.getDay())),
    ),
    done = habits.filter((h) => h.data.completions?.[today]).length;
  const goals = items.filter(
      (i) => i.kind === "goal" && (i.data.year || 2027) === 2027,
    ),
    entries = items
      .filter((i) => ["note", "journal"].includes(i.kind))
      .slice(0, 3),
    voices = items.filter((i) => i.kind === "voice");
  const pct = habits.length ? Math.round((done / habits.length) * 100) : 0;
  return (
    <>
      <section className="overview-hero">
        <div>
          <span className="life-eyebrow">
            {now
              .toLocaleDateString(undefined, {
                weekday: "long",
                month: "long",
                day: "numeric",
              })
              .toUpperCase()}
          </span>
          <h1>
            {greeting},<br />
            <em>Michael.</em>
          </h1>
          <p>A little intention. A little room to grow.</p>
        </div>
        <div className="hero-orbit" aria-hidden="true">
          <span />
          <span />
          <span />
          <i>m.</i>
          <b>
            MAKE ROOM
            <br />
            FOR YOUR LIFE
          </b>
        </div>
      </section>
      <div className="overview-stats">
        <button onClick={() => onNavigate("habits")}>
          <span className="stat-symbol tone-sage">
            <Icon name="habits" />
          </span>
          <div>
            <span>Daily rhythm</span>
            <strong>
              {done}
              <small> / {habits.length}</small>
            </strong>
          </div>
          <Icon name="diagonal" size={15} />
        </button>
        <button onClick={() => onNavigate("goals")}>
          <span className="stat-symbol tone-peach">
            <Icon name="goals" />
          </span>
          <div>
            <span>2027 intentions</span>
            <strong>
              {goals.length}
              <small> goals</small>
            </strong>
          </div>
          <Icon name="diagonal" size={15} />
        </button>
        <button onClick={() => onNavigate("notes")}>
          <span className="stat-symbol tone-blue">
            <Icon name="notes" />
          </span>
          <div>
            <span>Thoughts kept</span>
            <strong>
              {items.filter((i) => ["note", "journal"].includes(i.kind)).length}
              <small> entries</small>
            </strong>
          </div>
          <Icon name="diagonal" size={15} />
        </button>
        <button onClick={() => onNavigate("voice")}>
          <span className="stat-symbol tone-lilac">
            <Icon name="mic" />
          </span>
          <div>
            <span>Voice moments</span>
            <strong>
              {voices.length}
              <small> recordings</small>
            </strong>
          </div>
          <Icon name="diagonal" size={15} />
        </button>
      </div>
      <div className="overview-columns">
        <div className="overview-main">
          <section className="daily-rhythm life-panel">
            <header className="panel-heading">
              <div>
                <span className="life-overline">SHOW UP FOR YOURSELF</span>
                <h2>Today’s rhythm.</h2>
              </div>
              <button
                className="life-icon-button"
                aria-label="Add a habit"
                onClick={() => onNew("habit")}
              >
                <Icon name="plus" />
              </button>
            </header>
            <div className="rhythm-progress">
              <div className="life-progress">
                <span style={{ width: `${pct}%` }} />
              </div>
              <span>
                {done} of {habits.length} done
              </span>
            </div>
            {habits.length ? (
              <ul className="overview-habits">
                {habits.slice(0, 5).map((h) => (
                  <li key={h.id} className={`tone-${h.data.color || "sage"}`}>
                    <button
                      className="habit-overview-name"
                      onClick={() => onEdit(h)}
                    >
                      <span className="life-symbol">
                        <Icon name={h.data.icon || "leaf"} size={19} />
                      </span>
                      <span>{h.title}</span>
                    </button>
                    <button
                      className={`life-check ${h.data.completions?.[today] ? "checked" : ""}`}
                      aria-label={`Complete ${h.title} today`}
                      aria-pressed={Boolean(h.data.completions?.[today])}
                      onClick={() => toggleHabit(h, now, save)}
                    >
                      {h.data.completions?.[today] && (
                        <Icon name="check" size={16} />
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="panel-empty">
                <Icon name="leaf" size={24} />
                <h3>One small promise to yourself.</h3>
                <p>Give your day a rhythm worth coming back to.</p>
                <button
                  className="life-text-button"
                  onClick={() => onNew("habit")}
                >
                  Create a habit <Icon name="arrow" size={16} />
                </button>
              </div>
            )}
            <footer>
              <span>Consistency is a quiet kind of magic.</span>
              <button
                className="life-text-button"
                onClick={() => onNavigate("habits")}
              >
                All habits
                <Icon name="arrow" size={15} />
              </button>
            </footer>
          </section>
          <section className="recent-thoughts">
            <div className="life-section-heading">
              <h2>On your mind.</h2>
              <button
                className="life-text-button"
                onClick={() => onNavigate("notes")}
              >
                All notes
                <Icon name="arrow" size={15} />
              </button>
            </div>
            {entries.length ? (
              entries.map((n) => (
                <button
                  key={n.id}
                  className="recent-entry life-panel"
                  onClick={() => onEdit(n)}
                >
                  <span className="recent-entry-mark">
                    <Icon
                      name={n.kind === "journal" ? "sun" : "notes"}
                      size={20}
                    />
                  </span>
                  <div>
                    <small>
                      {n.kind === "journal" ? "JOURNAL" : "NOTE"} ·{" "}
                      {new Date(n.created_at).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })}
                    </small>
                    <h3>{n.title}</h3>
                    <p>{n.body.slice(0, 100) || "A space for your words."}</p>
                  </div>
                  <Icon name="diagonal" size={16} />
                </button>
              ))
            ) : (
              <button
                className="note-invitation life-panel"
                onClick={() => onNew("note")}
              >
                <span className="life-overline">A FRESH PAGE</span>
                <h3>
                  What’s on
                  <br />
                  <em>your mind?</em>
                </h3>
                <span>
                  Catch a thought before it disappears.
                  <Icon name="plus" size={19} />
                </span>
              </button>
            )}
          </section>
        </div>
        <aside className="overview-aside">
          <section className="voice-invitation">
            <span className="life-overline">A MOMENT TO YOURSELF</span>
            <div className="mini-wave" aria-hidden="true">
              {Array.from({ length: 23 }, (_, i) => (
                <i
                  key={i}
                  style={{ height: `${9 + Math.sin(i * 0.72) ** 2 * 36}px` }}
                />
              ))}
            </div>
            <h2>
              Some days,
              <br />
              <em>just say it.</em>
            </h2>
            <p>A voice journal for the things a keyboard can’t quite hold.</p>
            <button className="life-button" onClick={() => onNavigate("voice")}>
              <Icon name="mic" size={17} />
              Record a moment
              <Icon name="diagonal" size={16} />
            </button>
          </section>
          <section className="intentions-preview life-panel">
            <header>
              <span className="life-overline">THE BIGGER PICTURE</span>
              <button
                className="life-icon-button"
                aria-label="Add a goal"
                onClick={() => onNew("goal")}
              >
                <Icon name="plus" size={18} />
              </button>
            </header>
            <h2>
              Your <em>2027.</em>
            </h2>
            {goals.length ? (
              <ul>
                {goals.slice(0, 3).map((g) => (
                  <li key={g.id}>
                    <button onClick={() => onEdit(g)}>
                      <span>{g.title}</span>
                      <small>{goalProgress(g)}%</small>
                    </button>
                    <div className="life-progress">
                      <span style={{ width: `${goalProgress(g)}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p>Make a little room for the things that matter most.</p>
            )}
            <button
              className="life-text-button"
              onClick={() => onNavigate("goals")}
            >
              Explore your intentions
              <Icon name="arrow" size={15} />
            </button>
          </section>
          <section className="week-presence">
            <div className="life-overline">SEVEN DAYS OF SHOWING UP</div>
            <div>
              {lastDays(7).map((d) => {
                const has = items.some((i) =>
                  i.kind === "habit"
                    ? i.data.completions?.[dateKey(d)]
                    : i.data.date === dateKey(d),
                );
                return (
                  <span
                    key={dateKey(d)}
                    className={has ? "present" : ""}
                    title={d.toLocaleDateString()}
                  >
                    <i />
                    {d.toLocaleDateString(undefined, { weekday: "narrow" })}
                  </span>
                );
              })}
            </div>
          </section>
        </aside>
      </div>
      <footer className="overview-footer">
        <span className="footer-flower">✳</span>Build a life that feels like
        yours.<span>ONE DAY AT A TIME</span>
      </footer>
    </>
  );
}
