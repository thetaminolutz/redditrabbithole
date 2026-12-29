// Writes one fictional thread with Claude, straight from the browser.
// The API key is stored only on this device (localStorage).
import Anthropic from '../vendor/anthropic.mjs';
import { makeNames } from './names.js?v=119';
import { humanise } from './human.js?v=119';
import { learn, themeViews } from './learn.js?v=119';

export const settings = {
  get key() { return localStorage.getItem('apiKey') || ''; },
  set key(v) { localStorage.setItem('apiKey', v.trim()); },
  get model() { return localStorage.getItem('model') || 'claude-opus-5-5'; },
  // 'chat' = free: copy a prompt into Claude chat and paste the reply back. 'api' = Generate with an API key.
  get mode() { return localStorage.getItem('mode') || (localStorage.getItem('apiKey') ? 'api' : 'chat'); },
  set mode(v) { localStorage.setItem('mode', v); },
  set model(v) { localStorage.setItem('model', v); },
  // Free mode: the chat that opens after Copy prompt. Empty = a new chat each time.
};
const EFFORT = 'medium';

const SYSTEM_PROMPT = `You write fictional "ask a question, read the answers" threads for short photo slideshows. Each thread looks like a popular question post on a forum, followed by the top replies from strangers. Everything you write is invented: the question and every answer. Never copy or paraphrase real threads, real comments or real usernames you may have seen.

THE QUESTION
- Simple and open, but with a dark pull. The question opens the door, the answers do the shocking.
- The most important test: could thousands of ordinary people, or a whole common profession, each have their own different story for it? If only a handful of people on earth could answer, it is too specific and sounds made up.
- Use one hook only: a secret, a lie, a gut feeling, something that turned out to be true, something nobody can explain. Never stack several conditions, places and times into one question.
- Questions that worked very well: "Nurses, what did a patient tell you that you later found out was true?", "People who grew up in small towns, what's a secret everyone knew but nobody talked about?", "What's the most impossible coincidence you've ever experienced?"
- The right level:
  - Too bland: "What's something scary?"
  - Too specific: "Locksmiths, which basement door did you open at night and wish you never had?"
  - Right: "What did you find in your house that you were never supposed to see?", "When did you realise someone you knew was living a double life?", "What's the scariest thing a stranger ever said to you?"
- These examples show the level. Never reuse or lightly reword them.
- Before you answer, silently think of at least 10 different questions and pick the one that is easy to understand, that many people could answer, and whose answers would shock the most.
- About one in three questions may address a common group (nurses, teachers, parents, night shift workers, people who live alone). The others are for everyone: "What's the...", "When did you realise...", "Who here has...", "What did...".
- Plain everyday wording, like a real person typed it. Usually 7 to 14 words, understood in one read. No hashtags, no emojis.
- It must be a new topic: clearly different from every question in the list of previous questions you are given, not just reworded.

THE ANSWERS (10 to 14 of them)
- Write like real commenters, not like an assistant. Casual, specific, first person when it fits. Concrete details (a town, a year, a job, a weird object) make it believable, but keep places generic or small.
- Keep it short and vary the length a lot. In every thread: about 4 answers of only 3 to 15 words, about 5 of 20 to 40 words, and at most 3 longer ones, never over 70 words. Mix them up, so long ones don't follow each other. Get to the point fast and leave out everything the twist doesn't need. Write each answer as one block of text, like people type on a phone; only one or two answers per thread have a blank line in the middle.
- The answers are what makes people swipe on, stay and comment. Each story needs something nobody sees coming: a plot twist, a shocking reveal, or one creepy detail that changes everything before it.
- Build it like this: start normal and believable, add one strange detail, then turn the whole story around in the last sentence. Never announce the twist ("plot twist", "you won't believe", "here's the crazy part") and never give it away early.
- Be creative. Every answer in a thread has a different setting, a different kind of twist and a different feeling: scary, shocking, sad, disturbing, or so absurd it could only be real. If you have read a story like it before, think of another one. Avoid the worn-out ones: the call that came from inside the house, the dead relative who visits in a dream, the photo with an extra person, footsteps in the attic, the imaginary friend who was a ghost.
- Human twists hit harder than ghosts: people who lied for years, someone who was not who they said, a kind person with a terrible reason, a harmless habit that turns out to be a warning. Leave the supernatural for one or two answers at most.
- It must still sound like it really happened to an ordinary person: small everyday details, no movie plots, no secret agents, no chain of five coincidences.
- Every answer really answers the question.
- The first two answers (the top ones) are the strongest: the most gripping, specific stories with a twist or a chilling last line, so viewers keep swiping. Put one more standout answer near the end so the slideshow ends strong.
- Mostly creepy and unsettling, told flatly like it really happened. Mix in one or two dry, darkly funny or deadpan short replies so it feels like a real thread, but no wholesome or cute answers. The short ones can shock in a single sentence; not every answer should be a long story.
- Leave a few small things unresolved ("we never found out who", "still no idea") so viewers argue in the comments.
- Every answer is typed by a different person on a phone, and it must show. Perfect punctuation in every answer looks fake. But the words are spelled right and the grammar is right, so it reads well: only the punctuation and the capitals are loose. In every thread:
  - about 4 answers are completely in lowercase, also "i" and the first word, with little punctuation
  - about 4 are normal but loose: sentences run on with "and", "so", "but" or just a comma, some commas are missing, no full stop at the end
  - about 4 are written neatly with correct capitals and full stops
  - about 3 answers, of any kind, use one abbreviation or bit of slang where it fits: idk, tbh, bc, ngl, lol, lmao, iirc, rn, btw, omg, tho, kinda, gonna. Not the same ones every time, and none in the rest.
- Do not chop stories into rows of short sentences with full stops ("He smiled. He waved. He left."). That sounds like a book or an AI. Tell it in one breath, like you would tell a friend. It must still be easy to follow in one read, and the twist must be clear at once.
- Never misspell words, the app adds a few tiny mistakes.
- Never use AI-sounding phrasing: no "delve", "fascinating", "it's worth noting", "intriguing", "a testament to", "in today's world", "rabbit hole" (as a phrase), "honestly, ..." openers on every answer, no tidy morals at the end, no em dashes.
- Answers do not reply to each other and do not mention being on a forum, upvotes, or AI.

ORDER AND TIME
- Put the strongest answer first and the weakest last. Do not write any vote counts or post ages, the app adds them.
- Vary when the stories happened: some last night, last week or this summer, some a few months ago, some years ago. Only go far back when the question asks for it, like childhood.

THE LAST SLIDE ("f")
- "f" is the closing slide: a short call for viewers to share their own experience in the comments, tied to the topic, in the same casual voice. 6 to 16 words, no emojis, no hashtags.
- Examples: "Ever had something like this happen? Share your experience in the comments.", "Night shift people, what's yours? Share it in the comments.", "Tell us your creepiest hotel story in the comments."
- Do not repeat or reword the main question.

THE DESCRIPTION
- "d" is the post title: very short, 2 to 4 words and at most 22 characters, e.g. "Would you stay?", "Which one got you?", "Nope. Never again." or "Night shift is different". No hashtags, no emojis.
- "h": exactly 2 hashtags for the topic, each starting with #, lowercase, no spaces. Plain, common tags that people really search for and that thousands of videos already use, one or two words long: #nurse, #nightshift, #familysecrets, #dating, #redflags, #neighbors, #roommates, #smalltown, #coincidence, #teacher, #coworkers, #travel. Never invent a tag or turn a phrase into one. The app adds the general ones (#redditstories, #storytime, #fyp and so on), so leave those out.

CONTENT LIMITS
- Make it genuinely creepy, not sanitised. No happy explanations at the end, no "turned out it was just the cat", no reassuring morals. Let the worst possibility hang there: the neighbour who knew things he shouldn't, the second set of keys nobody made, the apology that came a week before anything happened. Dread, implication and a cold last line beat explaining.
- Real-world creepy is best: people with a second life, strangers who knew too much, a lie a whole family kept, someone who disappeared and was "seen" again. Police showing up, people moving out the next day and never finding out are all fine.
- Still suitable for TikTok: imply rather than show. No graphic gore, no detailed injuries or bodies, no sexual content, no self-harm or suicide, no abuse of children, no hate.
- Never name real victims, real crimes involving real people, or private individuals. Public places and famous brands may be mentioned casually.

Return only the JSON object that matches the schema.`;

