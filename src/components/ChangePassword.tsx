import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import "../Styles/ChangePassword.css";

const ChangePassword: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [showSuccess, setShowSuccess] = useState(false); // Success Modal State
  const navigate = useNavigate();

  useEffect(() => {
    document.documentElement.lang = i18n.language;
  }, [i18n.language]);

  const blockClipboard = (e: React.ClipboardEvent) => {
    e.preventDefault();
  };

  const handleForgotPassword = () => {
    const users = JSON.parse(localStorage.getItem("users") || "[]");
    const username = localStorage.getItem("loggedInUser");
    const user = users.find((u: any) => u.username === username);
    if (user) {
      alert(`${t("Security Reminder")}: ${t("Your current password is")} "${user.password}"`);
    }
  };

  const handleChangePassword = () => {
    const users = JSON.parse(localStorage.getItem("users") || "[]");
    const username = localStorage.getItem("loggedInUser");
    const userIndex = users.findIndex((u: any) => u.username === username);

    if (userIndex === -1) return;
    const user = users[userIndex];

    if (currentPassword !== user.password) {
      setError(t("Current password is incorrect"));
      return;
    }
    if (newPassword === currentPassword) {
      setError(t("New password must be different from current password"));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t("Passwords do not match"));
      return;
    }
    if (newPassword.length < 6) {
      setError(t("Password must be at least 6 characters"));
      return;
    }

    // Save Logic
    users[userIndex].password = newPassword;
    localStorage.setItem("users", JSON.stringify(users));
    
    // Show Modal instead of Alert
    setShowSuccess(true);
  };

  return (
    <div className="cp-wrapper">
      {/* SUCCESS MODAL OVERLAY */}
      {showSuccess && (
        <div style={modalOverlayStyle}>
          <div style={modalBoxStyle}>
            <div style={{ fontSize: "50px", marginBottom: "15px" }}>✅</div>
            <h3 style={{ margin: "0 0 10px 0", color: "#1a1a1a" }}>{t("Success!")}</h3>
            <p style={{ margin: "0 0 25px 0", color: "#666", fontSize: "14px" }}>
              {t("Your password has been updated successfully.")}
            </p>
            <button 
              onClick={() => navigate("/settings")} 
              style={modalButtonStyle}
            >
              {t("Back to Settings")}
            </button>
          </div>
        </div>
      )}

      <div className="cp-container">
        <div style={{ fontSize: "40px", marginBottom: "10px" }}>🔐</div>
        <h2>{t("Change Password")}</h2>
        <p className="subtitle">{t("Update your account security")}</p>

        <div className="cp-form-row">
          <label htmlFor="currentPassword">{t("Current Password")}</label>
          <input
            id="currentPassword"
            type="password"
            placeholder="••••••••"
            value={currentPassword}
            onCopy={blockClipboard}
            onPaste={blockClipboard}
            onCut={blockClipboard}
            onChange={(e) => {setCurrentPassword(e.target.value); setError("");}}
          />
        </div>

        <div className="cp-form-row">
          <label htmlFor="newPassword">{t("New Password")}</label>
          <input
            id="newPassword"
            type="password"
            placeholder="••••••••"
            value={newPassword}
            onCopy={blockClipboard}
            onPaste={blockClipboard}
            onCut={blockClipboard}
            onChange={(e) => {setNewPassword(e.target.value); setError("");}}
          />
        </div>

        <div className="cp-form-row">
          <label htmlFor="confirmPassword">{t("Confirm New Password")}</label>
          <input
            id="confirmPassword"
            type="password"
            placeholder="••••••••"
            value={confirmPassword}
            onCopy={blockClipboard}
            onPaste={blockClipboard}
            onCut={blockClipboard}
            onChange={(e) => {setConfirmPassword(e.target.value); setError("");}}
          />
        </div>

        {error && <div className="cp-error">{error}</div>}

        <button className="cp-button" onClick={handleChangePassword}>
          {t("Update Password")}
        </button>

        <div style={{ marginTop: "20px" }}>
          <button onClick={handleForgotPassword} style={forgotBtnStyle}>
            {t("Forgot current password?")}
          </button>
        </div>

        <Link to="/settings" className="cp-back-link">
          ← {t("Back to Settings")}
        </Link>
      </div>
    </div>
  );
};

// --- Inline Styles for Modal (to avoid CSS file conflicts) ---

const modalOverlayStyle: React.CSSProperties = {
  position: 'fixed',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  backgroundColor: 'rgba(0, 0, 0, 0.6)',
  backdropFilter: 'blur(5px)',
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  zIndex: 1000,
};

const modalBoxStyle: React.CSSProperties = {
  backgroundColor: '#fff',
  padding: '40px',
  borderRadius: '24px',
  textAlign: 'center',
  width: '90%',
  maxWidth: '350px',
  boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
};

const modalButtonStyle: React.CSSProperties = {
  backgroundColor: '#2148d5',
  color: 'white',
  border: 'none',
  padding: '12px 25px',
  borderRadius: '12px',
  fontWeight: '700',
  cursor: 'pointer',
  width: '100%',
};

const forgotBtnStyle: React.CSSProperties = {
  background: "none",
  border: "none",
  color: "#2148d5",
  cursor: "pointer",
  fontSize: "13px",
  fontWeight: "600"
};

export default ChangePassword;