import React, { useState, useEffect } from "react";
import type { User } from "../types/User";
import { countries } from "../data/Country";
import { useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import "../Styles/Settings.css";

interface SettingsProps {
  onSaveComplete: () => void;
}

const Settings: React.FC<SettingsProps> = ({ onSaveComplete }) => {
  const [user, setUser] = useState<User | null>(null);

  const [showModal, setShowModal] = useState(false);
  const { t, i18n } = useTranslation();

  useEffect(() => {
    document.documentElement.lang = i18n.language;
  }, [i18n.language]);

  useEffect(() => {
    const users = JSON.parse(localStorage.getItem("users") || "[]") as User[];
    const username = localStorage.getItem("loggedInUser");
    const currentUser = users.find((u) => u.username === username);
    if (currentUser) {
      setUser(currentUser);
    }
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    if (user) {
      setUser({ ...user, [e.target.name]: e.target.value });
    }
  };

  const handleSave = () => {
    if (!user) return;
    
    const users = JSON.parse(localStorage.getItem("users") || "[]") as User[];
    const updatedUsers = users.map((u) => u.username === user.username ? user : u);
    localStorage.setItem("users", JSON.stringify(updatedUsers));
    
    setShowModal(true);
    
    
    setTimeout(() => {
      setShowModal(false);
      onSaveComplete();
    }, 2000);
  };

  if (!user) return <div className="settings-wrapper"><p>{t("Loading...")}</p></div>;

  return (
    <div className="settings-wrapper">
      {showModal && (
        <div className="settings-modal-overlay">
          <div className="settings-success-card">
            <div className="success-icon-circle">✓</div>
            <h3>{t("Success!")}</h3>
            <p>{t("Profile updated successfully!")}</p>
          </div>
        </div>
      )}

      <div className="settings-container">
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <div style={avatarStyle}>
            {user.firstName?.charAt(0)}{user.lastName?.charAt(0)}
          </div>
          <h2>{t("Edit Profile")}</h2>
          <p style={{ color: '#666', fontSize: '14px' }}>{t("Update your personal account details")}</p>
        </div>

        <div className="form-grid">
          <div className="form-row">
            <label>{t("First Name")}</label>
            <input name="firstName" value={user.firstName} onChange={handleChange} />
          </div>
          <div className="form-row">
            <label>{t("Last Name")}</label>
            <input name="lastName" value={user.lastName} onChange={handleChange} />
          </div>
        </div>

        <div className="form-row">
          <label>{t("Email Address")}</label>
          <input name="email" type="email" value={user.email} onChange={handleChange} />
        </div>

        <div className="form-row">
          <label>{t("Country")}</label>
          <select name="country" value={user.country} onChange={handleChange}>
            <option value="">{t("Select a country")}</option>
            {countries.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="form-row">
          <label>{t("Username")}</label>
          <input value={user.username} disabled style={{ backgroundColor: '#eee', color: '#888', cursor: 'not-allowed' }} />
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid #eee', margin: '20px 0' }} />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
          <span style={{ fontSize: '14px', color: '#666', fontWeight: '500' }}>{t("Security & Password")}</span>
          <Link to="/change-password" style={{ color: '#2148d5', fontWeight: '700', textDecoration: 'none', fontSize: '14px' }}>
            {t("Change Password")} →
          </Link>
        </div>

        <button onClick={handleSave} className="save-btn">
          {t("Save Changes")}
        </button>
      </div>
    </div>
  );
};

const avatarStyle: React.CSSProperties = {
  width: '70px', height: '70px', backgroundColor: '#2148d5', color: 'white',
  borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
  margin: '0 auto 15px', fontSize: '24px', fontWeight: 'bold', textTransform: 'uppercase',
  boxShadow: '0 8px 20px rgba(33, 72, 213, 0.2)'
};

export default Settings;