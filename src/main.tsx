import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Analytics } from "@vercel/analytics/react";
import App from "./App";
import "./index.css";
import "./themes.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
    {/* Cookieless page-view analytics; reports nothing in local dev */}
    <Analytics />
  </StrictMode>,
);
