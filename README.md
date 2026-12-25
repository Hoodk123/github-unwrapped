# GitHub Unwrapped

Your year on GitHub, wrapped in paper printed from your own contributions.

Enter a username and tear off one layer at a time: total, biggest day, busiest
weekday, longest streak, languages and repositories. Every shape on the paper is
one day of the year, and at the end you can save the paper as an image.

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
- `src/paper.ts` prints the paper and the saved image
- `src/sheets.ts` holds the layers, and `src/tear.ts` rips them
