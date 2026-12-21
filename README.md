# Code City

Turns a year of LeetCode submissions into a 3D city. Every active day is a building, every day
off is a park, and days with 15 or more submissions are giant glass towers.

## Run it

```
npm install
npm run dev
```

## How it fits together

- `src/` is the site: React, with the 3D scene in `src/components`
- `api/calendar.js` fetches a user's submissions from LeetCode, which browsers can't do directly.
  It runs as a Vercel function online and inside the dev server locally.
- `src/utils/climates.js` holds the colours, plants, animals and weather of each season

## Deploy

```
npx vercel --prod
```

3D nature models by [Kenney](https://kenney.nl) (CC0).
