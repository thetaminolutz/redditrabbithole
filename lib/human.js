// Small things that make an answer look typed by a person: rarely a blank line, and now and then one tiny mistake.
const any = (list) => list[Math.floor(Math.random() * list.length)];
const TYPOS = 1 / 6;   // answers with a mistake
const SPLIT = 2;       // answers in a thread that keep a blank line, at most

// Mistakes people really make
const USUAL = Object.entries({
  definitely: 'definately', received: 'recieved', receipt: 'reciept', weird: 'wierd', believe: 'beleive', believed: 'beleived', separate: 'seperate', until: 'untill',
  tomorrow: 'tommorow', their: 'thier', because: 'becuase', friend: 'freind', friends: 'freinds', really: 'realy', which: 'wich', remember: 'remeber', remembered: 'remeberd',
  apartment: 'appartment', probably: 'probaly', finally: 'finaly', happened: 'happend', happening: 'happenning', different: 'diffrent', surprised: 'suprised', restaurant: 'restaraunt',
  calendar: 'calender', embarrassed: 'embarassed', disappeared: 'dissapeared', beginning: 'begining', favorite: 'favourte', neighbor: 'nieghbor', neighbors: 'neigbors', immediately: 'immediatly',
  through: 'trough', thought: 'tought', whether: 'wether', every: 'evry', another: 'anohter', bathroom: 'bathrom', kitchen: 'kichen', ambulance: 'ambulence', recognized: 'reconized',
  address: 'adress', actually: 'actualy', completely: 'completly', opened: 'opend', stopped: 'stoped', husband: 'husbend', daughter: 'daugther', night: 'nigth', the: 'teh', and: 'adn',
});
const spots = (text, find) => [...text.matchAll(find)];
const swap = (text, m, to) => text.slice(0, m.index) + to + text.slice(m.index + m[0].length);

const KINDS = [
  [4, (t) => { // a usual one
    const all = USUAL.flatMap(([right, wrong]) => spots(t, new RegExp(`\\b${right}\\b`, 'g')).map((m) => [m, wrong]));
    const rare = all.filter(([m]) => m[0].length > 3), pick = any(rare.length ? rare : all);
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
  [2, (t) => { // or one too many
    const m = any(spots(t, /(?<=[a-z]{3})(?= (?:that|because|when|and|who) [a-z])/g));
    return m && swap(t, m, ',');
  }],
  [1, (t) => { // two letters the wrong way round, or one missing
    const m = any(spots(t, /(?<![\w'’-])[a-z]{6,11}(?![\w'’-])/g));
    if (!m) return null;
    const w = m[0], i = 1 + Math.floor(Math.random() * (w.length - 3));
    const twin = w.search(/([a-z])\1/);
    return swap(t, m, twin > 0 ? w.slice(0, twin) + w.slice(twin + 1) : w[i] === w[i + 1] ? w.slice(0, i) + w.slice(i + 1) : w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2));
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

export function humanise(answers) {
  const split = answers.filter((a) => /\n/.test(a.text.trim())).sort(() => Math.random() - 0.5).slice(0, SPLIT);
  for (const a of answers) {
    a.text = a.text.trim();
    // the ones that keep it: a single blank line, not three
    if (split.includes(a)) { const p = a.text.split(/\s*\n\s*/).filter(Boolean), at = Math.max(1, Math.round(p.length / 2)); a.text = `${oneBlock(p.slice(0, at).join('\n'))}\n\n${oneBlock(p.slice(at).join('\n'))}`; }
    else a.text = oneBlock(a.text);
    if (Math.random() < TYPOS) a.text = slip(a.text);
  }
}
