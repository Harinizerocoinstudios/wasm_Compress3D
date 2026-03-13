import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";

// 🌐 i18n setup
import "./data/i18n";
import { I18nextProvider } from "react-i18next";
import i18n from "./data/i18n";

// ✅ Optional: Ensure <html lang="..."> is set on initial load
const Root = () => {
  useEffect(() => {
    document.documentElement.lang = i18n.language;
  }, []);

  return <App />;
};

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <I18nextProvider i18n={i18n}>
      <Root />
    </I18nextProvider>
  </StrictMode>
);
