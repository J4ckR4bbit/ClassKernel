import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import ToolsApp from "./tools/ToolsApp";
import { installMissingFolderDemo } from "./lib/demoMissingFolder";
import { initTheme, revealWindow } from "./store/theme";
// Roboto, bundled (the CSP allows no font CDN): the three weights the app uses,
// Latin and Latin Extended only, so accented names still render in it.
import "@fontsource/roboto/latin-400.css";
import "@fontsource/roboto/latin-ext-400.css";
import "@fontsource/roboto/latin-500.css";
import "@fontsource/roboto/latin-ext-500.css";
import "@fontsource/roboto/latin-700.css";
import "@fontsource/roboto/latin-ext-700.css";
import "./styles.css";

// `vite build --mode tools` makes the tools website instead of the app: the
// same tools with no class data around them (src/tools/ToolsApp.tsx), always
// in St Benedict's College's navy and gold.
const toolsSite = import.meta.env.MODE === "tools";

// Before the first render, so a dark theme never starts with a white flash.
initTheme(toolsSite ? { palette: "navy" } : undefined);
if (!toolsSite) installMissingFolderDemo();

const Root = toolsSite ? ToolsApp : App;

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>,
);

// After React has drawn the first screen (a timer rather than an animation
// frame: frames don't run in a window that is still hidden).
setTimeout(() => void revealWindow(), 0);
