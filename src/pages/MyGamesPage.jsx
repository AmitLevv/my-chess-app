import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import './MyGamesPage.css';

export default function MyGamesPage() {
  const { user, isGuest } = useAuth();
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user || !supabase) {
      setLoading(false);
      return;
    }
    supabase
      .from('games')
      .select('id, result, difficulty, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50)
      .then(({ data, error: err }) => {
        setGames(data || []);
        setError(err?.message || '');
        setLoading(false);
      });
  }, [user]);

  if (isGuest) {
    return (
      <div className="my-games-page">
        <h1>My Games</h1>
        <p className="muted">Sign in to see your game history.</p>
      </div>
    );
  }

  return (
    <div className="my-games-page">
      <h1>My Games</h1>
      {loading && <p className="muted">Loading...</p>}
      {error && <p className="error-msg">{error}</p>}
      {!loading && !error && games.length === 0 && (
        <p className="muted">No saved games yet. Play and save a game from the home page.</p>
      )}
      {!loading && games.length > 0 && (
        <ul className="games-list">
          {games.map((g) => (
            <li key={g.id} className="game-item">
              <span className="game-result">{g.result}</span>
              <span className="game-meta">
                {g.difficulty && `Level: ${g.difficulty}`} • {new Date(g.created_at).toLocaleDateString()}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
