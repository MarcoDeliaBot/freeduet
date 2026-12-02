import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Root } from "./Root";
import "./styles.css";
import "./first-run.css";

const root = document.getElementById("root");
if (!root)
  throw new Error("index.html has no #root for the window to render into.");

createRoot(root).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