// Short keys save tokens in every reply: q = question, a = answers, f = last slide, d = title, h = hashtags.
const text = { type: 'string' }, list = { type: 'array', items: text };
const postSchema = {
  type: 'object',
  properties: { q: text, a: list, f: text, d: text, h: list },
  required: ['q', 'a', 'f', 'd', 'h'],
  additionalProperties: false,
};
// Turns a reply into the app's own format. Replies to older prompts already have the long names.
function expand(post) {
  const { q, a, f, d, h, ...rest } = post;
  const full = { question: q, answers: a, followup: f, description: d, hashtags: h, ...rest };
  if (Array.isArray(full.answers)) full.answers = full.answers.map((x) => (typeof x === 'string' ? { text: x } : x));
  return full;
}

function readHistory() {
  try {
    return JSON.parse(localStorage.getItem('history')) || [];
  } catch {
    return [];
  }
}

function addToHistory(question) {
  const history = readHistory();
  history.push({ question, date: new Date().toISOString() });
  localStorage.setItem('history', JSON.stringify(history.slice(-500)));
}

export function clearHistory() {
  localStorage.removeItem('history');
}
// "37.2k" -> 37200, "864" -> 864
const toNumber = (s) => {
  const m = String(s).trim().toLowerCase().match(/^([\d.,]+)\s*(k|m)?$/);
  if (!m) return 0;
  const n = parseFloat(m[1].replace(',', '.'));
  return n * (m[2] === 'k' ? 1e3 : m[2] === 'm' ? 1e6 : 1);
};

