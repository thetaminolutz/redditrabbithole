# Slides

A web app for iPhone that makes fictional "ask a question, read the answers" photo slideshows for TikTok. Press **Generate**: Claude writes a new thread, and the phone draws 12–16 slides (1080×1920 PNG) plus a title and a description you can copy separately.

Everything runs on the phone. There is no server: the page is static files on GitHub Pages and the slides are drawn in the browser.

How it gets the text:

- **Claude chat (free):** tap the middle button (two squares): it copies the prompt and opens the REDDITRABBITHOLE Claude chat. Paste it there, copy Claude's whole reply, come back and tap the middle button again (now a clipboard). Safari asks to paste: tap **Paste**. If you dismiss that, a box opens to paste into instead.
- **Another phone or Claude account:** hold the middle button for a second and paste that account's chat link (open the chat on claude.ai in Safari and copy the address). Each phone remembers its own link; leave it empty to go back to the default.
- **API key (paid, one tap):** Claude is called directly from the phone with your own API key and **Generate** does everything.

## Install on your iPhone

1. Open the app's address in **Safari** (`https://<your-username>.github.io/<repo-name>/`).
2. Tap **Share** → **Add to Home Screen** → **Add**. It now opens full screen like an app.
3. Open it from the Home Screen and tap the middle button.

## The buttons

| Button | What it does |
|---|---|
| Middle button: two squares → clipboard | Copy prompt and open Claude, then paste Claude's reply: new question, new answers, new slides. |
| Rabbit ears (top right) | Orange = on: the logo's rabbit looks over the top of every slide and the question comes from r/redditrabbithole with the logo as its picture. Grey = off: no rabbit, and the question comes from r/reddifox. Off by default; each phone remembers its own choice. |
| Times at the top | The five daily posting times in German time (16:00, 19:00, 21:30, 00:30, 03:30). The next one is highlighted. |
| ✕ (far left) | Resets the screen: removes the slides, title and description, and any prompt waiting for a reply. Your topic history stays, so old questions are still avoided. |
| Down arrow | **Save all slides**: opens the share sheet. Choose **Save N Images** to put them in Photos in order. |
| **Copy** (Title / Description) | Copies the title (hook line) or the description (the hashtags) for TikTok's two fields. |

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
