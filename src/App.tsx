import React, { useEffect, useState } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useNavigate
} from "react-router-dom";
import type { Movie } from "./Movie";
import moviesData from "./data/movies.json";
import "./index.css"; 
import SignIn from "./components/SignIn";
import SignUp from "./components/SignUp";
import Navbar from "./components/Navbar";
import Settings from "./components/Settings";
import UploadPage from "./UploadPage";
import ChangePassword from "./components/ChangePassword";
import PreviewPage from "./PreviewPage";
import type { User } from "./types/User";
import { useTranslation } from "react-i18next";

// --- MAIN PAGE COMPONENT ---
const MainPage: React.FC<{
  movies: Movie[];
  searchQuery: string;
}> = ({ movies, searchQuery }) => {
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);

  // Helper to format cast list with commas
  const formatCast = (cast: string | string[]) => {
    if (!cast) return 'N/A';
    if (Array.isArray(cast)) return cast.join(", ");
    return cast;
  };

  // FILTER LOGIC: Filters by Title or Genre
  const filteredMovies = movies.filter((movie) =>
    movie.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    movie.genre.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="app">
      <div className="card-container" style={{ padding: '20px' }}>
        {filteredMovies.length > 0 ? (
          filteredMovies.map((movie) => (
            <div
              key={movie.id}
              className="card"
              onClick={() => setSelectedMovie(movie)}
            >
              <img src={movie.poster} alt={movie.title} />
              <h3 style={{ marginTop: '12px', fontSize: '18px', color: '#1a1a1a' }}>{movie.title}</h3>
              <p style={{ color: '#2148d5', fontWeight: '600', fontSize: '13px', margin: '4px 0' }}>
                {movie.genre}
              </p>
              <p style={{ margin: 0 }}>⭐ {movie.rating}</p>
            </div>
          ))
        ) : (
          <div style={{ textAlign: 'center', width: '100%', padding: '50px', color: '#666' }}>
            <h2>No results found for "{searchQuery}"</h2>
            <p>Try searching for a different title or genre.</p>
          </div>
        )}
      </div>

      {/* MOVIE DETAILS MODAL */}
      {selectedMovie && (
        <div style={modalOverlayStyle} onClick={() => setSelectedMovie(null)}>
          <div style={modalBoxStyle} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginBottom: '5px', fontSize: '24px' }}>{selectedMovie.title}</h2>
            <p style={{ color: '#666', marginBottom: '20px', fontSize: '14px' }}>
              {selectedMovie.genre} • ⭐ {selectedMovie.rating}
            </p>
            
            <img src={selectedMovie.poster} alt={selectedMovie.title} style={modalImageStyle} />

            <div style={detailsGridStyle}>
              <div style={detailRowStyle}>
                <span style={detailLabelStyle}>CAST</span>
                <span style={detailValueStyle}>{formatCast(selectedMovie.cast)}</span>
              </div>
              <div style={detailRowStyle}>
                <span style={detailLabelStyle}>DIRECTOR</span>
                <span style={detailValueStyle}>{selectedMovie.director || 'N/A'}</span>
              </div>
              <div style={detailRowStyle}>
                <span style={detailLabelStyle}>WRITER</span>
                <span style={detailValueStyle}>{selectedMovie.writer || 'N/A'}</span>
              </div>
              <div style={detailRowStyle}>
                <span style={detailLabelStyle}>MUSIC</span>
                <span style={detailValueStyle}>{selectedMovie.musicDirector || 'N/A'}</span>
              </div>
            </div>

            <button className="btn" style={closeBtnStyle} onClick={() => setSelectedMovie(null)}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// --- AUTHENTICATED LAYOUT ---
const AuthenticatedLayout: React.FC<{
  children: React.ReactNode;
  onLogout: () => void;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
}> = ({ children, onLogout, searchQuery, setSearchQuery }) => {
  const navigate = useNavigate();
  return (
    <>
      <Navbar
        onSettings={() => navigate("/settings")}
        onUpload={() => navigate("/upload")}
        onLogout={onLogout}
        onHome={() => { navigate("/"); setSearchQuery(""); }}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
      />
      <div style={{ paddingTop: '80px', minHeight: '100vh', boxSizing: 'border-box' }}>
        {children}
      </div>
    </>
  );
};

// --- ROOT APP COMPONENT ---
const App: React.FC = () => {
  const [movies] = useState<Movie[]>(moviesData);
  const [user, setUser] = useState<string | null>(localStorage.getItem("loggedInUser"));
  const [searchQuery, setSearchQuery] = useState(""); // Global Search State
  const { i18n } = useTranslation();

  useEffect(() => {
    document.documentElement.lang = i18n.language;
  }, [i18n.language]);

  const handleLogin = (user: User) => {
    setUser(user.username);
    localStorage.setItem("loggedInUser", user.username);
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem("loggedInUser");
    setSearchQuery("");
  };

  return (
    <Router>
      <AppRoutes 
        user={user} 
        movies={movies} 
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        handleLogin={handleLogin} 
        handleLogout={handleLogout} 
      />
    </Router>
  );
};

// Sub-component to access useNavigate
const AppRoutes: React.FC<{
  user: string | null;
  movies: Movie[];
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  handleLogin: (u: User) => void;
  handleLogout: () => void;
}> = ({ user, movies, searchQuery, setSearchQuery, handleLogin, handleLogout }) => {
  const navigate = useNavigate();

  return (
    <Routes>
      {!user ? (
        <>
          <Route path="/" element={<SignIn onLogin={handleLogin} onSwitchToSignUp={() => navigate("/signup")} />} />
          <Route path="/signup" element={<SignUp onSignUp={() => {}} onSwitchToSignIn={() => navigate("/")} />} />
          <Route path="*" element={<Navigate to="/" />} />
        </>
      ) : (
        <>
          <Route 
            path="/" 
            element={
              <AuthenticatedLayout onLogout={handleLogout} searchQuery={searchQuery} setSearchQuery={setSearchQuery}>
                <MainPage movies={movies} searchQuery={searchQuery} />
              </AuthenticatedLayout>
            } 
          />
          <Route 
            path="/settings" 
            element={
              <AuthenticatedLayout onLogout={handleLogout} searchQuery={searchQuery} setSearchQuery={setSearchQuery}>
                <Settings onSaveComplete={() => navigate("/")} />
              </AuthenticatedLayout>
            } 
          />
          <Route 
            path="/upload" 
            element={
              <AuthenticatedLayout onLogout={handleLogout} searchQuery={searchQuery} setSearchQuery={setSearchQuery}>
                <UploadPage />
              </AuthenticatedLayout>
            } 
          />
          <Route 
            path="/preview/:id" 
            element={
              <AuthenticatedLayout onLogout={handleLogout} searchQuery={searchQuery} setSearchQuery={setSearchQuery}>
                <PreviewPage />
              </AuthenticatedLayout>
            } 
          />
          <Route 
            path="/change-password" 
            element={
              <AuthenticatedLayout onLogout={handleLogout} searchQuery={searchQuery} setSearchQuery={setSearchQuery}>
                <ChangePassword />
              </AuthenticatedLayout>
            } 
          />
          <Route path="*" element={<Navigate to="/" />} />
        </>
      )}
    </Routes>
  );
};

// --- STYLES ---
const modalOverlayStyle: React.CSSProperties = {
  position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
  backgroundColor: 'rgba(0, 0, 0, 0.85)', display: 'flex',
  justifyContent: 'center', alignItems: 'center', zIndex: 9999,
  backdropFilter: 'blur(6px)',
};

const modalBoxStyle: React.CSSProperties = {
  backgroundColor: '#fff', padding: '30px', borderRadius: '20px',
  width: '90%', maxWidth: '500px', boxShadow: '0 20px 40px rgba(0,0,0,0.4)',
  maxHeight: '90vh', overflowY: 'auto', textAlign: 'center', position: 'relative'
};

const modalImageStyle: React.CSSProperties = {
  width: '100%', height: 'auto', maxHeight: '280px',
  borderRadius: '12px', objectFit: 'cover', marginBottom: '20px'
};

const detailsGridStyle: React.CSSProperties = {
  textAlign: 'left', background: '#f9fafb', padding: '20px',
  borderRadius: '12px', border: '1px solid #edf2f7'
};

const detailRowStyle: React.CSSProperties = {
  display: 'flex', marginBottom: '10px', borderBottom: '1px solid #eee',
  paddingBottom: '8px', flexWrap: 'wrap'
};

const detailLabelStyle: React.CSSProperties = {
  flex: '0 0 100px', fontWeight: '800', fontSize: '10px',
  color: '#2148d5', letterSpacing: '1px'
};

const detailValueStyle: React.CSSProperties = {
  flex: 1, fontSize: '14px', color: '#333', fontWeight: '500'
};

const closeBtnStyle: React.CSSProperties = {
  width: '100%', padding: '14px', marginTop: '20px',
  fontWeight: 'bold', letterSpacing: '1px'
};

export default App;