# Bottle Tide

A water sort puzzle game for Android and iOS, by Quiet Fox. Built with Expo (SDK 58) and Expo Router.

Pour the colored layers between bottles until every bottle holds a single color.

## Features

- Hand-made tutorial levels, then generated levels with a harder "Deep Dive" level every 7 levels
- Hidden layers, hints, undo and an extra bottle
- Shop with 14 color sets (each with its own liquid finish), 10 bottle shapes and 12 scenes
- Coin bank that fills over time and can be collected at any time
- Achievements, sound and vibration settings
- Launch screen, sound effects and icons made for this game

## Getting started

```bash
npm install
npx expo start
```

Ads, sounds and the native splash screen need a development build (they don't run in Expo Go):

```bash
npx eas-cli@latest build --profile development --platform android
```

## Scripts

| Command | What it does |
|---|---|
| `npm run start` | Start the dev server |
| `npm run web` | Run in the browser |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |

Builds use EAS profiles from `eas.json`: `preview` makes an APK, `production` makes an app bundle for Google Play.

## Project layout

```
src/app/          screens (game, shop, profile) and the root layout
src/components/   bottles, liquid finishes, scenes, coin bank, victory, launch screen
src/engine/       game rules, level generator, solver, shop catalog, coin bank
src/context/      app state
src/services/     ads and consent
src/storage/      saving
assets/           icons, sounds, fonts, brand
scripts/          icon and sound generators
docs/             privacy policy page
store/            Play Store graphics and Quiet Fox brand files
```

## Assets

Icons (`scripts/make-icons.py`), sounds (`scripts/make-sounds.py`) and the Quiet Fox brand files (`store/quiet-fox/make-brand.py`) are generated from code. Run a script again after changing it:

```bash
python scripts/make-sounds.py
```

The font is Baloo 2 (SIL Open Font License).

## Before release

- Replace the AdMob test IDs in `app.json` and `src/services/ads.ts`
- Publish the privacy policy (`docs/privacy-policy.html`) and set its URL in `src/constants/links.ts`
- Set up the GDPR consent message in AdMob
