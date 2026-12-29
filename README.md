# Redditrabbithole

A web app for iPhone that makes fictional "ask a question, read the answers" photo slideshows for TikTok. Press **Generate**: Claude writes a new thread, and the phone draws 12–16 slides (1080×1920 PNG) plus a title and a description you can copy separately.

Everything runs on the phone. There is no server: the page is static files on GitHub Pages and the slides are drawn in the browser.

How it gets the text:

- **Claude chat (free):** tap the middle button (two squares): it copies the prompt and opens the Claude chat: REDDITRABBITHOLE with the rabbit, the other account's chat with the fox, the paper airplane or no logo. Paste it there, copy Claude's whole reply, come back and tap the middle button again (now a clipboard). Safari asks to paste: tap **Paste**. If you dismiss that, a box opens to paste into instead.
- **API key (paid, one tap):** Claude is called directly from the phone with your own API key and **Generate** does everything.

## Install on your iPhone

1. Open the app's address in **Safari** (`https://<your-username>.github.io/<repo-name>/`).
2. Tap **Share** → **Add to Home Screen** → **Add**. It now opens full screen like an app.
3. Open it from the Home Screen and tap the middle button.

## The buttons

| Button | What it does |
|---|---|
| Orange button: two squares → clipboard | Copy prompt and open Claude, then paste Claude's reply: new question, new answers, new slides. In the middle of the screen until there are slides. |
| Last copy (top right) | Which settings the last copied prompt was made with: topic (and the themes a shuffle picked), queue, logo, book ad and when it was copied. While the prompt waits for its reply, the same card stands under the main button. |
| Queue symbol (in the list under it, start screen) | A switch. The prompt then asks for five slideshows at once. After pasting, the app shows one at a time; its posting time at the top is orange. The main button turns into → for the next one and ✓ after the last. A tap on a time jumps to that slideshow. |
| ✕ | While a prompt is waiting: cancel it. Otherwise: remove the slides and start blank. |
| Arrow down | Save all slides to Photos, and after them a big red X and green arrow on black that marks where the post ends (don't post it). A post saved alone, and the first one saved from a queue, also gets a green arrow before its slides. |
| Speech bubble (while a prompt is waiting) | Open the Claude chat again. |
| Times at the top | The five daily posting times in German time (00:30, 03:30, 16:00, 19:00, 21:30). With a queue they become a glass bar: tap or slide to a slideshow. The others are drawn ahead in the background. |
| Bar at the bottom | Two sections: + = create, chart = stats. Tap, or hold the glass drop and pull it over. It makes room while slides are on screen. |
| Stats | The numbers of @the.reddit.rabbithole: followers, views or likes with their curve (slide a finger along it), per day (calendar 1), per week (calendar 7) or since the start (∞), posts, comments, shares, and the best (cup) or newest (clock) slideshows, or the topics (tag) with their views on average and how often Advanced Shuffle picks them; a tap on a slideshow opens it with its views over time, likes, comments, shares, an arrow to TikTok and a stack with a plus that copies a prompt for one new slideshow on the same topic. Pull down for the newest numbers; with a key they come straight from TikTok (about 20 seconds). Otherwise they are renewed once an hour. The key symbol at the top right is only there until this phone has one: tap it, create the key on GitHub (repository access: only this one, permission: Actions read and write), copy it, tap the symbol again. At 2,500, 5,000, 10,000 … followers the rabbit pops up once. ▲ = more than at midnight. The time at the top is the last update. Empty with the airplane or no logo. |
| Title and hashtags | Shown on one line each; a tap copies the whole text. |
| Topic (first row of the list, start screen) | Topic menu; tap a row, or slide over the rows and let go: Shuffle, Smart Shuffle (more family, love, friends, neighbours and nurses), Advanced Shuffle (Beta) (learns from the views of your own posts which themes do best; needs the rabbit logo, otherwise like Smart Shuffle) or one fixed theme for the next prompts. Each phone remembers its own choice. |
| Phone with a play sign (last row, only with the rabbit) | A new story video: copies the prompt and opens the Claude Code chat for videos. Paste it there and send it; after 15 to 20 minutes the chat sends the finished video. The topic menu counts here too. |
| Book ad (in the list, only with the rabbit) | A switch. The ad for the book comes after the third reply. In a queue all five get it. After saving, the app reminds you to turn on "Your brand" on TikTok. |
| Logo (in the list, start screen) | Each tap goes one step on: rabbit (orange ears) → fox (orange fox) → paper airplane for Readventure (orange airplane) → none (grey plain card). Rabbit: he looks over the top of every slide except the first, the question comes from r/redditrabbithole and the REDDITRABBITHOLE chat opens. Fox: rounded cards with his picture, r/redditfox and @the.reddit.fox above and a page number. Airplane: every card is in a night sky that goes on from slide to slide; the airplane takes off from a book on the second slide and comes down into one on the last, with r/readventure and that account's chat. The name at the top and the opening animation change with it. None: the same cards as the fox with a plain avatar in place of his picture, and the same chat as the airplane. None by default; each phone remembers its own choice. |

## Privacy

- Your API key is stored only in this browser on this phone (local storage) and is sent only to Anthropic's API. It is never in this repository.
- Anyone who can unlock your phone and open the app could use the key, so use a key with a spending limit.
- Deleting the Home Screen app (or clearing Safari website data) removes the key, the last post and the topic history.

## How it works

| File | What it is |
|---|---|
| `index.html`, `style.css` | The app. Black background with Liquid Glass controls. |
| `glass.js` | Liquid Glass effects: refraction in Chrome and Edge, buttons that swell, stretch after your finger and spring back as on iOS 26, and a highlight that follows your finger. Safari can't do the refraction, so on iPhone you get blur, tint and edge highlights instead. |
| `splash.js` | The opening animation: the hole opens, the rabbit pops up, blinks and slips back in. With the fox two glowing eyes open in the dark, he steps out, blinks and disappears again. With the airplane logo a book opens and the airplane flies out. A tap skips it. |
| `app.js` | Buttons, preview, saving and settings. |
| `lib/generate.js` | The prompt and the Claude API call. Edit the prompt here to change the writing style. The last 50 questions are sent with each request so topics don't repeat. |
| `video/` | The video maker: a story read aloud by an AI voice while the page scrolls along and the rabbit listens. Runs in a Claude Code chat, not on the phone. See `video/README.md`. |
| `lib/ask.js` | The glass card that asks before slideshows of a queue are lost. |
| `lib/toast.js` | The small bubble at the top: copied, saved, something switched on (check) or off (cross). |
| `lib/learn.js` | Advanced Shuffle: works out from the posts' hashtags and views how likely each theme is. |
| `lib/roll.js`, `lib/toast.js`, `lib/curve.js`, `lib/post.js`, `lib/milestone.js` | Rolling digits, the bubble after copying or saving, the curves, one slideshow close up, the follower milestones. |
| `lib/human.js` | How the answers are typed: a third all in lowercase, a third with few full stops, the rest neat. Some abbreviations (idk, bc, tho), one or two tiny mistakes in every five answers, at most two blank lines. |
| `lib/names.js` | Rolls the usernames: random letters and odd words that never appear in the story. |
| `lib/menu.js` | The topic menu's Liquid Glass: drawn with WebGL in a worker, so it can reach 120 frames a second on an iPhone (page scripts stop at 60). |
| `lib/used.js` | The card with the settings of the last copied prompt. |
| `lib/render.js` | Draws the slides on a canvas and adds "follow for daily slideshows" to the last one (🐰 with the rabbit, 🦊 with the fox, ✈️ otherwise). Long answers shrink until they fit, and text stays clear of the right 150 px and bottom 420 px where TikTok's buttons and caption sit. |
| `lib/switch.js` | The switches of iOS 26, rebuilt from a screen recording |
| `lib/tabs.js` | The bar at the bottom with its drop of Liquid Glass. Motion and optics follow values measured on Apple's own tab bar (from [liquid_glass_widgets](https://pub.dev/packages/liquid_glass_widgets), MIT). |
| `lib/rainbow.js` | The accent colours: they start in the logo's orange and wander slowly through the full, bright rainbow of an RGB keyboard, one round in two minutes. Slides and saved images are not touched. |
| `lib/haptics.js` | The small taps under the finger on iPhones, with Apple's own invisible switch. The idea is from [ios-haptics](https://github.com/tijnjh/ios-haptics) (MIT). |
| `lib/squircle.js` | Apple's continuous corners for every rounded rectangle. Circles and pills stay as they are, as in iOS. |
| `lib/lava.js` | The lava lamp behind the app, in the accent colours. It rests only while the app is in the background. |
| `lib/fox.js` | The fox: standing, walking and as a round picture. |
| `lib/card.js` | The rounded cards used with the fox and without a logo, in Selawik (Microsoft's free twin of Segoe UI). |
| `lib/sky.js` | Readventure: the paper airplane, its book, the round picture and the night sky around the cards. |
| `lib/stats.js` | The stats section. TikTok returns only hashtags, so the app remembers which title it made with which hashtags. |
| `lib/zip.js` | Builds the zip in the browser. |
| `lib/live.js` | Live numbers: starts `stats.yml` with the GitHub key kept on this phone. The key is never in the repository. |
| `tracker.html`, `tracker/collect.mjs`, `.github/workflows/stats.yml` | The TikTok numbers: log in once on the page, then GitHub fetches them every half hour into the `stats` branch (`data.json`). Needs the secrets `TIKTOK_KEY` and `TIKTOK_SECRET`. |
| `assets/` | `avatar_question.png` and `avatar_user.png` (transparent). Replace them to change the avatars. |
| `assets/book-ad.png` | The finished ad slide for the book. It shows the price ($2.99): replace it (1080×1920) if that changes. |
| `vendor/anthropic.mjs` | The official Anthropic TypeScript SDK, bundled for the browser (Apache-2.0, see `vendor/anthropic-LICENSE.txt`). |
| `fonts/` | Inter (SIL Open Font License, see `fonts/LICENSE.txt`). |

Open the app with `#demo` at the end of the address to see sample slides without an API key.

## Updating

Edit the files and push to the `main` branch. GitHub Pages updates in a minute or two. The app always loads the newest version when online, and still opens offline.
