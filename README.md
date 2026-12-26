# The Grammy Committee

A friends' choice ballot for the 2027 Grammys (February 7, 2027). Each category is a mission: listen to the nominees, give each one a take, then make your pick.

It is a web app you install from the browser. Picks are saved on the device that made them.

## Run it

```sh
npm install
npm run dev      # local server with live reload
npm test         # rules: next mission, weekly goal, streak
npm run build    # type check, then static site in dist/
npm run preview  # serve dist/, with the service worker on
```

## Install it on a phone

- iPhone: open the site in Safari, then Share, Add to Home Screen.
- Android: open the site in Chrome, then menu, Add to Home screen.

On iPhone, the installed app and Safari keep separate data, so install first and pick after.

## Where things are

- `src/data/ballot.json`: the 27 categories and 152 nominees, transcribed from the paper ballot.
- `src/data/artists.json`: where each artist is from, how they sound, and a first song to try.
- `src/progress.ts`: the rules.
- `src/screens/`: one file per screen.
