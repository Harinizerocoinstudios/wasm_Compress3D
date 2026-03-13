import React, { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import "../Styles/Navbar.css";

interface NavbarProps {
  onSettings: () => void;
  onUpload: () => void;
  onLogout: () => void;
  onHome: () => void;
  searchQuery: string;               // Added
  setSearchQuery: (val: string) => void; // Added
}

const Navbar: React.FC<NavbarProps> = ({ 
  onSettings, 
  onUpload, 
  onLogout, 
  onHome,
  searchQuery,      // Destructured
  setSearchQuery    // Destructured
}) => {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLanguageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    i18n.changeLanguage(e.target.value);
  };

  const languages = [
    { code: "en", label: "English" }, { code: "ta", label: "தமிழ்" },
    { code: "ko", label: "한국어" }, { code: "ja", label: "日本語" },
    { code: "zh", label: "中文" }, { code: "hi", label: "हिन्दी" },
    { code: "de", label: "Deutsch" }, { code: "es", label: "Español" },
    { code: "it", label: "Italiano" }, { code: "th", label: "ไทย" }
  ];

  return (
    <nav className="navbar">
      <h2 className="logo" onClick={onHome} style={{ cursor: "pointer" }}>
        KSHOWS
      </h2>

      {/* SEARCH BAR SECTION */}
      <div className="nav-search-wrapper" style={{ flex: 1, maxWidth: '400px', margin: '0 20px' }}>
        <input
          type="text"
          placeholder={t("Search by title or genre...")}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            width: '100%',
            padding: '8px 16px',
            borderRadius: '20px',
            border: '1px solid #ddd',
            outline: 'none',
            fontSize: '14px'
          }}
        />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
        <div className="language-select">
          <select value={i18n.language.split("-")[0]} onChange={handleLanguageChange}>
            {languages.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.label}
              </option>
            ))}
          </select>
        </div>

        <div className="profile-menu" ref={dropdownRef}>
          <img
            src="https://cdn-icons-png.flaticon.com/512/149/149071.png"
            alt="Profile"
            className="profile-icon"
            onClick={() => setOpen(!open)}
            style={{ cursor: 'pointer' }}
          />
          {open && (
            <div className="dropdown">
              <button onClick={() => { onSettings(); setOpen(false); }}>
                ⚙️ {t("Settings")}
              </button>
              <button onClick={() => { onUpload(); setOpen(false); }}>
                📁 {t("Upload Files")}
              </button>
              <div style={{ borderTop: '1px solid #eee', margin: '4px 0' }} />
              <button onClick={() => { onLogout(); setOpen(false); }} style={{ color: '#dc3545' }}>
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;