import React, { useEffect, useState } from "react";
import type { User } from "../types/User";
import { useTranslation } from "react-i18next";
import "../Styles/SignUp.css"; 

interface Props {
  onSignUp: (user: User) => void;
  onSwitchToSignIn: () => void;
}

const SignUp: React.FC<Props> = ({ onSignUp, onSwitchToSignIn }) => {
  const { t, i18n } = useTranslation();

  const [form, setForm] = useState<User>({
    id: Date.now(),
    username: "",
    email: "",
    password: ""
  });

  const [rePassword, setRePassword] = useState("");
  const [modalMessage, setModalMessage] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.lang = i18n.language;
  }, [i18n.language]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = () => {
    const { username, email, password } = form;

    if (!username || !email || !password || !rePassword) {
      setModalMessage(t("Please fill in all fields"));
      return;
    }

    const usernameRegex = /^[\w\u00C0-\uFFFF]{3,20}$/;
    if (!usernameRegex.test(username)) {
      setModalMessage(t("Username must be 3–20 characters long."));
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setModalMessage(t("Please enter a valid email address"));
      return;
    }

    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_])[^\s]{8,64}$/;
    if (!passwordRegex.test(password)) {
      setModalMessage(t("Password must include uppercase, lowercase, number, and special character."));
      return;
    }

    if (password !== rePassword) {
      setModalMessage(t("Passwords do not match"));
      return;
    }

    const users = JSON.parse(localStorage.getItem("users") || "[]") as User[];
    const exists = users.find((u) => u.email === email || u.username === username);
    if (exists) {
      setModalMessage(t("User already exists"));
      return;
    }

    const updatedUsers = [...users, form];
    localStorage.setItem("users", JSON.stringify(updatedUsers));
    setModalMessage(t("Account created successfully!"));
  };

  const languages = [
    { code: "en", label: "English" }, { code: "ta", label: "தமிழ்" },
    { code: "ko", label: "한국어" }, { code: "ja", label: "日本語" },
    { code: "hi", label: "हिन्दी" }
  ];

  return (
    <div className="auth-page-wrapper">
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
          <h2>{t("Create Account")}</h2>
          <p>{t("Join us to start your journey")}</p>
        </div>

        <div className="auth-form">
          <div className="input-group">
            <label>{t("Username")}</label>
            <input name="username" onChange={handleChange} />
          </div>

          <div className="input-group">
            <label>{t("Email")}</label>
            <input name="email" onChange={handleChange} />
          </div>

          <div className="input-group">
            <label>{t("Password")}</label>
            <input 
              name="password" 
              type="password" 
              onChange={handleChange} 
            />
          </div>

          <div className="input-group">
            <label>{t("Confirm Password")}</label>
            <input
              name="rePassword"
              type="password"
              value={rePassword}
              onChange={(e) => setRePassword(e.target.value)}
            />
          </div>

          <button className="auth-primary-btn" onClick={handleSubmit}>
            {t("Sign Up")}
          </button>
        </div>

        <div className="auth-footer">
          <p>{t("Already have an account?")}</p>
          <button className="auth-link-btn" onClick={onSwitchToSignIn}>
            {t("Sign In")}
          </button>
        </div>
      </div>

      {modalMessage && (
        <div className="auth-overlay">
          <div className="success-toast">
            <p style={{ marginBottom: '15px', color: '#333', fontWeight: '500' }}>{modalMessage}</p>
            <button 
              className="auth-primary-btn" 
              style={{ padding: '10px 20px' }}
              onClick={() => {
                if (modalMessage.includes("successfully")) {
                  onSwitchToSignIn();
                } else {
                  setModalMessage(null);
                }
              }}
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SignUp;