# Slides

A web app for iPhone that makes fictional "ask a question, read the answers" photo slideshows for TikTok. Press **Generate**: Claude writes a new thread, and the phone draws 12–16 slides (1080×1920 PNG) plus a title and a description you can copy separately.

Everything runs on the phone. There is no server: the page is static files on GitHub Pages and the slides are drawn in the browser.

There are two ways to get the text (choose under Settings → **Writer**):

- **Claude chat (free, the default):** tap **Copy prompt**: it copies the prompt and opens Claude (a new chat, or the chat whose claude.ai/chat/… link you put under **Chat link** in Settings), paste it there, copy Claude's whole reply, then tap **Paste reply**. Safari asks to paste: tap **Paste**. If you dismiss that, a box opens to paste into instead.
- **API key (paid, one tap):** Claude is called directly from the phone with your own API key and **Generate** does everything.

## Install on your iPhone

1. Open the app's address in **Safari** (`https://<your-username>.github.io/<repo-name>/`).
2. Tap **Share** → **Add to Home Screen** → **Add**. It now opens full screen like an app.
3. Open it from the Home Screen and tap **Copy prompt** (free mode).
4. Optional, for one-tap Generate: in Settings choose **Writer → API key**, then paste a key from https://platform.claude.com (API Keys; add credit under Billing and set a spending limit). Opus 5.5 writes best; Sonnet 5.5 costs about half as much. A post takes about 20–60 seconds, so keep the app open while it works.

## The buttons

| Button | What it does |
|---|---|
| **Copy prompt** → **Paste reply** (free mode) or **Generate** (API mode) | New question, new answers, new slides. |
| Lines-with-arrow (far left) | **Regenerate text only**: same question, new answers, follow-up and caption. In free mode it copies a prompt for that. |
| Circular arrows | **Re-render slides**: same text, new avatar colours. |
| Down arrow | **Save all slides**: opens the share sheet. Choose **Save N Images** to put them in Photos in order. |
| **Zip** | Downloads `01.png`, `02.png`, … as one zip (goes to Files → Downloads). |
| **Copy** (Title / Description) | Copies the title (hook line + 👀) or the description (dots, AI line, hashtags) for TikTok's two fields. |
| Sliders (top left) | Settings: writer (free chat or API key), API key, model, clear topic history. |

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
