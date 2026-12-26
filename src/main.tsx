import "@fontsource/andika/400.css";
import "@fontsource/andika/700.css";
import "@fontsource-variable/figtree";
import "./styles.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { startComfort } from "./logic/comfort";
import { startKeep } from "./logic/keep";

startComfort();
startKeep();
// Keeps the app and its listening model on the device, so practice works with no internet.
if (import.meta.env.PROD && "serviceWorker" in navigator) void navigator.serviceWorker.register("/sw.js").catch(() => {});

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
