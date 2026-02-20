import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setLoading(false);
      return;
    }
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) fetchProfile(session.user.id);
      setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) fetchProfile(session.user.id);
      else setProfile(null);
    });
    return () => subscription.unsubscribe();
  }, []);

  async function fetchProfile(userId) {
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).single();
    setProfile(data ?? null);
  }

  async function signUp(email, password, username) {
    if (!supabase) return { error: { message: 'Supabase is not configured' } };
    const safeUsername = (username || email.split('@')[0] || 'user').trim().replace(/\s+/g, '_').slice(0, 50) || 'user';
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { username: safeUsername },
        emailRedirectTo: window.location.origin,
      },
    });
    if (error) return { error };
    if (data?.user && data.session) {
      try {
        await supabase.from('profiles').upsert({
          id: data.user.id,
          username: safeUsername,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'id' });
        await fetchProfile(data.user.id);
      } catch (e) {
        console.warn('Profile upsert:', e);
      }
    }
    return { data, error };
  }

  async function signIn(email, password) {
    if (!supabase) return { error: { message: 'Supabase is not configured' } };
    return supabase.auth.signInWithPassword({ email, password });
  }

  async function signOut() {
    if (supabase) await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
  }

  const value = {
    user,
    profile,
    loading,
    isGuest: !isSupabaseConfigured() || !user,
    signUp,
    signIn,
    signOut,
    isConfigured: isSupabaseConfigured(),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
