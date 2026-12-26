// Fetches the TikTok numbers and writes them into the folder given as the first argument (the "stats" branch):
//   data.json    the numbers over time, public, read by the app
//   tokens.enc   the login TikTok issued, encrypted with a key made from the client secret
// CODE = what tracker.html shows after logging in, "<account>.<code>". Empty on the half-hourly runs.
// Nothing secret is ever printed: the logs of a public repository are public.
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const { TIKTOK_KEY = '', TIKTOK_SECRET = '', CODE = '' } = process.env;
const API = process.env.TIKTOK_API || 'https://open.tiktokapis.com';
const REDIRECT = 'https://thetaminolutz.github.io/redditrabbithole/tracker.html';
const ACCOUNTS = ['rabbit', 'plane'];
const HOUR = 3600, DAY = 86400;
const dir = process.argv[2];
const key = TIKTOK_KEY.trim(), secret = TIKTOK_SECRET.trim();
if (!dir || !key || !secret) throw new Error('Missing folder, TIKTOK_KEY or TIKTOK_SECRET.');

const at = (name) => join(dir, name);
const readJson = (name, otherwise) => (existsSync(at(name)) ? JSON.parse(readFileSync(at(name), 'utf8')) : otherwise);

function lock(value) {
  const salt = randomBytes(16), iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', scryptSync(secret, salt, 32), iv);
  const text = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
  return Buffer.concat([salt, iv, cipher.getAuthTag(), text]).toString('base64');
}
function unlock(text) {
  const all = Buffer.from(text, 'base64');
  const open = createDecipheriv('aes-256-gcm', scryptSync(secret, all.subarray(0, 16), 32), all.subarray(16, 28));
  open.setAuthTag(all.subarray(28, 44));
  return JSON.parse(Buffer.concat([open.update(all.subarray(44)), open.final()]).toString('utf8'));
}

// TikTok's error codes are safe to print, its other answers are not.
class TikTokError extends Error {}
async function call(path, options, what) {
  const res = await fetch(API + path, { ...options, signal: AbortSignal.timeout(30000) });
  const body = await res.json().catch(() => ({}));
  const code = typeof body.error === 'string' ? body.error : body.error?.code;
  if (!res.ok || (code && code !== 'ok')) throw new TikTokError(`${what}: ${String(code || res.status).replace(/[^\w.-]/g, ' ')}`);
  return body;
}
const token = (fields, what) => call('/v2/oauth/token/', {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ client_key: key, client_secret: secret, ...fields }),
}, what);

async function fetchAccount(access) {
  const headers = { Authorization: `Bearer ${access}`, 'Content-Type': 'application/json' };
  const { data: { user } } = await call('/v2/user/info/?fields=open_id,display_name,follower_count,following_count,likes_count,video_count', { headers }, 'profile');
  const posts = [];
  let cursor;
  for (let page = 0; page < 40; page++) {
    const { data } = await call('/v2/video/list/?fields=id,title,video_description,create_time,share_url,view_count,like_count,comment_count,share_count',
      { method: 'POST', headers, body: JSON.stringify({ max_count: 20, ...(cursor && { cursor }) }) }, 'posts');
    posts.push(...(data.videos || []));
    if (!data.has_more || !data.videos?.length) break;
    cursor = data.cursor;
  }
  return { user, posts };
}

// Every sample for two days, then one an hour for two weeks, then one a day.
function thin(samples, now) {
  const seen = new Set();
  return samples.filter(([t], i) => {
    const age = now - t;
    if (age < 2 * DAY || i === samples.length - 1) return true;
    const slot = age < 14 * DAY ? 'h' + Math.floor(t / HOUR) : 'd' + Math.floor(t / DAY);
    return !seen.has(slot) && seen.add(slot);
  });
}

function update(old = {}, { user, posts }, now) {
  const before = new Map((old.posts || []).map((p) => [p.id, p]));
  const views = posts.reduce((sum, p) => sum + (p.view_count || 0), 0);
  const count = { followers: user.follower_count ?? null, following: user.following_count ?? null, likes: user.likes_count ?? null, total: user.video_count ?? null, views };
  return {
    name: user.display_name,
    updated: now,
    ...count,
    history: thin([...(old.history || []), [now, count.followers, count.likes, views]], now), // [time, followers, likes, views]
    posts: posts.map((p) => {
      // Its views over time: every hour for the last day, then every six hours, after two weeks one a day, for two months
      const slots = new Set(), old = p.create_time + 14 * DAY < now;
      const recent = (before.get(p.id)?.recent || []).filter(([t]) => {
        if (now - t < DAY + HOUR) return true;
        const slot = now - t < 14 * DAY ? 'q' + Math.floor(t / (6 * HOUR)) : 'd' + Math.floor(t / DAY);
        return !slots.has(slot) && slots.add(slot);
      });
      if (now - p.create_time < 60 * DAY && (!recent.length || now - recent.at(-1)[0] > (old ? 23 : 0.8) * HOUR)) recent.push([now, p.view_count || 0]);
      return {
        id: p.id, title: (p.title || p.video_description || '').slice(0, 160), time: p.create_time, url: p.share_url,
        views: p.view_count || 0, likes: p.like_count || 0, comments: p.comment_count || 0, shares: p.share_count || 0, recent,
      };
    }),
  };
}

const now = Math.floor(Date.now() / 1000);
const data = readJson('data.json', { accounts: {} });
let tokens = {};
if (existsSync(at('tokens.enc'))) {
  try { tokens = unlock(readFileSync(at('tokens.enc'), 'utf8')); }
  catch { console.log('The saved login does not fit the client secret any more. Please log in again on tracker.html.'); }
}
let failed = false;
const saveTokens = () => writeFileSync(at('tokens.enc'), lock(tokens) + '\n');

if (CODE.trim()) {
  const [, account, code] = CODE.trim().match(/^(\w+)\.(.+)$/s) || [];
  if (!ACCOUNTS.includes(account)) throw new Error('That is not the text from tracker.html.');
  const t = await token({ grant_type: 'authorization_code', code, redirect_uri: REDIRECT }, 'login');
  tokens[account] = { refresh: t.refresh_token, scope: t.scope };
  saveTokens();
  console.log(`${account}: logged in, allowed: ${String(t.scope).replace(/[^\w.,]/g, '')}`);
}

for (const account of Object.keys(tokens)) {
  try {
    const t = await token({ grant_type: 'refresh_token', refresh_token: tokens[account].refresh }, 'refresh');
    // TikTok may hand out a new one each time; the old one then stops working.
    if (t.refresh_token) tokens[account].refresh = t.refresh_token;
    saveTokens();
    data.accounts[account] = update(data.accounts[account], await fetchAccount(t.access_token), now);
    delete data.accounts[account].problem;
    const a = data.accounts[account];
    console.log(`${account}: ${a.followers} followers, ${a.likes} likes, ${a.views} views, ${a.posts.length} posts read`);
  } catch (e) {
    failed = true;
    const why = e instanceof TikTokError ? e.message : e.name;
    data.accounts[account] = { ...data.accounts[account], problem: why };
    console.log(`${account}: did not work (${why})`);
  }
}
data.updated = now;
writeFileSync(at('data.json'), JSON.stringify(data) + '\n');
if (!Object.keys(tokens).length) console.log('Nobody is logged in yet.');
if (failed) process.exitCode = 1;
