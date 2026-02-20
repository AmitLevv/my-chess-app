# Enable sign-up and sign-in

To turn on user accounts (sign-up, sign-in, save games, friends), set up Supabase and add your keys to `.env`.

## 1. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) and sign in.
2. Click **New project**.
3. Pick an organization, name the project (e.g. `chess-app`), set a database password, and choose a region. Click **Create new project**.

## 2. Get your API keys

1. In the project dashboard, go to **Settings** (gear icon) → **API**.
2. Copy:
   - **Project URL** (e.g. `https://abcdefgh.supabase.co`)
   - **Project API keys** → **anon** **public** (long string starting with `eyJ...`)

## 3. Create the database tables

1. In the dashboard, open **SQL Editor**.
2. Open the file `supabase/schema.sql` in this repo and copy its full contents.
3. Paste into the SQL Editor and click **Run**.

## 4. Add keys to `.env`

1. In the project root, open the `.env` file.
2. Replace the placeholders with your values:

```env
VITE_SUPABASE_URL=https://your-actual-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

3. Save the file.

## 5. Restart the app

Stop the dev server (Ctrl+C) and run again:

```bash
npm run dev
```

Then open **Sign in** / **Sign up** in the app — it should work.

---

**Optional:** To sign in right after sign-up without checking email, in Supabase go to **Authentication** → **Providers** → **Email** and turn off **Confirm email**.

---

## "Failed to fetch" or network error?

- **Check your `.env`** — `VITE_SUPABASE_URL` must be exactly the Project URL from Supabase (e.g. `https://xxxxx.supabase.co`), and `VITE_SUPABASE_ANON_KEY` the anon public key. No quotes, no extra spaces.
- **Restore the project** — Free-tier projects pause after inactivity. In [supabase.com](https://supabase.com) go to your project → **Settings** → **General** and click **Restore project** if it says Paused.
- **Restart the app** — After changing `.env`, stop the dev server (Ctrl+C) and run `npm run dev` again.
