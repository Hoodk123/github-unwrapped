# GitHub Unwrapped

Your year on GitHub, wrapped in paper printed from your own contributions.

Enter a username and tear off one layer at a time: total, biggest day, months,
weekdays, longest streak, a language quiz, repositories, every single day, and a
character earned from how you worked. Every shape on the paper is one day of the
year. At the end, pick a card and a colour, then share or save it.

A lofi track plays along and gains parts as you unwrap. The speaker button turns
it off, and your choice is remembered.

## Run it

Needs Node 22.18 or later.

```sh
npm install
cp .env.example .env   # then add your token
npm run dev
```

The sample parcel works without a token. Real usernames need `GITHUB_TOKEN`: a
[classic personal access token](https://github.com/settings/tokens) with **no
scopes ticked**. It stays on the server and only reads public data.

```sh
npm test
npm run build
```

## Deploy to Netlify

Import the repository, then add `GITHUB_TOKEN` under the project's environment
variables, available to Functions. Deploy again after adding or changing it:
a deploy only sees the variables that existed when it was built.

## How it fits together

- `netlify/functions/unwrapped.mts` serves `/api/unwrapped/:year/:login`, cached for an hour
- `shared/` asks GitHub for the year and works out the facts
- `src/paper.ts` prints the paper
- `src/sheets.ts` holds the layers, and `src/tear.ts` rips them
- `src/live.ts` gives each layer its motion and touch, with `src/pile.ts` for the falling shapes
- `src/cards.ts` draws the images people keep
- `src/sound.ts` plays the music, generated in the browser with no audio files
