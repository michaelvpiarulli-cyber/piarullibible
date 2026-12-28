import { lazy, Suspense, useEffect, useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { useLifeStore } from "./useLifeStore";
import Icon from "./Icon";
import Dialog from "./Dialog";
import Login from "./Login";
import Editor from "./Editor";
import Overview from "./Overview";
import Habits from "./Habits";
import Goals from "./Goals";
import Notes from "./Notes";
import Preferences from "./Preferences";
import "./life.css";
const Voice = lazy(() => import("./Voice"));
const Bible = lazy(() => import("../BibleWorkspace"));
const NAV = [
  { id: "today", label: "Today", icon: "home" },
  { id: "habits", label: "Habits", icon: "habits" },
  { id: "goals", label: "2027 Goals", short: "Goals", icon: "goals" },
  { id: "notes", label: "Notes & thoughts", short: "Notes", icon: "notes" },
  { id: "voice", label: "Voice journal", icon: "mic" },
  { id: "bible", label: "Bible reading", icon: "book" },
  { id: "group", label: "Life group", icon: "people" },
];
const PRIMARY = ["today", "habits", "goals", "notes"];
function Search({ items, onClose, onChoose }) {
  const [query, setQuery] = useState("");
  const results = query.trim()
    ? items
        .filter((i) =>
          `${i.title} ${i.body}`.toLowerCase().includes(query.toLowerCase()),
        )
        .slice(0, 12)
    : items.slice(0, 6);
  return (
    <Dialog title="Find a thought." onClose={onClose} className="search-dialog">
      <label className="search-dialog-field">
        <Icon name="search" />
        <input
          autoFocus
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="A habit, a goal, a thought…"
          aria-label="Search your life workspace"
        />
      </label>
      <div className="search-results">
        {results.length ? (
          results.map((i) => (
            <button key={i.id} onClick={() => onChoose(i)}>
              <span className="life-symbol">
                <Icon
                  name={
                    i.kind === "habit"
                      ? "habits"
                      : i.kind === "goal"
                        ? "goals"
                        : i.kind === "voice"
                          ? "mic"
                          : "notes"
                  }
                  size={19}
                />
              </span>
              <span>
                <strong>{i.title}</strong>
                <small>{i.kind}</small>
              </span>
              <Icon name="diagonal" size={17} />
            </button>
          ))
        ) : (
          <p>No matching entries. Try another word.</p>
        )}
      </div>
    </Dialog>
  );
}
function Workspace({ user, preview, signOut, appearance, setAppearance }) {
  const store = useLifeStore(user, preview);
  const [route, setRoute] = useState("today"),
    [editor, setEditor] = useState(null),
    [search, setSearch] = useState(false),
    [more, setMore] = useState(false),
    [create, setCreate] = useState(false),
    [undo, setUndo] = useState(null);
  const navigate = (id) => {
    setRoute(id);
    setMore(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  const newEntry = (kind) => {
    setCreate(false);
    setEditor({ kind, item: null });
  };
  const edit = (item) => {
    if (item.kind === "voice") {
      navigate("voice");
      return;
    }
    setEditor({ kind: item.kind, item });
  };
  const archive = (item) => {
    store.archive(item);
    setUndo(item);
  };
  useEffect(() => {
    const listener = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearch((v) => !v);
      }
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
  const shared = {
    items: store.items,
    save: store.save,
    onNew: newEntry,
    onEdit: edit,
    onArchive: archive,
  };
  const routeName =
    route === "settings"
      ? "Your space"
      : NAV.find((n) => n.id === route)?.label || "Today";
  return (
    <div className="life-app">
      <a href="#life-main" className="life-skip">
        Skip to your workspace
      </a>
      <aside className="life-sidebar">
        <button
          className="life-logo"
          onClick={() => navigate("today")}
          aria-label="Piarulli Life home"
        >
          <span>p.</span>
          <div>
            PIARULLI<small>LIFE, INTENTIONALLY.</small>
          </div>
        </button>
        <span className="nav-section-label">YOUR EVERYDAY</span>
        <nav aria-label="Main navigation">
          {NAV.slice(0, 5).map((n) => (
            <button
              key={n.id}
              className={route === n.id ? "active" : ""}
              aria-current={route === n.id ? "page" : undefined}
              onClick={() => navigate(n.id)}
            >
              <Icon name={n.icon} />
              <span>{n.label}</span>
              {n.id === "goals" && <i>27</i>}
            </button>
          ))}
          <span className="nav-section-label">A LITTLE DEEPER</span>
          {NAV.slice(5).map((n) => (
            <button
              key={n.id}
              className={route === n.id ? "active" : ""}
              aria-current={route === n.id ? "page" : undefined}
              onClick={() => navigate(n.id)}
            >
              <Icon name={n.icon} />
              <span>{n.label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-quote">
          <span>✳</span>
          <p>
            Make room
            <br />
            for your life.
          </p>
          <small>ONE DAY AT A TIME</small>
        </div>
        <button
          className={`life-profile ${route === "settings" ? "active" : ""}`}
          onClick={() => navigate("settings")}
        >
          <span className="profile-avatar">M</span>
          <span>
            <strong>Michael</strong>
            <small>Your personal space</small>
          </span>
          <Icon name="settings" size={17} />
        </button>
      </aside>
      <div className="life-body">
        <header className="life-topbar">
          <div className="life-breadcrumb">
            <span>Piarulli Life</span>
            <i>/</i>
            <strong>{routeName}</strong>
          </div>
          <div className="life-topbar-actions">
            <span
              className={`sync-status ${store.status}`}
              title={store.error || "Your private workspace"}
            >
              <i />
              {store.status === "synced"
                ? "All saved"
                : store.status === "preview"
                  ? "Design preview"
                  : store.status === "syncing"
                    ? `Saving${store.pending ? ` ${store.pending}` : ""}…`
                    : store.status === "offline"
                      ? "Saved locally"
                      : "Connecting"}
            </span>
            <button
              className="topbar-search"
              aria-label="Search workspace"
              onClick={() => setSearch(true)}
            >
              <Icon name="search" size={17} />
              <span>Search</span>
              <kbd>⌘ K</kbd>
            </button>
            <button
              className="topbar-create"
              onClick={() => setCreate(true)}
              aria-label="Create something new"
            >
              <Icon name="plus" size={18} />
              <span>New</span>
            </button>
          </div>
        </header>
        {store.status === "offline" && (
          <div className="life-sync-banner" role="status">
            <Icon name="cloud" size={16} />
            <span>{store.error}</span>
            <button onClick={() => store.sync()}>Retry</button>
          </div>
        )}
        <main
          id="life-main"
          className={`life-main route-${route}`}
          tabIndex={-1}
        >
          <Suspense
            fallback={
              <div className="life-loading">
                <span>✳</span>
                <p>Making a little room…</p>
              </div>
            }
          >
            {route === "today" && (
              <Overview {...shared} onNavigate={navigate} />
            )}{" "}
            {route === "habits" && <Habits {...shared} />}{" "}
            {route === "goals" && <Goals {...shared} />}{" "}
            {route === "notes" && <Notes {...shared} />}{" "}
            {route === "voice" && (
              <Voice {...shared} user={user} preview={preview} />
            )}{" "}
            {(route === "bible" || route === "group") && (
              <>
                <div className="life-page-heading scripture-heading">
                  <div>
                    <span className="life-eyebrow">
                      {route === "bible"
                        ? "A WORD FOR THE EVERYDAY"
                        : "GROWING TOGETHER"}
                    </span>
                    <h1>
                      {route === "bible" ? (
                        <>
                          A little <em>deeper.</em>
                        </>
                      ) : (
                        <>
                          In good <em>company.</em>
                        </>
                      )}
                    </h1>
                    <p>
                      {route === "bible"
                        ? "Space for Scripture. Room for reflection."
                        : "Shared Scripture. Honest questions. A life of faith, together."}
                    </p>
                  </div>
                </div>
                <Bible
                  key={route}
                  section={route === "bible" ? "read" : "lifegroup"}
                />
              </>
            )}{" "}
            {route === "settings" && (
              <Preferences
                store={store}
                user={user}
                onSave={store.save}
                onSignOut={signOut}
                appearance={appearance}
                setAppearance={setAppearance}
              />
            )}
          </Suspense>
        </main>
      </div>
      <nav className="life-mobile-nav" aria-label="Mobile navigation">
        {NAV.filter((n) => PRIMARY.includes(n.id)).map((n) => (
          <button
            key={n.id}
            className={route === n.id ? "active" : ""}
            aria-current={route === n.id ? "page" : undefined}
            onClick={() => navigate(n.id)}
          >
            <Icon name={n.icon} />
            <span>{n.short || n.label}</span>
          </button>
        ))}
        <button
          className={!PRIMARY.includes(route) ? "active" : ""}
          onClick={() => setMore(true)}
          aria-label="More navigation"
        >
          <Icon name="more" />
          <span>More</span>
        </button>
      </nav>
      {editor && (
        <Editor
          key={editor.item?.id || editor.kind}
          {...editor}
          userId={user.id}
          onClose={() => setEditor(null)}
          onSave={store.save}
        />
      )}{" "}
      {search && (
        <Search
          items={store.items}
          onClose={() => setSearch(false)}
          onChoose={(i) => {
            setSearch(false);
            edit(i);
          }}
        />
      )}
      {create && (
        <Dialog
          title="Make a little room."
          onClose={() => setCreate(false)}
          className="create-dialog"
        >
          <div className="create-options">
            {[
              {
                kind: "note",
                icon: "notes",
                label: "A thought",
                description: "Catch an idea before it disappears.",
              },
              {
                kind: "journal",
                icon: "sun",
                label: "A reflection",
                description: "Notice what stayed with you today.",
              },
              {
                kind: "habit",
                icon: "habits",
                label: "A daily rhythm",
                description: "A small promise to yourself.",
              },
              {
                kind: "goal",
                icon: "goals",
                label: "A 2027 intention",
                description: "Something to move toward.",
              },
              {
                kind: "voice",
                icon: "mic",
                label: "A voice moment",
                description: "Some things are better said out loud.",
              },
            ].map((o) => (
              <button
                key={o.kind}
                onClick={() =>
                  o.kind === "voice"
                    ? (setCreate(false), navigate("voice"))
                    : newEntry(o.kind)
                }
              >
                <span className="life-symbol">
                  <Icon name={o.icon} />
                </span>
                <span>
                  <strong>{o.label}</strong>
                  <small>{o.description}</small>
                </span>
                <Icon name="arrow" size={18} />
              </button>
            ))}
          </div>
        </Dialog>
      )}
      {more && (
        <Dialog
          title="A little more space."
          onClose={() => setMore(false)}
          className="mobile-more-dialog"
        >
          <div className="create-options">
            {[
              ...NAV.filter((n) => !PRIMARY.includes(n.id)),
              {
                id: "settings",
                label: "Your space & settings",
                icon: "settings",
              },
            ].map((n) => (
              <button key={n.id} onClick={() => navigate(n.id)}>
                <Icon name={n.icon} />
                <span>
                  <strong>{n.label}</strong>
                </span>
                <Icon name="arrow" size={17} />
              </button>
            ))}
          </div>
        </Dialog>
      )}
      {undo && (
        <div className="life-toast" role="status">
          <Icon name="archive" size={17} />
          <span>“{undo.title}” tucked away.</span>
          <button
            onClick={() => {
              store.restore(undo);
              setUndo(null);
            }}
          >
            Undo
          </button>
          <button
            className="life-icon-button"
            aria-label="Dismiss notification"
            onClick={() => setUndo(null)}
          >
            <Icon name="close" size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
export default function LifeApp() {
  const auth = useAuth();
  const [appearance, setAppearanceState] = useState(() => {
    try {
      return localStorage.getItem("piarulli-life-appearance") || "dark";
    } catch {
      return "dark";
    }
  });
  const setAppearance = (value) => {
    setAppearanceState(value);
    try {
      localStorage.setItem("piarulli-life-appearance", value);
    } catch {
      /* remains in memory */
    }
  };
  useEffect(() => {
    document.documentElement.dataset.theme = appearance;
    document.documentElement.classList.add("life-mode");
    document.title = "Piarulli — Life, intentionally.";
    document
      .querySelectorAll('meta[name="theme-color"]')
      .forEach((m) =>
        m.setAttribute(
          "content",
          appearance === "dark" ? "#101211" : "#f6f5f0",
        ),
      );
    return () => document.documentElement.classList.remove("life-mode");
  }, [appearance]);
  if (auth.loading)
    return (
      <div className="life-session-loading">
        <span>p.</span>
        <p>Opening your space.</p>
      </div>
    );
  if (!auth.user) return <Login signIn={auth.signIn} />;
  return (
    <Workspace
      key={auth.user.id}
      user={auth.user}
      preview={auth.preview}
      signOut={auth.signOut}
      appearance={appearance}
      setAppearance={setAppearance}
    />
  );
}