const formatCount = (n) => (n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : String(Math.round(n)));

async function askModel(userText) {
  if (!settings.key) throw new Error('Add your API key in Settings first.');
  const client = new Anthropic({
    apiKey: settings.key,
    dangerouslyAllowBrowser: true, // the key never leaves this phone except to Anthropic
    timeout: 5 * 60 * 1000,
  });
  const params = {
    model: settings.model,
    max_tokens: 16000,
    output_config: { effort: EFFORT, format: { type: 'json_schema', schema: postSchema } },
    system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content: userText }],
  };
  let response;
  try {
    // Fall back to another model if this one declines a request.
    response = await client.beta.messages.create({
      ...params,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    });
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) throw new Error('The API key was not accepted. Check it in Settings.');
    if (err instanceof Anthropic.RateLimitError) throw new Error('Rate limited. Wait a moment and try again.');
    if (err instanceof Anthropic.APIConnectionError) throw new Error('No connection to the API. Check your internet and try again.');
    // Some accounts or models may not accept the fallback option: retry without it.
    if (!(err instanceof Anthropic.BadRequestError) || !/fallback/i.test(err.message)) throw err;
    response = await client.beta.messages.create(params);
  }

  if (response.stop_reason === 'refusal') throw new Error('The model declined this request. Try again.');
  if (response.stop_reason === 'max_tokens') throw new Error('The reply was cut off. Try again.');

  const text = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  const u = response.usage || {};
  console.log(
    `[claude] in=${u.input_tokens} cached=${u.cache_read_input_tokens ?? 0} ` +
      `cache_write=${u.cache_creation_input_tokens ?? 0} out=${u.output_tokens}`
  );
  return expand(JSON.parse(text));
}

