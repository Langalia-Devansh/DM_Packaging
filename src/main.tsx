import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { request, ApiError, type Snapshot } from "./api";
import { ShopScreens } from "./screens";
import { mountShop } from "./workflows";
import "./style.css";
import "./themes.css";
import { ThemeSelect } from "./theme";
import { getLanguage, setLanguage, translate as t } from "./i18n";

function Login({ onLogin }: { onLogin: (s: Snapshot) => void }) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [show, setShow] = useState(false);
  return (
    <form
      className="login panel"
      translate="no"
      onSubmit={async (e) => {
        e.preventDefault();
        const values = new FormData(e.currentTarget);
        setBusy(true);
        setError("");
        try {
          await request("login", Object.fromEntries(values));
          onLogin(await request<Snapshot>("shop"));
        } catch (err) {
          setError((err as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <label className="login-language">{t("Language")}
        <select aria-label={t("Language")} value={getLanguage()} onChange={e => setLanguage(e.target.value)}>
          <option value="gu">ગુજરાતી</option><option value="hi">हिन्दी</option><option value="en">English</option>
        </select>
      </label>
      <ThemeSelect />
      <img className="dm-logo" src="/logo.webp" alt="DM Packaging" />
      <div className="brand">DM PACKAGING</div>
      <p className="login-intro">{t("Sign in to manage your shop")}</p>
      <label className="field">
        {t("Username")}
        <input
          name="username"
          id="loginUser"
          autoComplete="username"
          defaultValue="DMPACKAGING"
          required
        />
      </label>
      <label className="field">
        {t("Password")}
        <input
          name="password"
          id="loginPass"
          autoComplete="current-password"
          type={show ? "text" : "password"}
          required
        />
      </label>
      <button
        type="button"
        className="secondary"
        onClick={() => setShow(!show)}
      >
        {t(show ? "Hide password" : "Show password")}
      </button>{" "}
      <button className="login-submit" disabled={busy}>{t(busy ? "Loading" : "Login")}</button>
      <button
        type="button"
        className="secondary"
        onClick={async () => {
          const pin = prompt(t("Enter your six-digit recovery PIN"));
          if (pin === null) return;
          const password = prompt(t("Enter a new password (at least 4 characters)"));
          if (password === null) return;
          if (password !== prompt(t("Confirm new password"))) {
            setError("Passwords must match");
            return;
          }
          try {
            await request("recover", { pin, password });
            setError("Password changed. Sign in with your new password.");
          } catch (e) {
            setError((e as Error).message);
          }
        }}
      >
        {t("Forgot password?")}
      </button>
      <p role="alert">{t(error)}</p>
    </form>
  );
}
function Workspace({ initial }: { initial: Snapshot }) {
  const [notice, setNotice] = useState("");
  useEffect(() => {
    let cancelled=false;
    let cleanup: (()=>void)|undefined;
    queueMicrotask(()=>{if(!cancelled) cleanup=mountShop(initial,setNotice);});
    return ()=>{cancelled=true;cleanup?.();};
  }, [initial]);
  return (
    <>
      {notice && (
        <aside className="notice" role="status">
          {t(notice)} <button onClick={() => location.reload()}>{t("Reload")}</button>
        </aside>
      )}
      <ShopScreens />
    </>
  );
}
function App() {
  const [, refreshLanguage] = useState(0);
  useEffect(() => {
    const update = () => refreshLanguage(value => value + 1);
    document.documentElement.lang = getLanguage();
    window.addEventListener("dm-language", update);
    return () => window.removeEventListener("dm-language", update);
  }, []);
  const [shop, setShop] = useState<Snapshot | null>(),
    [failure, setFailure] = useState("");
  useEffect(() => {
    request<Snapshot>("shop")
      .then(setShop)
      .catch((e) => {
        if (e instanceof ApiError && e.status === 401) setShop(null);
        else setFailure(e.message);
      });
  }, []);
  if (failure)
    return (
      <main className="panel">
        {t(failure)} <button onClick={() => location.reload()}>{t("Retry")}</button>
      </main>
    );
  return shop === undefined ? (
    <p className="loading-state" role="status">{t("Loading")}</p>
  ) : shop ? (
    <Workspace initial={shop} />
  ) : (
    <Login onLogin={setShop} />
  );
}
createRoot(document.getElementById("root")!).render(<App />);
