// Advanced Shuffle: how likely each theme is, learned from the views of the account's own posts (loaded by lib/stats.js).
const HOUR = 3600;
// TikTok hands out only the hashtags of a post, so they tell its theme. A post can belong to two.
const TAGS = {
  family: /famil|parent|mother|mom|father|dad(?!e)|sibling|sister|brother|grand|aunt|uncle|inherit|dna|wedding|funeral/,
  love: /dating|date|exes|^ex$|breakup|cheat|relationship|marriage|husband|wife|affair|boyfriend|girlfriend/,
  friends: /friend|^lie|^liar|^secrets?$|doublelife|rumou?r|ghosted|overheard|betray/,
  neighbours: /neighbou?r|roommate|flatmate|landlord|apartment/,
  home: /livingalone|homealone|movingin|movedin|babysit|door|peephole|basement|attic|^pets?$/,
  strangers: /stranger|stalker|followed|stayaway|gutfeeling|nearmiss|^gifts?$/,
  work: /work|^jobs?|boss|office|hotel|delivery|taxi|realestate|nightshift|nightaudit|customer|retail|interview/,
  hospital: /nurse|doctor|patient|hospital|911|dispatch|paramedic|emergency|police/,
  school: /school|teacher|classmate|childhood/,
  towns: /town|camping|woods|forest|hiking|roadtrip|abandoned|legend/,
  online: /wrongnumber|mysterymail|voicemail|phonecall|textmessage|^texts?$|online|internet/,
  unexplained: /glitch|coincidence|mandela|unexplained|dream|paranormal/,
};
const themesOf = (title) => {
  const tags = (title.toLowerCase().match(/#[\p{L}\p{N}_]+/gu) || []).map((t) => t.slice(1));
  return Object.keys(TAGS).filter((id) => tags.some((t) => TAGS[id].test(t)));
};
// Every theme with how its posts did: views on average, without the newest ones, which are still collecting.
export function themeViews(posts, now = Date.now() / 1000) {
  const all = {};
  for (const p of posts) if (now - p.time > 20 * HOUR) for (const id of themesOf(p.title || '')) (all[id] ||= []).push(p.views);
  return Object.entries(all).map(([id, views]) => ({ id, count: views.length, views: views.reduce((a, b) => a + b) / views.length })).sort((a, b) => b.views - a.views);
}
const median = (list) => { const s = [...list].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

// stats: { posts: [{ title, time, views }] }; start: the weights from before there were any numbers.
export function learn(stats, start, now = Date.now() / 1000) {
  // The newest posts are still collecting their views, so they don't count yet.
  const posts = (stats?.posts || []).filter((p) => now - p.time > 20 * HOUR).map((p) => ({ ...p, themes: themesOf(p.title || ''), size: Math.log(p.views + 200) }))
    .filter((p) => p.themes.length).sort((a, b) => a.time - b.time);
  if (posts.length < 8) return start;
  const sum = {}, count = {};
  posts.forEach((p, i) => {
    // Better or worse than the posts around the same time? An account that grows makes every later post look better.
    const from = Math.max(0, Math.min(i - 4, posts.length - 9)), usual = median(posts.slice(from, from + 9).map((o) => o.size));
    const better = Math.max(-2.5, Math.min(2.5, p.size - usual));
    // Below 3,000 views hardly anybody was shown the post, so that says little about its theme.
    const says = p.views < 3000 && usual < Math.log(3200) ? 0.3 : 1;
    for (const id of p.themes) { sum[id] = (sum[id] || 0) + better * says; count[id] = (count[id] || 0) + says; }
  });
  // One post can be luck: the old weight counts like two posts. Nothing ever drops out, so every theme gets new chances.
  return Object.fromEntries(Object.keys(TAGS).map((id) => {
    const before = 0.6 * Math.log((start[id] || 0.5) / 2);
    const score = ((sum[id] || 0) + 2 * before) / ((count[id] || 0) + 2);
    return [id, Math.max(0.3, Math.min(6, 2 * Math.exp(score)))];
  }));
}
