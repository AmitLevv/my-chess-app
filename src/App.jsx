import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import GamePage from './pages/GamePage';
import AuthPage from './pages/AuthPage';
import MyGamesPage from './pages/MyGamesPage';
import FriendsPage from './pages/FriendsPage';

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<GamePage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/games" element={<MyGamesPage />} />
        <Route path="/friends" element={<FriendsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}

export default App;
