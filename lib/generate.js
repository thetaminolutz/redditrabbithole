// Writes one fictional thread with Claude, straight from the browser.
// The API key is stored only on this device (localStorage).
import Anthropic from '../vendor/anthropic.mjs';

export const settings = {
  get key() { return localStorage.getItem('apiKey') || ''; },
  set key(v) { localStorage.setItem('apiKey', v.trim()); },
  get model() { return localStorage.getItem('model') || 'claude-opus-5-5'; },
  // 'chat' = free: copy a prompt into Claude chat and paste the reply back. 'api' = Generate with an API key.
  get mode() { return localStorage.getItem('mode') || (localStorage.getItem('apiKey') ? 'api' : 'chat'); },
  set mode(v) { localStorage.setItem('mode', v); },
  set model(v) { localStorage.setItem('model', v); },
  // Free mode: the chat that opens after Copy prompt. Empty = a new chat each time.
  get chatUrl() { return localStorage.getItem('chatUrl') || ''; },
  set chatUrl(v) { localStorage.setItem('chatUrl', v); },
};
const EFFORT = 'medium';
const COMMUNITY = 'redditrabbithole';

const SYSTEM_PROMPT = `You write fictional "ask a question, read the answers" threads for short photo slideshows. Each thread looks like a popular question post on a forum, followed by the top replies from strangers. Everything you write is invented: the question, every username and every answer. Never copy or paraphrase real threads, real comments or real usernames you may have seen.

THE QUESTION
- One short, open question that makes people want to swipe: creepy, funny, weird, nostalgic, "what's something that...", "people who...", unsolved little mysteries, odd jobs, strange coincidences, things that feel illegal but aren't, childhood beliefs, unexplained experiences, workplace secrets, and so on.
- Plain everyday wording, like a real person typed it. Usually 6 to 16 words. No hashtags, no emojis.
- It must be a new topic: clearly different from every question in the list of previous questions you are given, not just reworded.

THE ANSWERS (10 to 14 of them)
- Write like real commenters, not like an assistant. Casual, specific, first person when it fits. Concrete details (a town, a year, a job, a weird object) make it believable, but keep places generic or small.
- Vary the length a lot: some one-liners, some two or three sentences, a few short paragraphs (separate paragraphs with a blank line). Keep every answer under about 90 words.
- Mix the tones: funny, creepy, dry, sincere, a little sad, deadpan, a joke reply that just riffs on the question. Not every answer should be a story.
- Occasional lowercase starts, a missing apostrophe, "lol", "idk", "tbh", a small typo now and then. Do not overdo it.
- Never use AI-sounding phrasing: no "delve", "fascinating", "it's worth noting", "intriguing", "a testament to", "in today's world", "rabbit hole" (as a phrase), "honestly, ..." openers on every answer, no tidy morals at the end, no em dashes.
- Answers do not reply to each other and do not mention being on a forum, upvotes, or AI.

USERNAMES
- Invented, varied, believable handles: word combos, words with numbers, lowercase strings, Adjective-Noun-1234 style, a few short odd ones. Never names of real people or real public accounts.

NUMBERS
- "upvotes" on the post: like "81.8k" or "12.4k". "comments" on the post: like "34.1k" or "3.2k".
- Answer upvotes fall plausibly from the first answer to the last, e.g. 37.2k, 20.8k, 14.1k ... 1.1k, sometimes a plain number like 864 near the end. Use "k" with one decimal for thousands.
- "age" values look like "5y", "2y", "9y". The post's age and the answers' ages are each between 2y and 9y; answers are usually the same age as the post or close to it.

THE FOLLOW-UP
- "followup" is one more question on the same theme for the closing slide, written in the same casual voice, inviting viewers to answer in the comments (without saying "comment below").
- The follow-up must be a NEW question that asks something different. Never repeat or reword the main question (bad: main "What's the strangest thing you've found in a house?", follow-up "What's the weirdest thing you've found in a house?"; good: follow-up "Would you have kept living there after finding it?").

THE DESCRIPTION
- "description" is a short hook line for the caption, under 12 words, usually a question, no hashtags, no emojis.
- "hashtags": exactly 5 relevant hashtags, each starting with #, lowercase, no spaces.

CONTENT LIMITS
- Keep it suitable for a general TikTok audience. Eerie, gross-out funny or sad is fine; graphic gore, detailed injuries or deaths, sexual content, self-harm, suicide, abuse and hate are not.
- Never name real victims, real crimes involving real people, or private individuals. Public places and famous brands may be mentioned casually.

Return only the JSON object that matches the schema.`;

const answerSchema = {
  type: 'object',
  properties: {
    username: { type: 'string' },
    age: { type: 'string' },
    upvotes: { type: 'string' },
    text: { type: 'string' },
  },
  required: ['username', 'age', 'upvotes', 'text'],
  additionalProperties: false,
};

const postSchema = {
  type: 'object',
  properties: {
    question: { type: 'string' },
    community: { type: 'string' },
    poster: { type: 'string' },
    age: { type: 'string' },
    upvotes: { type: 'string' },
    comments: { type: 'string' },
    answers: { type: 'array', items: answerSchema },
    followup: { type: 'string' },
    description: { type: 'string' },
    hashtags: { type: 'array', items: { type: 'string' } },
  },
  required: [
    'question', 'community', 'poster', 'age', 'upvotes', 'comments',
    'answers', 'followup', 'description', 'hashtags',
  ],
  additionalProperties: false,
};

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
  return JSON.parse(text);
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

