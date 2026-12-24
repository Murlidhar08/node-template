import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { apiUrl } from "@/lib/api-client";
import { App } from "./App";
import "./index.css";

async function loadRuntimeConfig() {
  try {
    const res = await fetch(apiUrl("/api/config"), { credentials: "include" });
    if (res.ok) {
      window.__RUNTIME_CONFIG__ = await res.json();
    }
  } catch {
    // Fallback to Vite build-time env variables
  }
}

loadRuntimeConfig().finally(() => {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
});
