import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";

import "./app/globals.css";
import "./app/font.css";
import "./styles/tiptap.scss";
import "sonner/dist/styles.css";

import { getRouter } from "./router";

const router = getRouter();
const container = document.getElementById("root");

if (!container) {
  throw new Error("Missing #root container");
}

createRoot(container).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
);