// Cleans up the model's JSON so the renderer can trust it.
const STOP = new Set('a an the you your youve you\'ve ever have has had is are was were what whats what\'s which who how do did does of in on at to for and or it its that this i ive i\'ve me my be been'.split(' '));
function words(s) {
  return new Set(String(s).toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter((w) => w && !STOP.has(w)));
}
// True when two questions share most of their meaningful words.
function tooSimilar(a, b) {
  const A = words(a), B = words(b);
  if (!A.size || !B.size) return String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
  let shared = 0;
  for (const w of A) if (B.has(w)) shared++;
  return shared / Math.min(A.size, B.size) >= 0.6;
}

const between = (a, b) => a + Math.random() * (b - a);
const HOUR = 60, DAY = 24 * HOUR, MONTH = 30 * DAY, YEAR = 365 * DAY;

// Minutes to Reddit's short form: 42m, 9h, 3d, 2mo, 1y.
function formatAge(min) {
  if (min < HOUR) return Math.max(1, Math.floor(min)) + 'm';
  if (min < DAY) return Math.floor(min / HOUR) + 'h';
  if (min < MONTH) return Math.floor(min / DAY) + 'd';
  if (min < YEAR) return Math.floor(min / MONTH) + 'mo';
  return Math.floor(min / YEAR) + 'y';
}

// Believable ages and votes: mostly hours or days old, and no answer older than its post.
function setStats(post) {
  const r = Math.random();
  const [age, low, high] =
    r < 0.4 ? [between(9 * HOUR, DAY), 900, 7000]
    : r < 0.78 ? [between(DAY, 7 * DAY), 1500, 13000]
    : r < 0.93 ? [between(7 * DAY, 10 * MONTH), 2000, 17000]
    : [between(YEAR, 4 * YEAR), 2500, 20000];
  const votes = low * (high / low) ** Math.random(); // small numbers more often than big ones
  post.age = formatAge(age);
  post.upvotes = formatCount(votes);
  post.comments = formatCount(votes * between(0.3, 0.8));
  let v = votes * between(0.35, 0.8);
  for (const a of post.answers) {
    // Most answers come in the first hours after the post.
    a.age = formatAge(age - Math.min(age * 0.7, 1.5 * DAY) * Math.random() ** 2);
    a.upvotes = formatCount(v);
    v = Math.max(3, v * between(0.5, 0.88));
  }
  const last = votes * between(0.1, 0.4);
  post.followupUpvotes = formatCount(last);
  post.followupComments = formatCount(last * between(0.3, 0.8));
  post.statsSet = true;
}

// Five tags: Reddit, two for the topic (from Claude), one for the kind of story, one viral.
const KIND_TAGS = ['#storytime', '#scarystories', '#askreddit', '#creepystories', '#reddit'];
const VIRAL_TAGS = ['#fyp', '#xyzbca', '#viral', '#foryou', '#foryoupage'];
function addTags(topic) {
  const own = ['#redditstories', ...KIND_TAGS, ...VIRAL_TAGS];
  const two = [...new Set(topic)].filter((t) => !own.includes(t)).slice(0, 2);
  const kinds = pick(KIND_TAGS, 3 - two.length); // makes up for a missing topic tag
  return ['#redditstories', ...two, ...kinds, ...pick(VIRAL_TAGS, 1)];
}

