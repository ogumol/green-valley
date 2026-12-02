import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  HashRouter,
  Link,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  Activity,
  Building2,
  ChevronRight,
  Download,
  Factory,
  Grid2X2,
  Handshake,
  LayoutDashboard,
  LogIn,
  Map,
  Menu,
  Moon,
  Network,
  Settings,
  Shield,
  Store,
  Sun,
  Trees,
  UserRound,
  X,
} from "lucide-react";
import { Provider, usePark } from "./data/store";
import { db } from "./data/client";
import { Overview } from "./features/Overview";
import { MapPanel } from "./map/MapPanel";
import { Market } from "./features/Market";
import { Companies } from "./features/Companies";
import { Agreements } from "./features/Agreements";
import { Infrastructure } from "./features/Infrastructure";
import { Balances } from "./features/Balances";
import { ExportCenter } from "./features/Export";
import { Admin } from "./features/Admin";
import { SignIn, Verify, captureLink } from "./features/Auth";
import { Heading } from "./features/ui";
import "./style.css";
import metadata from "../package.json";
const token = captureLink();
const navigation = [
  ["Overview", "/", LayoutDashboard],
  ["Industrial park map", "/map", Map],
  ["Marketplace", "/market", Store],
  ["Companies", "/companies", Building2],
  ["Exchange agreements", "/agreements", Handshake],
  ["Infrastructure", "/infrastructure", Network],
  ["Material & energy balances", "/balances", Activity],
  ["Export center", "/export", Download],
] as const;
function Shell({ mode }: { mode: (s: boolean) => void }) {
  const { state, member, signed, sample, ready, error, refresh } = usePark(),
    loc = useLocation(),
    navigate = useNavigate(),
    [menu, setMenu] = useState(false),
    [dark, setDark] = useState(() => localStorage.getItem("theme") === "dark");
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);
  useEffect(() => {
    setMenu(false);
    window.scrollTo(0, 0);
  }, [loc.pathname]);
  const route = navigation.find(([, p]) =>
    p === "/" ? loc.pathname === "/" : loc.pathname.startsWith(p),
  );
  function switchMode() {
    mode(!sample);
    navigate("/");
  }
  return (
    <div className="shell">
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main")?.focus();
        }}
      >
        Skip to content
      </a>
      <aside className={menu ? "open" : ""}>
        <div className="brand">
          <div className="brand-icon">
            <Trees size={26} />
          </div>
          <div>
            <b>Green Valley</b>
            <span>Industrial Symbiosis Hub</span>
          </div>
          <button
            className="mobile-close"
            aria-label="Close navigation"
            onClick={() => setMenu(false)}
          >
            <X />
          </button>
        </div>
        <div className="navgroup">WORKSPACE</div>
        <nav>
          {navigation.map(([label, path, Icon]) => (
            <NavLink key={path} to={path} end={path === "/"}>
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="navgroup">MANAGEMENT</div>
        <nav>
          {member?.company_id && (
            <NavLink to="/my-company">
              <Factory size={18} />
              My company
            </NavLink>
          )}
          {member?.role === "park_admin" && (
            <NavLink to="/admin">
              <Shield size={18} />
              Administration
            </NavLink>
          )}
          <NavLink to="/settings">
            <Settings size={18} />
            Settings
          </NavLink>
        </nav>
        <div className="sidebar-bottom">
          <span className="uab">UAB</span>
          <span>
            Universitat Autònoma
            <br />
            de Barcelona
          </span>
        </div>
      </aside>
      {menu && (
        <button
          className="scrim"
          aria-label="Dismiss navigation"
          onClick={() => setMenu(false)}
        />
      )}
      <div className="maincol">
        <header>
          <div className="crumb">
            <button
              className="mobile-menu"
              aria-label="Open navigation"
              onClick={() => setMenu(true)}
            >
              <Menu size={18} />
            </button>
            <Grid2X2 size={16} /> <span>Workspace</span>
            <ChevronRight size={13} />
            <b>
              {route?.[0] ??
                (loc.pathname === "/admin"
                  ? "Administration"
                  : loc.pathname === "/settings"
                    ? "Settings"
                    : "Account")}
            </b>
          </div>
          <div className="actions">
            <span className="mode">
              <i />
              {sample ? "Sample park" : "Shared park"}
            </span>
            <button
              aria-label="Toggle color theme"
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            {signed ? (
              <button
                onClick={async () => {
                  await db?.auth.signOut();
                  await refresh();
                  navigate("/");
                }}
              >
                <UserRound size={15} />
                Sign out
              </button>
            ) : (
              <Link className="btn" to="/signin">
                <LogIn size={15} />
                Sign in
              </Link>
            )}
          </div>
        </header>
        <main id="main" tabIndex={-1}>
          {error && (
            <div role="alert" className="notice">
              {error} <button onClick={() => void refresh()}>Retry</button>
            </div>
          )}
          {!ready && !error && <p>Loading shared park…</p>}
          {ready && (
            <Routes>
              <Route path="/" element={<Overview />} />
              <Route
                path="/map"
                element={
                  <>
                    <Heading
                      title="Industrial park map"
                      sub={
                        sample
                          ? "Sample layout · Select a parcel or network to inspect it."
                          : "Select a parcel or network to inspect it."
                      }
                    />
                    <MapPanel />
                  </>
                }
              />
              <Route path="/market" element={<Market />} />
              <Route path="/companies" element={<Companies />} />
              <Route path="/companies/:id" element={<Companies />} />
              <Route path="/my-company" element={<Companies mine />} />
              <Route path="/agreements" element={<Agreements />} />
              <Route path="/infrastructure" element={<Infrastructure />} />
              <Route path="/export" element={<ExportCenter />} />
              <Route path="/balances" element={<Balances />} />
              <Route path="/signin" element={<SignIn />} />
              <Route path="/verify" element={<Verify token={token} />} />
              <Route path="/admin" element={<Admin />} />
              <Route
                path="/settings"
                element={
                  <>
                    <Heading title="Settings" />
                    <section className="panel pad">
                      <h2>Workspace</h2>
                      <p>
                        {sample
                          ? "Read-only sample with illustrative placements and proposed routes."
                          : "Shared park with live company records and individually authorized editors."}
                      </p>
                      {db && (
                        <button onClick={switchMode}>
                          {sample ? "Open shared park" : "Explore sample park"}
                        </button>
                      )}
                      <h3>Appearance</h3>
                      <button onClick={() => setDark(!dark)}>
                        Use {dark ? "light" : "dark"} mode
                      </button>
                      <h3>Privacy</h3>
                      <p>
                        Public records identify companies. Administrators manage
                        institutional emails, display names and membership to
                        authorize students. Authorized actions are logged
                        internally. Contact the park administrator to request
                        removal.
                      </p>
                      <small>
                        Green Valley v{metadata.version} ·{" "}
                        {state.companies.length} companies
                      </small>
                    </section>
                  </>
                }
              />
              <Route
                path="*"
                element={
                  <p>
                    Page unavailable. <Link to="/">Return to overview</Link>
                  </p>
                }
              />
            </Routes>
          )}
        </main>
        <footer>
          <span>Green Valley · Industrial Symbiosis Hub</span>
          <span>v{metadata.version}</span>
        </footer>
      </div>
    </div>
  );
}
function App() {
  const [sample, setSample] = useState(
    () =>
      !!db &&
      new URLSearchParams(location.search).get("sample") === "1" &&
      !token,
  );
  function mode(s: boolean) {
    const u = new URL(location.href);
    if (s) u.searchParams.set("sample", "1");
    else u.searchParams.delete("sample");
    history.replaceState(null, "", u);
    setSample(s);
  }
  return (
    <Provider key={String(sample)} sample={sample}>
      <HashRouter>
        <Shell mode={mode} />
      </HashRouter>
    </Provider>
  );
}
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
