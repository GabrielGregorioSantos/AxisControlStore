import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles/index.css";
import { useThemeStore } from "@/store/theme";

// Aplica tema inicial antes do render para evitar flash
const initialTheme = useThemeStore.getState().theme;
if (initialTheme === "dark") {
  document.documentElement.classList.add("dark");
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
