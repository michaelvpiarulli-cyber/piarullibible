import { useState } from "react";
import Icon from "./Icon";
export default function Login({ signIn }) {
  const [username, setUsername] = useState("Michael"),
    [password, setPassword] = useState(""),
    [visible, setVisible] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <div className="life-login">
      <div className="login-editorial">
        <a href="#login-form" className="life-logo">
          <span>p.</span>
          <div>
            PIARULLI<small>LIFE, INTENTIONALLY.</small>
          </div>
        </a>
        <div className="login-orbit" aria-hidden="true">
          <i />
          <i />
          <i />
          <span>✳</span>
        </div>
        <div className="login-manifesto">
          <span className="life-eyebrow">
            YOUR OWN LITTLE CORNER OF THE WORLD
          </span>
          <h1>
            Less noise.
            <br />
            More <em>meaning.</em>
          </h1>
          <p>
            A home for your habits, your ambitions,
            <br />
            and everything you’re becoming.
          </p>
        </div>
        <footer>
          A LIFE IN PROGRESS.<span>EST. 2027</span>
        </footer>
      </div>
      <div className="login-form-side">
        <div className="login-date">
          YOUR PERSONAL OPERATING SYSTEM<span>01 / EVERY DAY</span>
        </div>
        <form
          id="login-form"
          className="login-form"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            const result = await signIn(username, password);
            setBusy(false);
            if (result.error) setError(result.error);
            else setPassword("");
          }}
        >
          <span className="login-spark">✳</span>
          <span className="life-eyebrow">WELCOME TO YOUR SPACE</span>
          <h2>
            Come on <em>in.</em>
          </h2>
          <p>A little room to think. A little room to grow.</p>
          <label>
            <span>Username</span>
            <input
              autoComplete="username"
              autoCapitalize="none"
              spellCheck="false"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Your username"
            />
          </label>
          <label>
            <span>Password</span>
            <div className="password-input">
              <input
                type={visible ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Your password"
              />
              <button
                type="button"
                aria-label={visible ? "Hide password" : "Show password"}
                onClick={() => setVisible(!visible)}
              >
                {visible ? "Hide" : "Show"}
              </button>
            </div>
          </label>
          {error && (
            <p className="life-error" role="alert">
              {error}
            </p>
          )}
          <button
            className="life-button login-submit"
            type="submit"
            disabled={busy}
          >
            {busy ? "Opening your space…" : "Step inside"}
            <Icon name="arrow" size={19} />
          </button>
          <div className="login-privacy">
            <Icon name="lock" size={14} />
            <span>Your thoughts are yours. Always.</span>
          </div>
        </form>
        <footer>
          ONE DAY AT A TIME.<span>Built for a life that feels like you.</span>
        </footer>
      </div>
    </div>
  );
}
