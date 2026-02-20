import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import './AuthPage.css';

export default function AuthPage() {
  const [searchParams] = useSearchParams();
  const tab = searchParams.get('tab') || 'login';
  const navigate = useNavigate();
  const { signIn, signUp, isConfigured } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const isLogin = tab === 'login';

  function isNetworkError(msg) {
    if (!msg) return false;
    const s = msg.toLowerCase();
    return s.includes('failed to fetch') || s.includes('network error') || s.includes('load failed');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      if (isLogin) {
        const { error: err } = await signIn(email, password);
        if (err) {
          setError(isNetworkError(err.message) ? networkErrorHelp : (err.message || 'Sign in failed'));
        } else navigate('/', { replace: true });
      } else {
        const { data, error: err } = await signUp(email, password, username);
        if (err) {
          const msg = err.message || 'Sign up failed';
          if (isNetworkError(msg)) setError(networkErrorHelp);
          else if (msg.includes('already registered') || err.message?.includes('User already registered')) {
            setError('This email is already registered. Try signing in.');
          } else setError(msg);
        } else if (data?.user && !data.session) {
          setSuccess('Check your email to confirm your account, then sign in.');
        } else {
          navigate('/', { replace: true });
        }
      }
    } catch (e) {
      const msg = e?.message || String(e);
      setError(isNetworkError(msg) ? networkErrorHelp : (msg || 'Something went wrong'));
    } finally {
      setLoading(false);
    }
  }

  const networkErrorHelp =
    'Network error. Check: (1) Supabase URL and key in .env are correct, (2) Project is not paused at supabase.com dashboard, (3) Your internet connection.';

  if (!isConfigured) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <h1>♟️ Amit's Chess</h1>
          <p className="auth-muted">Sign-up is disabled: Supabase is not configured.</p>
          <p className="auth-muted">Add a <code>.env</code> file with <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> (see README), then restart the app.</p>
          <p className="auth-muted">You can play as a guest until then.</p>
          <button type="button" className="btn btn-primary" onClick={() => navigate('/')}>
            Continue to game
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>♟️ Amit's Chess</h1>
        <div className="auth-tabs">
          <button
            type="button"
            className={isLogin ? 'active' : ''}
            onClick={() => navigate('/auth?tab=login')}
          >
            Sign in
          </button>
          <button
            type="button"
            className={!isLogin ? 'active' : ''}
            onClick={() => navigate('/auth?tab=register')}
          >
            Sign up
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <label>
              <span>Username</span>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="username"
                dir="ltr"
                autoComplete="username"
              />
            </label>
          )}
          <label>
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email@example.com"
              dir="ltr"
              required
              autoComplete="email"
            />
          </label>
          <label>
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              dir="ltr"
              required
              minLength={6}
              autoComplete={isLogin ? 'current-password' : 'new-password'}
            />
          </label>
          {error && <p className="auth-error">{error}</p>}
          {success && <p className="auth-success">{success}</p>}
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? '...' : isLogin ? 'Sign in' : 'Sign up'}
          </button>
        </form>
      </div>
    </div>
  );
}