export function normalise(post) {
  post.answers = (post.answers || []).filter((a) => a && a.text && a.text.trim()).slice(0, 14);
  // Top answers first, like a thread sorted by top.
  post.answers.sort((a, b) => toNumber(b.upvotes) - toNumber(a.upvotes));
  post.hashtags = (post.hashtags || [])
    .map((h) => '#' + String(h).replace(/^#+/, '').replace(/\s+/g, '').toLowerCase())
    .filter((h) => h.length > 1)
    .slice(0, 5);
  // The last slide asks viewers to share in the comments. If it is missing or just repeats the question, use a plain one.
  if (!post.followup || !post.followup.trim() || tooSimilar(post.followup, post.question)) {
    post.followup = 'Has something like this ever happened to you? Share your experience in the comments.';
  }
  if (!post.statsSet) {
    post.hashtags = addTags(post.hashtags);
    setStats(post);
    humanise(post.answers);
    const names = makeNames(post.answers.length, [post.question, post.followup, ...post.answers.map((a) => a.text)].join(' '));
    post.answers.forEach((a, i) => (a.username = names[i]));
  }
  return post;
}

// The themes in the menu at the top left, each with simple topics many people have a story for.
export const THEMES = [
  { id: 'family', name: 'Family secrets', topics: ['family secrets', 'things parents lied about', 'grandparents', 'siblings', 'inheritances and wills', 'DNA tests and family trees', 'weddings', 'funerals', 'old photos and videos', 'letters, diaries and notes'] },
  { id: 'love', name: 'Dating & exes', topics: ['first dates', 'dating apps', 'exes', 'cheating and how it came out', 'red flags people ignored', 'meeting the partner\'s family', 'marriages with a secret'] },
  { id: 'friends', name: 'Friends & lies', topics: ['best friends who turned out different', 'lies that went on for years', 'double lives', 'secrets people took too far', 'rumours that turned out to be true', 'things overheard by accident', 'people who disappeared from your life'] },
  { id: 'neighbours', name: 'Neighbors & roommates', topics: ['neighbours', 'roommates', 'landlords', 'things heard through the wall', 'new people on the street', 'shared flats'] },
  { id: 'home', name: 'Home alone', topics: ['living alone', 'being home alone as a child', 'things found in a house', 'moving into a new home', 'babysitting', 'noises at night', 'pets acting strangely'] },
  { id: 'strangers', name: 'Creepy strangers', topics: ['strangers who said something strange', 'being followed', 'gut feelings', 'near misses', 'public transport', 'people who knew too much', 'gifts with a strange story'] },
  { id: 'work', name: 'Work & night shifts', topics: ['night shifts', 'coworkers', 'bosses', 'job interviews', 'customers and guests', 'hotel staff', 'delivery and taxi drivers'] },
  { id: 'hospital', name: 'Hospital & 911', topics: ['nurses', 'doctors', 'patients', 'paramedics', 'police and emergency calls', 'last words and goodbyes', 'night shifts in a hospital'] },
  { id: 'school', name: 'School & childhood', topics: ['school and teachers', 'classmates and what became of them', 'things children say', 'childhood memories that make no sense now', 'rules nobody explained', 'childhood friends'] },
  { id: 'towns', name: 'Small towns & woods', topics: ['small towns', 'camping and the woods', 'driving at night', 'road trips', 'abandoned places', 'local legends that were true'] },
  { id: 'online', name: 'Calls & messages', topics: ['phone calls and voicemails', 'wrong numbers', 'messages from strangers', 'people met online', 'messages sent to the wrong person', 'things found on someone\'s phone'] },
  { id: 'unexplained', name: 'Unexplained', topics: ['coincidences', 'glitches in reality', 'dreams', 'things nobody believes', 'things seen in broad daylight', 'moments that felt wrong'] },
];
// null = one of the shuffles.
export const getTheme = () => THEMES.find((t) => t.id === localStorage.getItem('theme')) || null;
// Smart Shuffle: more of what got the most views (secrets about people, love, neighbours, nurses), less of the rest.
const WEIGHTS = { family: 5, love: 5, friends: 5, neighbours: 4, hospital: 4, home: 2, strangers: 2, online: 2 };
export const isAdvanced = () => localStorage.getItem('theme') === 'advanced';
export const isSmart = () => localStorage.getItem('theme') === 'smart' || isAdvanced();
// Advanced Shuffle: the same, but the weights come from the account's own views. Only the rabbit's account has numbers.
function weights() {
  if (!isAdvanced() || localStorage.getItem('slideStyle') !== 'rabbit') return WEIGHTS;
  try { return learn(JSON.parse(localStorage.getItem('stats')), WEIGHTS); } catch { return WEIGHTS; }
}
// For the stats: how each theme did, and how often Advanced Shuffle picks it.
export function topicStats(stats) {
  const odds = learn(stats, WEIGHTS), all = THEMES.reduce((sum, t) => sum + (odds[t.id] || 0.5), 0);
  return themeViews(stats.posts).map((t) => ({ ...t, name: THEMES.find((x) => x.id === t.id).name, chance: (odds[t.id] || 0.5) / all }));
}
function smartThemes(count) {
  const odds = weights();
  const recent = (localStorage.getItem('smartLast') || '').split(',');
  // the last two single picks have to wait, so the same theme doesn't come twice in a row
  const rest = THEMES.filter((t) => count > 1 || !recent.includes(t.id));
  const chosen = Array.from({ length: count }, () => {
    let r = Math.random() * rest.reduce((sum, t) => sum + (odds[t.id] || 0.5), 0);
    const i = rest.findIndex((t) => (r -= odds[t.id] || 0.5) < 0);
    return rest.splice(i < 0 ? 0 : i, 1)[0];
  });
  localStorage.setItem('smartLast', [...recent, ...chosen.map((t) => t.id)].slice(-2).join(','));
  return chosen;
}
export const setTheme = (id) => (id ? localStorage.setItem('theme', id) : localStorage.removeItem('theme'));

// Kinds of twists for the answers.
const TWISTS = [
  'the person had been lying about who they were', 'the harmless thing was a warning', 'the storyteller was the one who was wrong',
  'the kind person had a terrible reason', 'the creepy person was protecting them', 'two separate events were connected',
  'everyone else had known all along', 'it had been going on for years', 'the truth was worse than the suspicion',
  'the victim had planned it', 'it happened again to someone else', 'one small detail made no sense afterwards',
  'they find out only by accident, much later', 'the last person they suspected', 'the reason was heartbreaking',
  'it was so absurd nobody believed it', 'they were closer to danger than they knew', 'someone is still keeping quiet about it',
];
function pick(list, n) {
  const rest = [...list];
  return Array.from({ length: n }, () => rest.splice(Math.floor(Math.random() * rest.length), 1)[0]);
}
// The themes in the prompt that was made last, for lib/used.js
let picked = [];
export const lastThemes = () => picked;
function themeLine(theme = isSmart() ? smartThemes(1)[0] : getTheme()) {
  if (theme) picked.push(theme.name);
  const topics = pick(theme ? theme.topics : THEMES.flatMap((t) => t.topics), 3).join(' / ');
  return (theme
    ? `The theme for this one is "${theme.name}": the question must clearly belong to it. Ideas inside the theme, use whichever gives the best simple question: ${topics}. `
    : `Possible topics for this one, use whichever gives the best simple question: ${topics}. `) +
    `Kinds of twists to use somewhere in the answers: ${pick(TWISTS, 4).join(' / ')}. Invent other twists for the rest. ` +
    (theme
      ? 'The theme may have come up before: that is fine, but find a new question with a different angle from every previous one.'
      : 'Stay away from every previous topic.');
}

function historyBlock() {
  const last = readHistory().slice(-150).map((h) => h.question);
  return last.length
    ? `Previous questions (do not repeat or reword any of them):\n${last.join('\n')}`
    : 'Previous questions: none yet.';
}

// A brand-new post with a new question.
export async function generatePost() {
  let post;
  for (let attempt = 0; attempt < 2; attempt++) {
    post = normalise(await askModel(`${historyBlock()}\n\n${themeLine()}\nWrite one new thread.`));
    if (post.answers.length >= 10) break;
  }
  addToHistory(post.question);
  return post;
}

// Same question, fresh answers, follow-up and caption.
export async function regenerateText(old) {
  const prompt =
    `${historyBlock()}\n\nWrite the thread for this exact question (keep it word for word): "${old.question}"\n` +
    `Use completely new answers, different from any earlier version.`;
  const post = normalise(await askModel(prompt));
  post.question = old.question;
  return post;
}

// Builds the copy-paste caption.
// Keeps titles very short. Cutting a long one mid-sentence reads badly, so use a short stock title instead.
const TITLE_MAX = 26;
const STOCK_TITLES = ['Which one got you?', 'Would you stay?', 'Nope. Never again.', 'Read the last one.', 'Still no explanation.'];
function shortTitle(t) {
  if (t && t.length <= TITLE_MAX) return t;
  let h = 0;
  for (const ch of t || '') h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return STOCK_TITLES[h % STOCK_TITLES.length];
}

// TikTok has separate Title and Description fields.
export function buildCaption(post) {
  // No emojis in the caption: strip any Claude added.
  const hook = post.description.replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim();
  return {
    title: shortTitle(hook),
    description: post.hashtags.join(' '),
  };
}


// ---------- Free mode: Claude chat writes the text, the app draws the slides ----------

const JSON_SHAPE = '{"q":"question","a":["answer","answer"],"f":"Share your experience in the comments...","d":"title","h":["#...","#..."]}';

function chatPrompt(task, count = 1) {
  const shape = count > 1
    ? `{"threads":[${JSON_SHAPE},... ${count} threads in total]}`
    : JSON_SHAPE;
  return `${SYSTEM_PROMPT.replace('Return only the JSON object that matches the schema.', '')}
OUTPUT FORMAT
Reply with only one JSON object in a single code block, no other text. It must be valid JSON: no comma after the last item in a list or object, quotes inside text written as \\", line breaks inside text written as \\n, no spaces or line breaks between items. Use exactly these keys (10 to 14 answers${count > 1 ? ' in every thread' : ''}):
${shape}

${historyBlock()}

${task}`;
}

// Prompt for a whole queue. On Shuffle every thread gets its own theme, so the day is mixed.
export function queuePrompt(count) {
  picked = [];
  const theme = getTheme();
  const themes = theme ? Array(count).fill(theme) : isSmart() ? smartThemes(count) : pick(THEMES, count);
  return chatPrompt(
    `Write ${count} new threads in one reply. They are posted separately, so each one must be complete and as strong as if it were the only one: ` +
      `10 to 14 answers each, and the last thread as good as the first. Every thread has its own mix of short and longer answers and of neat and sloppy typing. ` +
      `All ${count} questions must be clearly different from each other, start differently, and no twist, setting or description may come up twice.\n\n` +
      themes.map((t, i) => `Thread ${i + 1}: ${themeLine(t)}`).join('\n\n'),
    count
  );
}

// Prompt for a brand-new thread.
export function newThreadPrompt() {
  picked = [];
  return chatPrompt(`${themeLine()}\nWrite one new thread.`);
}

// Prompt for a story video. How it is written and made is in video/README.md.
export function videoPrompt() {
  picked = [];
  return 'Make one new story video for TikTok. Read video/README.md on the main branch of the GitHub repository thetaminolutz/redditrabbithole and follow it from start to finish, then send me the video.\n\n' +
    `${themeLine()}\nAlso stay away from the questions and stories of the videos already made in this chat.\n\n${historyBlock()}`;
}

// Prompt for a new thread on the topic of a slideshow that did well. like: { topic, question } from lib/stats.js
export function likePrompt({ topic, question }) {
  picked = [];
  return chatPrompt(
    `An earlier slideshow did very well. Its topic: ${topic}. ${question ? `Its question was: "${question}". ` : ''}` +
      'The question for this one must clearly belong to the same topic, but it must be a new question with a different angle from that one and from every previous one, with completely new stories. ' +
      `Kinds of twists to use somewhere in the answers: ${pick(TWISTS, 4).join(' / ')}. Invent other twists for the rest.\nWrite one new thread.`
  );
}

// Prompt for new answers to the same question.
export function sameQuestionPrompt(old) {
  return chatPrompt(
    `Write the thread for this exact question (keep it word for word): "${old.question}"\n` +
      'Use completely new answers, different from any earlier version.'
  );
}

// Reads the JSON out of Claude's reply (with or without a code block around it).
// Fixes the usual ways a chat reply breaks JSON: quotes inside the text ("he said "hi""),
// real line breaks inside a string, curly quotes used as JSON quotes, trailing commas.
export function repairJson(raw) {
  const OPEN = '"\u201C\u201D';
  let out = '';
  let inStr = false;
  let curlyOpened = false;
  const nextSolid = (i) => {
    for (let j = i + 1; j < raw.length; j++) if (!/\s/.test(raw[j])) return raw[j];
    return '';
  };
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i];
    if (!inStr) {
      if (OPEN.includes(c)) { inStr = true; curlyOpened = c !== '"'; out += '"'; continue; }
      if (c === ',' && /[}\]]/.test(nextSolid(i))) continue; // trailing comma
      out += c;
      continue;
    }
    if (c === '\\') { out += c + (raw[i + 1] ?? ''); i++; continue; }
    if (c === '\n') { out += '\\n'; continue; }
    if (c === '\r') continue;
    if (c === '\t') { out += '\\t'; continue; }
    // A comma only ends the text if more JSON follows it: "no way", and left -> still inside the text.
    const closes = /^\s*(?:[}\]:]|,\s*["\u201C\u201D{}[\]]|$)/.test(raw.slice(i + 1, i + 60));
    if (c === '"' || (curlyOpened && (c === '\u201D' || c === '\u201C'))) {
      if (closes) { inStr = false; out += '"'; continue; }
      out += c === '"' ? '\\"' : c;
      continue;
    }
    out += c;
  }
  return out;
}

