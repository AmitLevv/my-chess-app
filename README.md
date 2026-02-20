# ♟️ Amit's Chess

A browser chess app — play against the computer with three difficulty levels, minimax engine, and engine logging.

---

## Features

- **Users** — Sign up / sign in (Supabase Auth), profile with username
- **Play vs computer** — You play white, computer plays black
- **My Games** — Save games and view history per user
- **Friends** — Add friends by username, list friends
- **Three difficulty levels** — Easy, Medium, Hard (minimax + Alpha-Beta)
- **Promotion** — Choose piece when promoting a pawn
- **English UI** — Navigation, messages, move history

---

## Setup

```bash
npm install
npm run dev
```

Open at `http://localhost:5173`

**Enable users + save games and friends (optional):**

1. Create a project at [Supabase](https://supabase.com).
2. Run `supabase/schema.sql` in the project’s SQL Editor.
3. Create a `.env` file in the project root (see `.env.example`):
   - `VITE_SUPABASE_URL` — project URL
   - `VITE_SUPABASE_ANON_KEY` — anon key from Settings → API
4. Restart `npm run dev`.

Without Supabase the app runs in guest mode (play only, no save or friends).

Production build:

```bash
npm run build
npm run preview
```

---

## Tech Stack

| | |
|---|---|
| **React** | UI |
| **Vite** | Build & dev server |
| **chess.js** | Chess logic, rules, FEN |
| **react-chessboard** | Drag-and-drop board |
| **Supabase** | Auth + DB (profiles, games, friends) |
| **react-router-dom** | Routing |

Chess engine (minimax + Alpha-Beta) in `src/chessEngine.js`.

---

## Project Structure

```
src/
  App.jsx           # Router + Layout
  components/       # Layout, nav
  contexts/         # AuthContext (Supabase)
  pages/            # GamePage, AuthPage, MyGamesPage, FriendsPage
  lib/supabase.js   # Supabase client
  chessEngine.js    # Minimax engine
supabase/schema.sql # Tables: profiles, games, friends
```

---

## Push to GitHub

1. **Create a new repo on GitHub**  
   GitHub → New repository → name (e.g. `my-chess-app`) → Create (no README / .gitignore).

2. **In the project folder** (if git not initialized yet):

   ```bash
   cd my-chess-app
   git init
   git add .
   git commit -m "Initial commit: chess app with engine and levels"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/my-chess-app.git
   git push -u origin main
   ```

   Replace `YOUR_USERNAME` with your GitHub username.

3. **If git already exists** (just add remote and push):

   ```bash
   git remote add origin https://github.com/YOUR_USERNAME/my-chess-app.git
   git branch -M main
   git push -u origin main
   ```

---

## License

MIT.
