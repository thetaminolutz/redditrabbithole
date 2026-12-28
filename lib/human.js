// Small things that make an answer look typed by a person: many in lowercase, few full stops, some abbreviations, rarely a blank
// line, and now and then one tiny mistake. The prompt asks for all of it too; this makes sure of it when a reply comes back neat.
const any = (list) => list[Math.floor(Math.random() * list.length)];
const EVERY = 5;       // answers in a row that share one or two tiny mistakes
const LOWER = .33;      // answers all in lowercase
const SLOPPY = .35;     // answers with capitals, but few full stops; the rest stays neat
const SHORT = .25;      // answers with abbreviations
const SPLIT = 2;       // answers in a thread that keep a blank line, at most

// Mistakes people really make, and that don't get in the way
const USUAL = Object.entries({
  definitely: 'definately', received: 'recieved', weird: 'wierd', believe: 'beleive', separate: 'seperate', until: 'untill', tomorrow: 'tommorow', because: 'becuase', really: 'realy', remember: 'remeber',
  apartment: 'appartment', probably: 'probaly', finally: 'finaly', happened: 'happend', different: 'diffrent', surprised: 'suprised', restaurant: 'restaraunt', embarrassed: 'embarassed', disappeared: 'dissapeared',
  beginning: 'begining', immediately: 'immediatly', address: 'adress', actually: 'actualy', completely: 'completly', stopped: 'stoped', 'a lot': 'alot', "you're": 'your', neighbor: 'nieghbor', friend: 'freind', whether: 'wether',
});
const spots = (text, find) => [...text.matchAll(find)];
const swap = (text, m, to) => text.slice(0, m.index) + to + text.slice(m.index + m[0].length);

