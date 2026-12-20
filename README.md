# Slides

A web app for iPhone that makes fictional "ask a question, read the answers" photo slideshows for TikTok. Press **Generate**: Claude writes a new thread, and the phone draws 12–16 slides (1080×1920 PNG) plus a caption you can copy.

Everything runs on the phone. There is no server: the page is static files on GitHub Pages, the slides are drawn in the browser, and Claude is called directly from the phone with your own API key.

## Install on your iPhone

1. Open the app's address in **Safari** (`https://<your-username>.github.io/<repo-name>/`).
2. Tap **Share** → **Add to Home Screen** → **Add**. It now opens full screen like an app.
3. Open it from the Home Screen. Settings opens the first time:
   - **API key**: create one at https://platform.claude.com (API Keys) and paste it in. Setting a monthly spending limit there is a good idea.
   - **Model**: Opus 5.5 writes best. Sonnet 5.5 costs about half as much.
4. Tap **Done**, then **Generate**. A post takes about 20–60 seconds. Keep the app open while it works.

## The buttons

| Button | What it does |
|---|---|
| **Generate** | New question, new answers, new slides. |
| Lines-with-arrow (far left) | **Regenerate text only**: same question, new answers, follow-up and caption. |
| Circular arrows | **Re-render slides**: same text, new avatar colours. |
| Down arrow | **Save all slides**: opens the share sheet. Choose **Save N Images** to put them in Photos in order. |
| **Zip** | Downloads `01.png`, `02.png`, … as one zip (goes to Files → Downloads). |
| **Copy** | Copies the caption, ready to paste into TikTok. |
| Sliders (top left) | Settings: API key, model, clear topic history. |

## Privacy

- Your API key is stored only in this browser on this phone (local storage) and is sent only to Anthropic's API. It is never in this repository.
- Anyone who can unlock your phone and open the app could use the key, so use a key with a spending limit.
- Deleting the Home Screen app (or clearing Safari website data) removes the key, the last post and the topic history.

## How it works

| File | What it is |
|---|---|
| `index.html`, `style.css` | The app. Plain black background with Liquid Glass controls. |
| `glass.js` | Liquid Glass effects: refraction in Chrome and Edge, and a highlight that follows your finger. Safari can't do the refraction, so on iPhone you get blur, tint, edge highlights and the press animation. |
| `app.js` | Buttons, preview, saving and settings. |
| `lib/generate.js` | The prompt and the Claude API call. Edit the prompt here to change the writing style. The last 50 questions are sent with each request so topics don't repeat. |
| `lib/render.js` | Draws the slides on a canvas. Long answers shrink until they fit, and text stays clear of the right 150 px and bottom 420 px where TikTok's buttons and caption sit. |
| `lib/zip.js` | Builds the zip in the browser. |
| `assets/` | `avatar_question.png` and `avatar_user.png` (transparent). Replace them to change the avatars. |
| `vendor/anthropic.mjs` | The official Anthropic TypeScript SDK, bundled for the browser (Apache-2.0, see `vendor/anthropic-LICENSE.txt`). |
| `fonts/` | Inter (SIL Open Font License, see `fonts/LICENSE.txt`). |

Open the app with `#demo` at the end of the address to see sample slides without an API key.

## Updating

Edit the files and push to the `main` branch. GitHub Pages updates in a minute or two. The app always loads the newest version when online, and still opens offline.
