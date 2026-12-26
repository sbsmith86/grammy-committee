# The Grammy Committee

A friends' choice ballot for the 2027 GrAmmY's (February 7, 2027). Each category is a mission: listen to the nominees, give each one a take, then make your pick. You see how the rest of the committee voted in a category once you have voted in it.

There is one committee. Anyone with the site's address can join it with a name.

It is a web app you install from the browser. It works offline and catches up when you are back online.

## Run it

```sh
npm install
npm run dev      # local server with live reload
npm test         # the rules, and the database running in memory
npm run build    # type check, then static site in dist/
npm run preview  # serve dist/, with the service worker on
```

The committee lives in the `grammy-committee` project on Supabase, and `.env` points the app at it. That is the real one: anything you do in `npm run dev` counts. To use a project of your own, run the SQL file in `supabase/migrations/` in it and put its URL and publishable key in `.env.local`.

## Install it on a phone

- iPhone: open the site in Safari, then Share, Add to Home Screen.
- Android: open the site in Chrome, then menu, Add to Home screen.

If the installed app doesn't know you, tap your name on the first screen.

## Reminders

A person turns them on per device, from the bell on Today. On an iPhone that works only in the installed app. They need the built app (`npm run build && npm run preview`), not `npm run dev`.

`netlify/functions/remind.ts` runs on Netlify every 15 minutes and sends what is due. It needs one environment variable there, `SUPABASE_SECRET_KEY`: a secret key from the Supabase project's Settings > API Keys. To run it by hand, open Functions > remind in Netlify and choose Run now.

## Where things are

- `src/data/ballot.json`: the 27 categories and 152 nominees, transcribed from the paper ballot.
- `src/data/artists.json`: where each artist is from, how they sound, and a first song to try.
- `src/progress.ts`: the rules for missions, goals, streaks and ranks.
- `src/membership.ts`: who you are on this device, and syncing with the committee.
- `src/reminder.ts`: which reminder goes out on a day, and what it says.
- `src/reminders.ts`: this device's reminder settings and push subscription.
- `public/push.js`: shows a reminder when it arrives.
- `supabase/migrations/`: the database, including who may see which votes.
- `src/screens/`: one file per screen.
