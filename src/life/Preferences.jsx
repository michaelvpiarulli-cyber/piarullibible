import { useRef, useState } from "react";
import Icon from "./Icon";
import { goalProgress, validateLifeBackup } from "./model";
export default function Preferences({
  store,
  user,
  onSave,
  onSignOut,
  appearance,
  setAppearance,
}) {
  const [message, setMessage] = useState(""),
    [error, setError] = useState("");
  const file = useRef(null);
  const exportData = () => {
    const url = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            {
              app: "piarulli-life",
              version: 1,
              exportedAt: new Date().toISOString(),
              entries: store.allItems,
            },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `piarulli-life-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage(
      "Your backup has been prepared. Audio files are stored separately; this file contains their references.",
    );
  };
  const importData = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setError("");
    try {
      if (f.size > 20 * 1024 * 1024)
        throw new Error("Choose a backup smaller than 20 MB.");
      const value = JSON.parse(await f.text());
      const imported = validateLifeBackup(value);
      const ids = new Set(store.allItems.map((i) => i.id));
      let count = 0;
      for (const entry of imported) {
        if (!ids.has(entry.id)) {
          onSave({ ...entry, user_id: user.id });
          count++;
        }
      }
      setMessage(
        `${count} new entries imported. Existing entries were kept. Voice recordings remain tied to the original account.`,
      );
    } catch (err) {
      setError(err.message);
    }
  };
  const archived = store.allItems.filter((i) => i.archived_at);
  return (
    <>
      <div className="life-page-heading">
        <div>
          <span className="life-eyebrow">MAKE YOURSELF AT HOME</span>
          <h1>
            Your space.
            <br />
            <em>Your way.</em>
          </h1>
          <p>A few things that make this place yours.</p>
        </div>
      </div>
      <section className="life-settings-group life-panel">
        <header>
          <h2>The look & feel.</h2>
          <span>Quietly personal.</span>
        </header>
        <div className="life-setting-row">
          <div>
            <strong>Appearance</strong>
            <p>Dark by default. Always easy on the eyes.</p>
          </div>
          <div className="life-tabs">
            <button
              aria-pressed={appearance === "dark"}
              onClick={() => setAppearance("dark")}
            >
              <Icon name="moon" size={16} />
              Dark
            </button>
            <button
              aria-pressed={appearance === "light"}
              onClick={() => setAppearance("light")}
            >
              <Icon name="sun" size={16} />
              Light
            </button>
          </div>
        </div>
        <div className="life-setting-row">
          <div>
            <strong>Your account</strong>
            <p>Signed in as {user.user_metadata?.display_name || "Michael"}.</p>
          </div>
          <button className="life-button secondary" onClick={onSignOut}>
            Sign out
            <Icon name="logout" size={17} />
          </button>
        </div>
      </section>
      <section className="life-settings-group life-panel">
        <header>
          <h2>A place for everything.</h2>
          <span>Across your devices.</span>
        </header>
        <div className="life-setting-row">
          <div>
            <strong>Workspace sync</strong>
            <p>
              {store.status === "synced"
                ? "Your entries are saved to your private Supabase workspace."
                : store.status === "preview"
                  ? "Design preview. Entries are kept on this device only."
                  : store.error || "Connecting to your private workspace…"}
            </p>
          </div>
          <button
            className="life-button secondary"
            onClick={() => store.sync()}
          >
            <Icon name="upload" size={16} />
            Sync now
          </button>
        </div>
        <div className="life-setting-row">
          <div>
            <strong>Keep a copy</strong>
            <p>
              Export your habits, goals, notes, journals, and recording
              references.
            </p>
          </div>
          <div className="settings-action-row">
            <button className="life-button secondary" onClick={exportData}>
              <Icon name="download" size={17} />
              Export
            </button>
            <button
              className="life-button secondary"
              onClick={() => file.current.click()}
            >
              Import
            </button>
            <input
              hidden
              ref={file}
              type="file"
              accept="application/json,.json"
              onChange={importData}
            />
          </div>
        </div>
      </section>
      {archived.length > 0 && (
        <section className="life-settings-group life-panel">
          <header>
            <h2>Not gone. Just tucked away.</h2>
            <span>{archived.length} archived</span>
          </header>
          {archived.map((i) => (
            <div key={i.id} className="life-setting-row">
              <div>
                <strong>{i.title}</strong>
                <p>
                  {i.kind}
                  {i.kind === "goal" ? ` · ${goalProgress(i)}% complete` : ""}
                </p>
              </div>
              <button
                className="life-button secondary"
                onClick={() => store.restore(i)}
              >
                <Icon name="undo" size={16} />
                Restore
              </button>
            </div>
          ))}
        </section>
      )}
      {message && (
        <p className="life-success" role="status">
          {message}
        </p>
      )}
      {error && (
        <p className="life-error" role="alert">
          {error}
        </p>
      )}
      <footer className="overview-footer">
        <span className="footer-flower">✳</span>Piarulli Life
        <span>A LIFE IN PROGRESS.</span>
      </footer>
    </>
  );
}
