import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import './FriendsPage.css';

export default function FriendsPage() {
  const { user, profile, isGuest } = useAuth();
  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addUsername, setAddUsername] = useState('');
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!user || !supabase) {
      setLoading(false);
      return;
    }
    loadFriends();
  }, [user]);

  async function loadFriends() {
    if (!supabase || !user) return;
    const { data: rows } = await supabase
      .from('friends')
      .select('friend_id, status')
      .eq('user_id', user.id)
      .eq('status', 'accepted');
    const { data: incoming } = await supabase
      .from('friends')
      .select('user_id, status')
      .eq('friend_id', user.id)
      .eq('status', 'accepted');

    const ids = [
      ...(rows || []).map((r) => r.friend_id),
      ...(incoming || []).map((r) => r.user_id),
    ].filter((id, i, arr) => arr.indexOf(id) === i);

    if (ids.length === 0) {
      setFriends([]);
      setLoading(false);
      return;
    }

    const { data: profiles } = await supabase.from('profiles').select('id, username').in('id', ids);
    setFriends(profiles || []);
    setLoading(false);
  }

  async function handleAddFriend(e) {
    e.preventDefault();
    if (!addUsername.trim() || !user || !supabase) return;
    setAdding(true);
    setMessage('');
    const username = addUsername.trim().toLowerCase();

    const { data: profileRow } = await supabase.from('profiles').select('id').ilike('username', username).single();
    if (!profileRow) {
      setMessage('User not found');
      setAdding(false);
      return;
    }
    if (profileRow.id === user.id) {
      setMessage("You can't add yourself");
      setAdding(false);
      return;
    }

    const { error } = await supabase.from('friends').insert({
      user_id: user.id,
      friend_id: profileRow.id,
      status: 'accepted',
    });
    if (error) {
      if (error.code === '23505') setMessage('Already friends');
      else setMessage(error.message);
    } else {
      setMessage('Friend added');
      setAddUsername('');
      loadFriends();
    }
    setAdding(false);
  }

  if (isGuest) {
    return (
      <div className="friends-page">
        <h1>Friends</h1>
        <p className="muted">Sign in to view and add friends.</p>
      </div>
    );
  }

  return (
    <div className="friends-page">
      <h1>Friends</h1>

      <form className="add-friend-form" onSubmit={handleAddFriend}>
        <input
          type="text"
          value={addUsername}
          onChange={(e) => setAddUsername(e.target.value)}
          placeholder="Username to add"
          dir="ltr"
          disabled={adding}
        />
        <button type="submit" className="btn btn-primary" disabled={adding}>
          {adding ? '...' : 'Add friend'}
        </button>
      </form>
      {message && <p className="friend-message">{message}</p>}

      {loading && <p className="muted">Loading...</p>}
      {!loading && friends.length === 0 && (
        <p className="muted">No friends yet. Add by username.</p>
      )}
      {!loading && friends.length > 0 && (
        <ul className="friends-list">
          {friends.map((f) => (
            <li key={f.id} className="friend-item">
              <span className="friend-username">{f.username}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
