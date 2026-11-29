import "@fontsource/inter/latin-ext-800.css";
import "@fontsource/inter/latin-800.css";
import "@fontsource/inter/latin-ext-700.css";
import "@fontsource/inter/latin-700.css";
import "@fontsource/inter/latin-ext-600.css";
import "@fontsource/inter/latin-ext-500.css";
import "@fontsource/inter/latin-ext-400.css";
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import { LanguageProvider } from "./i18n/LanguageContext";
import App from "./App";
import { AuthProvider } from "./context/AuthContext";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <LanguageProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