const KINDS = [
  [6, (t) => { // a usual one
    const all = USUAL.flatMap(([right, wrong]) => spots(t, new RegExp(`\\b${right}\\b`, 'g')).map((m) => [m, wrong]));
    const pick = any(all);
    return pick && swap(t, ...pick);
  }],
  [3, (t) => { // no apostrophe
    const m = any(spots(t, /\b(?:did|does|do|was|is|could|would|should|had|have|has|are|were)n['’]t\b|\b(?:that|there|what)['’]s\b|\bI['’](?:ve|m)\b/g));
    return m && swap(t, m, m[0].replace(/['’]/, ''));
  }],
  [3, (t) => { // a comma too few
    const m = any(spots(t, /(?<=[a-z]),(?= [a-z])/g));
    return m && swap(t, m, '');
  }],
];
const RUDE = /fuc|shit|cunt|cock|dick|nig+[ae]|fag|rape|slut|whor|\bass\b|\banal\b|\btit|\bcum\b/i;

export function slip(text) {
  // The last sentence carries the twist, so it stays as it is.
  const cut = text.trimEnd().slice(0, -1).search(/[.!?]["”]?\s+[^.!?]*$/), end = cut < 0 ? text.length : cut + 1;
  const start = text.slice(0, end), rest = text.slice(end), kinds = [...KINDS];
  while (kinds.length) {
    let r = Math.random() * kinds.reduce((sum, k) => sum + k[0], 0);
    const [[, make]] = kinds.splice(kinds.findIndex((k) => (r -= k[0]) < 0), 1), changed = make(start);
    if (changed && changed !== start && (!RUDE.test(changed) || RUDE.test(start))) return changed + rest;
  }
  return text;
}
// One block of text. A paragraph without an end gets a full stop.
export const oneBlock = (text) => text.split(/\s*\n\s*/).filter(Boolean).map((p, i, all) => (i < all.length - 1 && /[\w)]$/.test(p) ? `${p}.` : p)).join(' ');

// ---------- how somebody types ----------

const isLower = (t) => !/(?<![\w'’])(?:I|[A-Z][a-z]+)(?!\w)/.test(t);
// ER, DNA and TV stay
const lower = (t) => t.replace(/\b(?:[A-Z][a-z'’]*|[A-Z]['’][a-z]+)(?![A-Z])\b/g, (w) => w.toLowerCase());
const noStop = (t) => t.replace(/(?<!\.)\.$/, '');
const noMarks = (t) => t.replace(/\b(did|does|do|was|is|could|would|should|had|have|has|are|were|ca|wo)n['’]t\b/gi, '$1nt').replace(/\b(that|there|what|it)['’]s\b/gi, '$1s').replace(/\b(i)['’](m|ve)\b/gi, '$1$2');
// Two sentences become one with a comma. The step to the last one, which carries the twist, stays.
const NEXT = 'She|He|They|It|We|My|The|Then|So|And|But|That|There|This|I|Her|His|Never|Still|Turns';
function runOn(t, odds) {
  const all = spots(t, new RegExp(`(?<=[a-z]{2})\\. (?=(?:${NEXT})\\b)`, 'gi')), last = t.trimEnd().slice(0, -1).lastIndexOf('. ');
  for (const m of all.reverse()) {
    if (m.index === last || Math.random() > odds) continue;
    const rest = t.slice(m.index + 2);
    t = t.slice(0, m.index) + ', ' + (/^I\b/.test(rest) ? rest : rest[0].toLowerCase() + rest.slice(1));
  }
  return t;
}
const BRIEF = [
  [/\bI don['’]?t know\b/i, 'idk'], [/\bto be honest\b/i, 'tbh'], [/\bnot gonna lie\b/i, 'ngl'], [/\bbecause\b(?! of)/i, 'bc'], [/\b(?<!even )though\b/i, 'tho'],
  [/\bright now\b/i, 'rn'], [/\bby the way\b/i, 'btw'], [/\boh my god\b/i, 'omg'], [/\bokay\b/i, 'ok'], [/\bboyfriend\b/i, 'bf'], [/\bgirlfriend\b/i, 'gf'],
  [/\bgoing to(?= (?:be|do|get|say|tell|ask|call|leave|happen|die|kill|need|have)\b)/i, 'gonna'], [/(?<!\b(?:a|the|what|some|this|that|any|every|same|other|one) )\bkind of\b/i, 'kinda'], [/\bwant to\b/i, 'wanna'],
];
const SLANG = /\b(?:idk|tbh|ngl|bc|tho|prob|ppl|rn|btw|omg|smth|lol|lmao|iirc|kinda|gonna|wanna)\b/i;
function brief(t) {
  const fit = BRIEF.filter(([find]) => find.test(t)).sort(() => Math.random() - 0.5).slice(0, 1);
  for (const [find, to] of fit) t = t.replace(find, (w) => (/^[A-Z]/.test(w) && !/^I\b/.test(w) ? to[0].toUpperCase() + to.slice(1) : to));
  return t;
}
// Shares out who types how, counting what already came back that way.
function typing(answers) {
  const n = answers.length, some = (list, count) => [...list].sort(() => Math.random() - 0.5).slice(0, Math.max(0, count));
  const low = answers.filter((a) => isLower(a.text)), rest = answers.filter((a) => !low.includes(a));
  low.push(...some(rest, Math.round(n * LOWER) - low.length));
  const sloppy = some(answers.filter((a) => !low.includes(a)), Math.round(n * SLOPPY));
  for (const a of low) {
    a.text = noStop(lower(runOn(a.text, .4)));
    if (Math.random() < .3) a.text = noMarks(a.text);
  }
  for (const a of sloppy) a.text = noStop(runOn(a.text, .4));
  const has = answers.filter((a) => SLANG.test(a.text));
  const can = answers.filter((a) => !has.includes(a) && (low.includes(a) || sloppy.includes(a)) && BRIEF.some(([find]) => find.test(a.text)));
  for (const a of some(can, Math.round(n * SHORT) - has.length)) a.text = brief(a.text);
}

export function humanise(answers) {
  const split = answers.filter((a) => /\n/.test(a.text.trim())).sort(() => Math.random() - 0.5).slice(0, SPLIT);
  for (const a of answers) {
    a.text = a.text.trim();
    // the ones that keep it: a single blank line, not three
    if (split.includes(a)) { const p = a.text.split(/\s*\n\s*/).filter(Boolean), at = Math.max(1, Math.round(p.length / 2)); a.text = `${oneBlock(p.slice(0, at).join('\n'))}\n\n${oneBlock(p.slice(at).join('\n'))}`; }
    else a.text = oneBlock(a.text);
  }
  for (let i = 0; i < answers.length; i += EVERY) {
    const five = answers.slice(i, i + EVERY).sort(() => Math.random() - 0.5), full = five.length / EVERY;
let left = full < 1 ? +(Math.random() < full) : 1 + (Math.random() < .5);
    for (const a of five) { // on to the next one if there is nothing to get wrong
      const t = left ? slip(a.text) : a.text;
      if (t !== a.text) { a.text = t; left--; }
    }
  }
  typing(answers);
}
