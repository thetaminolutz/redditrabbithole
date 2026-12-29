// story.json as it was written -> plan.json for the voice and the pictures. Run: node prep.mjs story.json folder
import fs from 'fs';
import { makeNames } from '../lib/names.js';
const [src, dir] = process.argv.slice(2), S = JSON.parse(fs.readFileSync(src)), fail = (m) => { console.error('story.json: ' + m); process.exit(1); };
const plain = (s) => s.replace(/<\|[^|]*\|>/g, '').replace(/\s+/g, ' ').trim(), split = (s) => s.split(/(?<=[.!?])\s+/);
const between = (a, b) => a + Math.random() * (b - a), MOODS = ['calm', 'curious', 'left', 'right', 'sad', 'shock', 'look', 'scared', 'worried', 'gone'];
const parts = [], add = (id, p, gap) => {
  const text = plain(p.say), sents = split(text);
  if (/\d|[—–"“”*#]/.test(text)) fail(`write numbers as words, and no dashes, quotes or emojis: ${text}`);
  const rabbit = (p.rabbit || []).map(([mood, word]) => {
    if (!MOODS.includes(mood)) fail(`unknown mood ${mood}`);
    const at = word ? text.split(' ').findIndex((w) => w.toLowerCase().replace(/[^a-z'-]/g, '') === word.toLowerCase()) : 0;
    if (at < 0) fail(`"${word}" is not in: ${text}`);
    return [mood, at];
  });
  parts.push({ id, say: p.say, text, sents, gap: p.gap ?? gap, rabbit, twist: !!p.twist });
  return sents;
};
if (!S.hook?.say) fail('"hook" is missing: the shocking line that opens the video');
add('h', { rabbit: [['shock']], ...S.hook }, .2);
if (parts[0].sents.length > 1 || parts[0].text.split(' ').length > 9) fail('the hook is one sentence of 9 words at most');
add('q', { say: S.question.say || S.question.text, gap: S.question.gap }, .3);
if (parts[1].text.split(' ').length > 11) fail('the question has more than 11 words, so the first story would start too late');
if (S.question.text && plain(parts[1].text) !== S.question.text) fail('question.text and question.say differ');
const total = S.replies.length, all = [S.hook.say, S.question.say || S.question.text, ...S.replies.flatMap((r) => r.parts.map((p) => p.say))].join(' ');
const names = makeNames(total, plain(all)), COLOURS = ['#9DB4F5', '#2FD1B5', '#F08A7E', '#F5D04A', '#D3A6F2', '#F5A65B'], turn = Math.floor(Math.random() * 6);
const votes = between(9000, 21000), hours = Math.round(between(8, 20));
const r = S.replies.map((R, i) => {
  const text = [], breaks = [];
  R.parts.forEach((p, j) => {
    if (p.para && j) breaks.push(text.length);
    text.push(...add(`${i}_${text.length}`, p, j === R.parts.length - 1 ? (i === total - 1 ? 1.5 : 1) : .45));
  });
  return { name: names[i], age: Math.max(2, hours - 1 - i) + 'h', up: Math.round(i === total - 1 ? votes * between(1.6, 2.4) : votes * between(.35, .8)), col: COLOURS[(turn + i) % 6], text, breaks };
});
const out = add('o', { say: S.end || 'What would you do? <|prosody:pause|>Follow for the next story.' }, 1);
if (out.length !== 2) fail('end needs exactly two sentences');
const twists = parts.filter((p) => p.twist);
if (twists.length !== 1 || !twists[0].id.startsWith(total - 1 + '_') || parts.indexOf(twists[0]) === parts.findIndex((p) => p.id === `${total - 1}_0`)) fail('exactly one part needs "twist": true, in the last reply and not its first part');
fs.writeFileSync(dir + '/plan.json', JSON.stringify({ hook: parts[0].text, q: { name: 'r/redditrabbithole', age: hours + 'h', text: parts[1].text, up: Math.round(votes), comments: (votes * between(.18, .35) / 1000).toFixed(1) + 'k' }, r, out, parts }, null, 1));
const n = parts.reduce((a, p) => a + p.text.split(' ').length, 0);
const long = Math.round(n * .3 + parts.reduce((a, p) => a + p.gap, 0));
console.log(`${n} words, about ${long} seconds${long < 63 ? ': TOO SHORT, aim for 65' : long > 69 ? ': TOO LONG, aim for 65' : ''}`);