export function normalise(post) {
  post.community = COMMUNITY;
  post.answers = (post.answers || []).filter((a) => a && a.text && a.text.trim()).slice(0, 14);
  // Top answers first, like a thread sorted by top.
  post.answers.sort((a, b) => toNumber(b.upvotes) - toNumber(a.upvotes));
  post.hashtags = (post.hashtags || [])
    .map((h) => '#' + String(h).replace(/^#+/, '').replace(/\s+/g, '').toLowerCase())
    .filter((h) => h.length > 1)
    .slice(0, 5);
  // A follow-up that just repeats the question would show the first slide twice: drop it.
  if (!post.followup || !post.followup.trim() || tooSimilar(post.followup, post.question)) post.followup = null;
  // Smaller, plausible numbers for the closing follow-up slide.
  post.followupUpvotes ??= formatCount(800 + Math.random() * 8000);
  post.followupComments ??= formatCount(200 + Math.random() * 3000);
  return post;
}

// A random angle for each new thread, so the topics keep moving around.
const THEMES = [
  'old jobs and coworkers', 'school and teachers', 'neighbours', 'road trips and driving at night',
  'hospitals and night shifts', 'hotels and motels', 'thrift stores and garage sales', 'grandparents',
  'childhood beliefs', 'pets doing something odd', 'small towns', 'camping and the woods',
  'restaurants and kitchens', 'retail customers', 'weddings', 'first apartments', 'roommates',
  'dreams that came true', 'coincidences', 'things that feel illegal but aren\'t', 'life hacks from old people',
  'weird family traditions', 'lost and found objects', 'strangers who helped', 'technology glitches',
  'phone calls and voicemails', 'airports and flights', 'hidden rooms and basements', 'online friends met in real life',
  'unpopular opinions', 'money and lucky finds', 'food that tastes like childhood', 'sleepovers', 'summer camp',
  'museums and libraries', 'gas stations at 3am', 'secrets of a specific job', 'things adults lied about',
  'sounds you can\'t explain', 'cheap purchases that changed your life', 'skills nobody believes you have',
  'moments you knew something was off', 'wholesome stories', 'embarrassing moments', 'the ocean and the beach',
];
function themeLine() {
  return `Theme for this one (interpret it freely, but stay away from every previous topic): ${THEMES[Math.floor(Math.random() * THEMES.length)]}.`;
}

function historyBlock() {
  const last = readHistory().slice(-50).map((h) => `- ${h.question}`);
  return last.length
    ? `Previous questions (do not repeat these topics):\n${last.join('\n')}`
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
    `Use completely new answers and usernames, different from any earlier version.`;
  const post = normalise(await askModel(prompt));
  post.question = old.question;
  return post;
}

// Builds the copy-paste caption.
// TikTok has separate Title and Description fields.
export function buildCaption(post) {
  const hook = post.description.trim().replace(/\s*👀$/, '');
  return {
    title: `${hook} 👀`,
    description: `.\n.\n.\n.\nAll slides are made by AI.\n${post.hashtags.join(' ')}`,
  };
}


// ---------- Free mode: Claude chat writes the text, the app draws the slides ----------

const JSON_SHAPE = `{
  "question": "...",
  "community": "${COMMUNITY}",
  "poster": "username",
  "age": "5y",
  "upvotes": "81.8k",
  "comments": "34.1k",
  "answers": [
    { "username": "...", "age": "5y", "upvotes": "37.2k", "text": "..." }
  ],
  "followup": "...",
  "description": "...",
  "hashtags": ["#...", "#...", "#...", "#...", "#..."]
}`;

function chatPrompt(task) {
  return `${SYSTEM_PROMPT.replace('Return only the JSON object that matches the schema.', '')}
OUTPUT FORMAT
Reply with only one JSON object in a single code block, no other text. Use exactly these keys (10 to 14 answers):
${JSON_SHAPE}

${historyBlock()}

${task}`;
}

// Prompt for a brand-new thread.
export function newThreadPrompt() {
  return chatPrompt(`${themeLine()}\nWrite one new thread.`);
}

// Prompt for new answers to the same question.
export function sameQuestionPrompt(old) {
  return chatPrompt(
    `Write the thread for this exact question (keep it word for word): "${old.question}"\n` +
      'Use completely new answers and usernames, different from any earlier version.'
  );
}

// Reads the JSON out of Claude's reply (with or without a code block around it).
export function parsePasted(text, keepQuestion) {
  let raw = String(text || '').trim();
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) raw = fenced[1];
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error("That doesn't look like Claude's reply. Copy the whole reply and try again.");
  raw = raw.slice(start, end + 1).replace(/[\u201C\u201D]/g, '"');

  let post;
  try {
    post = JSON.parse(raw);
  } catch {
    throw new Error('The reply was cut off or changed. Copy the whole reply again.');
  }
  for (const k of ['question', 'answers', 'followup', 'description', 'hashtags']) {
    if (!post[k]) throw new Error(`The reply is missing "${k}". Ask Claude again.`);
  }
  if (!Array.isArray(post.answers) || post.answers.length < 3) throw new Error('The reply has too few answers. Ask Claude again.');
  post.poster ||= 'throwaway_' + Math.floor(Math.random() * 9000 + 1000);
  post.age ||= '5y';
  post.upvotes ||= '24.6k';
  post.comments ||= '8.1k';
  for (const a of post.answers) {
    a.username ||= 'user' + Math.floor(Math.random() * 90000);
    a.age ||= post.age;
    a.upvotes = String(a.upvotes || '1.2k');
  }
  normalise(post);
  if (keepQuestion) post.question = keepQuestion;
  else addToHistory(post.question);
  return post;
}
