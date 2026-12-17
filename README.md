# Bark Decoder

Bark Decoder is a mobile-first web app that listens to a dog and guesses what the bark is likely saying. The microphone, the acoustic measurements, and the guess all stay in the browser. There is no account and no server.

Live site: [https://joshzandman.github.io/bark-decoder/](https://joshzandman.github.io/bark-decoder/)

The guess is a playful read of pitch, loudness, tempo, and tone, adjusted for the dog's size. It is not veterinary advice.

## What it can guess

- Alert / Territorial. "Somebody is on my property and I already filed the complaint."
- Playful / Excited. "I invented a game. The rule is that you chase me."
- Seeking Attention / Begging. "You have hands. I have noticed. The treat jar has also noticed."
- Anxious / Stressed. "I am fine. I am also monitoring the apocalypse."
- Lonely / Whining. "You left, so I started a ballad. It has too many verses."

The phone says that line out loud in an eager cartoon-dog voice, after the bark finishes. Hear it again from the result card, or tap Say it in the log. Each result also shows a confidence percentage and the pitch, energy, tempo, and tone that led there. "Spot on" or "Actually it was…" teaches that dog's profile. Demo barks do not.

## Scripts

```bash
npm install
npm run dev       # http://localhost:5173
npm test
npm run build
npm run preview
```

The dev server uses the site root as its base path. Production builds for GitHub Pages set `VITE_BASE=/bark-decoder/`.

## Try it without a dog

Open **Try a demo bark**. Doorbell, Play bow, Feed me, and Whine are synthesized in the browser and run through the same analyzer as a microphone clip.

## Add it to an iPhone

1. Open the site in Safari.
2. Tap Share, then Add to Home Screen.
3. The icon name is Bark Decoder. It opens full screen.

Microphone access has to be allowed for Safari (Settings → Safari → Microphone → Allow). The first Listen tap also unlocks Web Audio, which iOS requires.

## Dogs and history

Profiles, photos, calibration, and the bark log are stored on the device (`localStorage` for the records, IndexedDB for photos and clips). Clearing site data clears the dogs. The newest 40 scans per dog are kept.

Size (Small, Medium, Large) sets the pitch baseline. A 700 Hz bark is ordinary for a small dog and high for a large one. The first real or demo bark creates a medium dog named "My dog" if you have not added one yet.

## Deploy

Pushes to `main` run tests and publish `dist/` with GitHub Actions. The workflow is `.github/workflows/pages.yml`.

The repository is public so GitHub Pages can host it. Nothing in the client needs an API key.

## Swapping in a model later

Classification goes through `BarkClassifier` in `src/classify/types.ts`. v1 uses `HeuristicBarkClassifier`. `createClassifier("onnx")` returns `OnnxBarkClassifier`, which documents how a future in-browser ONNX Runtime Web or TensorFlow.js model should map public datasets (Barkopedia activity and emotion labels, DogEmotionSound) onto the same five moods without changing the screens.
