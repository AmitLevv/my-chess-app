import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { log as logUsage } from '../utils/usageLog';
import './Layout.css';

export default function Layout({ children }) {
  const { user, profile, signOut, isGuest } = useAuth();
  const navigate = useNavigate();

  function handleSignOut() {
    signOut();
    navigate('/');
  }

  return (
    <div className="layout">
      <nav className="nav">
        <Link to="/" className="nav-brand" onClick={() => logUsage('nav_click', { page: '/' })}>
          ♟️ Amit's Chess
        </Link>
        <div className="nav-links">
          <Link to="/" onClick={() => logUsage('nav_click', { page: '/' })}>Play</Link>
          <Link to="/games" onClick={() => logUsage('nav_click', { page: '/games' })}>My Games</Link>
          <Link to="/friends" onClick={() => logUsage('nav_click', { page: '/friends' })}>Friends</Link>
          {isGuest ? (
            <Link to="/auth" className="nav-auth" onClick={() => logUsage('nav_click', { page: '/auth' })}>Sign in</Link>
          ) : (
            <>
              <span className="nav-user">{profile?.username || user?.email}</span>
              <button type="button" className="nav-logout" onClick={handleSignOut}>
                Sign out
              </button>
            </>
          )}
        </div>
      </nav>
      <main className="layout-main">{children}</main>
    </div>
  );
}
