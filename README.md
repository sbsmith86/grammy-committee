# The Grammy Committee

A friends' choice ballot for the 2027 Grammys (February 7, 2027). Each category is a mission: listen to the nominees, give each one a take, then make your pick. You see how the rest of the committee voted in a category once you have voted in it.

It is a web app you install from the browser. It works offline and catches up when you are back online.

## Run it

The committee lives in a Supabase project. To set one up:

1. Create a project at [supabase.com](https://supabase.com/dashboard).
2. Open its SQL Editor, paste in `supabase/migrations/20261226000000_committee.sql`, and run it.
3. Copy `.env.example` to `.env.local` and fill in the project URL and publishable key.

Then:

```sh
npm install
npm run dev      # local server with live reload
npm test         # the rules, and the database running in memory
npm run build    # type check, then static site in dist/
npm run preview  # serve dist/, with the service worker on
```

## Install it on a phone

- iPhone: open the site in Safari, then Share, Add to Home Screen.
- Android: open the site in Chrome, then menu, Add to Home screen.

If the installed app doesn't know you, copy your personal link from the Committee tab in the browser, then choose "I have a link" in the app.

## Where things are

- `src/data/ballot.json`: the 27 categories and 152 nominees, transcribed from the paper ballot.
- `src/data/artists.json`: where each artist is from, how they sound, and a first song to try.
- `src/progress.ts`: the rules for missions, goals, streaks and ranks.
- `src/membership.ts`: who you are on this device, and syncing with the committee.
- `supabase/migrations/`: the database, including who may see which votes.
- `src/screens/`: one file per screen.
