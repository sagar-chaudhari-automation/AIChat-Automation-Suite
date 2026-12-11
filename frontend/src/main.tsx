import React from "react";
import { createRoot } from "react-dom/client";
import { Chatbot } from "./Chatbot";
import "./styles.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Missing root element");
}

createRoot(rootElement).render(
  <React.StrictMode>
    <Chatbot />
  </React.StrictMode>,
);
