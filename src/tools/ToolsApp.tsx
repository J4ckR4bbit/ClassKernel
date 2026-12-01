import { useCallback, useEffect, useState } from "react";
import { useApp, useAppPick } from "../store/appStore";
import { useTheme } from "../store/theme";
import { TimerPreset } from "../lib/types";
import { toolGroup, webToolGroups, webTools } from "../plugins/registry";
import { PluginPane } from "../components/PluginView";
import Overlays from "../components/Overlays";
import Icon from "../components/Icon";
import ToolsHome from "./ToolsHome";
import { PRESETS_KEY, parsePresets, toolFromHash, toolHash } from "./routing";
import "./tools-site.css";

// The tools website: the teaching tools on their own, in any browser, with no
// installer and no class data (`npm run build:tools`; see docs/development.md),
// in St Benedict's College's navy and gold (main.tsx sets the colours).
//
// It is the same code as the desktop app's tools. The app's store is started
// the way demo mode starts it (in memory, nothing on disk), so a tool's
// toasts, dialogs and pop-ups work unchanged; the demo class is never shown.
// Each tool has an address of its own (…/#/galvanic-cell) to bookmark or share,
// and the front page lists them as links to those addresses.

const TOOLS = webTools();
const GROUPS = webToolGroups();

function readPresets(): TimerPreset[] | null {
  try {
    return parsePresets(localStorage.getItem(PRESETS_KEY));
  } catch {
    return null;
  }
}

/** The browser's own colour around the page (a phone's address bar), to match the header. */
function setBrowserColour(colour: string) {
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);
  }
  meta.content = colour;
}

// The tab's icon: the front page's flask, navy on gold. index.html has none,
// since the desktop app doesn't want one.
const FAVICON =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#323276"/><rect x="4" y="54" width="56" height="5" rx="2.5" fill="#d1ad53"/><path d="M25 11h14M28 11v14L16 44c-2 4 0 7 5 7h22c5 0 7-3 5-7L36 25V11" fill="none" stroke="#d1ad53" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M21 42h22l3 5c1 2 0 3-2 3H20c-2 0-3-1-2-3z" fill="#d1ad53"/></svg>',
  );

export default function ToolsApp() {
  const { view, activePlugin, openPlugin, setView, boot } = useAppPick("view", "activePlugin", "openPlugin", "setView", "boot");
  const theme = useTheme((t) => t.theme);
  const [ready, setReady] = useState(false);
  // The tool last closed, so the front page can put you back beside it.
  const [returnTo, setReturnTo] = useState<string | null>(null);

  // Start the store, switch every tool on, bring back this browser's timer
  // presets, and open the tool the address names (a bookmark, a shared link),
  // all before the first screen, so the address is never rewritten on the way in.
  useEffect(() => {
    let live = true;
    void (async () => {
      await boot();
      if (!live) return;
      const presets = readPresets();
      useApp.setState((s) => ({
        userPrefs: { ...s.userPrefs, enabledPlugins: TOOLS.map((t) => t.id) },
        ...(presets ? { timerPresets: presets } : {}),
      }));
      const linked = toolFromHash(location.hash, TOOLS);
      if (linked) openPlugin(linked);
      setReady(true);
    })();
    return () => {
      live = false;
    };
  }, [boot, openPlugin]);

  useEffect(() => {
    let icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!icon) {
      icon = document.createElement("link");
      icon.rel = "icon";
      document.head.appendChild(icon);
    }
    icon.href = FAVICON;
  }, []);

  useEffect(() => setBrowserColour(theme === "dark" ? "#1b1b3f" : "#323276"), [theme]);

  // There is no data folder here, so the test timer's presets stay in this browser.
  useEffect(() => {
    if (!ready) return;
    return useApp.subscribe((s, before) => {
      if (s.timerPresets === before.timerPresets) return;
      try {
        localStorage.setItem(PRESETS_KEY, JSON.stringify(s.timerPresets));
      } catch {
        // Not remembered; the presets still work until the page closes.
      }
    });
  }, [ready]);

  const tool = view === "plugin" ? TOOLS.find((t) => t.id === activePlugin) : undefined;

  const goHome = useCallback(() => {
    if (tool) setReturnTo(tool.id);
    setView("home");
  }, [tool, setView]);

  // The open tool follows the address (a link on the front page, the browser's
  // Back and Forward, an address typed by hand), and the address follows the open tool.
  useEffect(() => {
    if (!ready) return;
    const follow = () => {
      const id = toolFromHash(location.hash, TOOLS);
      if (id) openPlugin(id);
      else goHome();
    };
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, [ready, openPlugin, goHome]);

  useEffect(() => {
    if (!ready) return;
    const want = toolHash(tool?.id ?? null);
    if (location.hash !== want) history.pushState(null, "", want || location.pathname + location.search);
    document.title = tool ? `${tool.name} — ClassKernel tools` : "ClassKernel tools";
  }, [ready, tool]);

  if (!ready) return <div className="boot-screen">Loading…</div>;

  return (
    <div className="app-shell tools-site">
      <div className="app-body">
        <header className="top-bar site-bar no-print">
          {tool ? (
            <button className="icon-btn site-back" onClick={goHome} aria-label="Back to all tools" title="Back to all tools">
              <Icon name="arrow_back" />
            </button>
          ) : (
            <span className="site-logo" aria-hidden>
              <Icon name="science" size={24} />
            </span>
          )}
          <div className="site-titles">
            <span className="site-overline">{tool ? toolGroup(tool.group).name : "Physical Sciences"}</span>
            <h1 className="top-bar-title">{tool ? tool.name : "ClassKernel tools"}</h1>
          </div>
        </header>
        <main className={`main-pane ${tool ? "site-tool-pane" : "site-home-pane"}`}>
          {tool ? <PluginPane key={tool.id} plugin={tool} /> : <ToolsHome groups={GROUPS} returnTo={returnTo} onOpen={openPlugin} />}
        </main>
      </div>
      <Overlays />
    </div>
  );
}
