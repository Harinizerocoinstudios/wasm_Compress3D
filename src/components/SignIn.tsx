import React, { useEffect, useState } from "react";
import type { User } from "../types/User";
import { useTranslation } from "react-i18next";
import "../Styles/SignIn.css";

interface Props {
  onLogin: (user: User) => void;
  onSwitchToSignUp: () => void;
}

const SignIn: React.FC<Props> = ({ onLogin, onSwitchToSignUp }) => {
  const { t, i18n } = useTranslation();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  useEffect(() => {
    document.documentElement.lang = i18n.language;
  }, [i18n.language]);

  const handleLogin = () => {
    if (!identifier || !password) {
      setError(t("Please fill in all fields"));
      return;
    }

    const users = JSON.parse(localStorage.getItem("users") || "[]") as User[];
    const user = users.find(
      (u) =>
        (u.email === identifier || u.username === identifier) &&
        u.password === password
    );

    if (user) {
      setError("");
      setShowSuccessModal(true);
      setTimeout(() => {
        setShowSuccessModal(false);
        onLogin(user);
      }, 1500);
    } else {
      setError(t("Invalid email/username or password"));
    }
  };

  const languages = [
    { code: "en", label: "English" }, { code: "ta", label: "தமிழ்" },
    { code: "ko", label: "한국어" }, { code: "ja", label: "日本語" },
    { code: "hi", label: "हिन्दी" }, { code: "te", label: "తెలుగు" }
  ];

  return (
    <div className="auth-page-wrapper">
      {showSuccessModal && (
        <div className="auth-overlay">
          <div className="success-toast">
            <span className="toast-icon">✓</span>
            <p>{t("Signed in successfully!")}</p>
          </div>
        </div>
      )}

      <div className="auth-card">
        <div className="auth-lang-container">
          <select
            className="auth-lang-select"
            value={i18n.language.split("-")[0]}
            onChange={(e) => i18n.changeLanguage(e.target.value)}
          >
            {languages.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.label}
              </option>
            ))}
          </select>
        </div>

        <div className="auth-header">
          <h1>KSHOWS</h1>
          <h2>{t("Welcome Back!")}</h2>
          <p>{t("Login to manage your watchlist")}</p>
        </div>

        <div className="auth-form">
          <div className="input-group">
            <label>{t("Email or Username")}</label>
            <input
              type="text"
              value={identifier}
              onChange={(e) => {setIdentifier(e.target.value); setError("");}}
            />
          </div>

          <div className="input-group">
            <label>{t("Password")}</label>
            <input
              type="password"
              value={password}
              /* Clipboard events removed to allow copy/paste */
              onChange={(e) => {setPassword(e.target.value); setError("");}}
            />
          </div>

          {error && <p className="auth-error-msg">{error}</p>}

          <button className="auth-primary-btn" onClick={handleLogin}>
            {t("Sign In")}
          </button>
        </div>

        <div className="auth-footer">
          <p>{t("Don't have an account?")}</p>
          <button className="auth-link-btn" onClick={onSwitchToSignUp}>
            {t("Create Account")}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SignIn;