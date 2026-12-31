# Sky Dive 3D

A browser based 3D skydiving and wingsuit game built with React, Three.js and Vite. Guide your flyer through changing skies, weather, roads and obstacles, collect coins, and try to land safely. The game supports up to 500 stages, local progress, optional Supabase accounts and leaderboards, and online group flights.

## Features

- Skydiving and wingsuit flights with keyboard, touch buttons and optional device tilt controls.
- Changing environments, seasons, weather, moving obstacles, coins, close calls and landing targets.
- Coins, shop upgrades, parachute and suit customization, and a selectable shield buddy.
- Stage progression up to 500. The obstacle budget starts higher and grows gradually through stage 500, with a denser obstacle spread toward each landing target. Growth is bounded, and course length and movement difficulty stay capped at the stage 50 balance; environments continue cycling as stages advance.
- Optional online group rooms, player names, spectating, friend features and an online leaderboard through Supabase.
- Installable PWA support for compatible browsers.
- An obstacle model preview at `/obstacle-preview.html`.

## Run locally

Requires Node.js 18 or newer.

```sh
npm install
npm run dev
```

Vite prints the local address. To open the game on a phone connected to the same Wi-Fi:

```sh
npm run dev -- --host 0.0.0.0
```

Create a production build with `npm run build`; preview it locally with `npm run preview`.

## Supabase setup (optional)

The single player game works without Supabase. Online rooms, accounts, friends and the online leaderboard need a Supabase project.

1. In the Supabase project, open **Project Settings → API** and copy the project URL and publishable (or legacy anon) key.
2. Add these Vite variables to `.env.local` for local development and to the deployment platform’s environment settings for production:

   ```dotenv
   VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
   ```

   These are browser client settings. Never put a Supabase `service_role` key in this app or in a `VITE_` variable.

3. In the Supabase **SQL Editor**, run the migrations in `supabase/migrations` in timestamp order. If the social features migration was already applied, run the later `20261231010000_allow_500_stages.sql` migration as well so the online leaderboard accepts stages 51–500.
4. For email/password accounts, configure the Supabase Auth email settings and allowed redirect URLs for the local and deployed app origins.
5. Rebuild and redeploy after setting production environment variables.

## Performance notes

The generated obstacle budget grows gradually through stage 500 and remains bounded instead of increasing without limit; course length also stays bounded. Rebuilding a flight releases the previous scene’s geometries, materials and non-shared textures; removed player and buddy models are cleaned up. Actual memory use still depends on the browser, device and graphics driver.

## Project layout

- `src/App.jsx` — game shell and interface markup
- `src/game.js` — Three.js game loop, world generation, controls, progression and flight UI
- `src/obstacleModels.js` — obstacle and flying object models
- `src/multiplayer.js` — online group flight transport
- `src/social.js`, `src/supabaseClient.js` — account, friend and leaderboard integration
- `src/styles.css` — responsive interface styles
- `supabase/migrations/` — database policies and stage limit update
- `public/` — PWA manifest, service worker and app icons

## Controls

Use the on-screen directional controls on touch devices, or the keyboard controls shown in the game’s help panel. Tilt steering can be enabled on supported phones after granting the browser motion permission. The on-screen buttons remain available when tilt is off.