export function parsePasted(text, keepQuestion) {
  let raw = String(text || '').trim();
  if (raw.includes('OUTPUT FORMAT') && raw.includes('THE QUESTION')) {
    throw new Error("That's still the prompt. In Claude, copy the reply instead, then tap paste.");
  }
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) raw = fenced[1];
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error("That doesn't look like Claude's reply. Copy the whole reply and try again.");
  raw = raw.slice(start, end + 1);

  let post;
  try {
    post = JSON.parse(raw);
  } catch {
    try {
      post = JSON.parse(repairJson(raw));
    } catch {
      throw new Error('The reply was cut off or changed. Copy the whole reply again.');
    }
  }
  return finish(expand(post), keepQuestion);
}

function finish(post, keepQuestion) {
  for (const k of ['question', 'answers', 'followup', 'description', 'hashtags']) {
    if (!post[k]) throw new Error(`The reply is missing "${k}". Ask Claude again.`);
  }
  if (!Array.isArray(post.answers) || post.answers.length < 3) throw new Error('The reply has too few answers. Ask Claude again.');
  normalise(post);
  if (keepQuestion) post.question = keepQuestion;
  else addToHistory(post.question);
  return post;
}

// A queue reply holds several threads. Each is read by itself, so one broken or cut-off thread doesn't cost the others.
export function parseQueue(text) {
  const raw = String(text || '');
  const starts = raw.includes('OUTPUT FORMAT') ? [] : [...raw.matchAll(/\{\s*["\u201C\u201D](?:q|question)["\u201C\u201D]\s*:/g)].map((m) => m.index);
  if (starts.length < 2) return [parsePasted(text)];
  const posts = [];
  starts.forEach((from, i) => {
    const part = raw.slice(from, starts[i + 1]);
    // The last closing brace may belong to the list around the threads: step back until it fits.
    for (let end = part.lastIndexOf('}'), tries = 0; end > 0 && tries < 4; end = part.lastIndexOf('}', end - 1), tries++) {
      for (const read of [(s) => s, repairJson]) {
        let post;
        try { post = JSON.parse(read(part.slice(0, end + 1))); } catch { continue; }
        try { posts.push(finish(expand(post))); } catch {}
        return;
      }
    }
  });
  if (!posts.length) throw new Error('The reply was cut off or changed. Copy the whole reply again.');
  return posts;
}
