// Usernames for the answers. The app rolls them, not Claude, so they never have anything to do with the story.

const NOUNS = ('mango turnip walrus pickle biscuit otter noodle cactus pretzel badger waffle lemur radish teapot pigeon muffin ' +
  'anvil banjo coconut ferret kettle lentil magnet moose nugget olive parsnip pebble penguin pepper pistachio plankton ' +
  'potato puffin quokka ravioli rhubarb spatula sprocket squid tadpole toaster tortilla trombone tuba ' +
  'turbine tugboat walnut wombat yak yogurt zucchini gecko goblin gravel hamster iguana kazoo kiwi llama lobster marmot ' +
  'meatball mustard narwhal nutmeg oyster papaya platypus poncho quartz sardine skillet sloth sundial tapioca trout velcro').split(' ');
const ADJECTIVES = ('beige crispy soggy electric fuzzy grumpy mild odd purple rusty salty sleepy square tiny turbo wobbly ' +
  'zesty average bouncy chunky cosmic damp dizzy flat frozen itchy jolly lumpy modest nimble plaid polite rapid round ' +
  'silver sour spicy tepid upbeat vague wonky yellow').split(' ');
const CONSONANTS = 'bcdfghjklmnprstvwz', VOWELS = 'aeiou', LETTERS = 'abcdefghijklmnopqrstuvwxyz';
// Letters rolled at random must not spell anything rude.
const RUDE = /ass|arse|cum|cock|coon|cunt|dick|dyk|fag|fck|fuc|fuk|gook|hoe|jew|jiz|kik|kkk|kys|nazi|nig|paki|pis|poo|porn|pus|rap|sex|sht|shit|slut|spic|ss$|tit|tard|vag|wank|wtf|hh/;

const KNOWN = new RegExp([...NOUNS, ...ADJECTIVES].join('|'), 'g');
const rude = (name) => RUDE.test(name.toLowerCase().replace(KNOWN, ' ').replace(/[^a-z ]/g, ''));

const roll = (n) => Math.floor(Math.random() * n);
const one = (list) => list[roll(list.length)];
const digits = (n) => String(1 + roll(9)) + Array.from({ length: n - 1 }, () => roll(10)).join('');
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const letters = (n) => Array.from({ length: n }, () => one(LETTERS)).join('');
const sounds = (n) => Array.from({ length: n }, () => one(CONSONANTS) + one(VOWELS)).join('') + (roll(2) ? one('nkxrzl') : '');

// The kinds of names, with how many of 14 answers may get each. noun() and adjective() give words the story doesn't use.
const KINDS = [
  [3, () => letters(5 + roll(4))],
  [2, () => letters(2 + roll(3)) + digits(2 + roll(3))],
  [2, () => sounds(2 + roll(2))],
  [1, () => cap(sounds(2)) + digits(1 + roll(3))],
  [1, () => letters(3) + '_' + letters(2 + roll(3))],
  [2, ({ noun, adjective }) => { const s = one('-_'); return cap(adjective()) + s + cap(noun()) + s + digits(3 + roll(2)); }], // what Reddit suggests
  [1, ({ noun }) => noun() + digits(2 + roll(3))],
  [1, ({ noun }) => noun() + noun()],
  [1, ({ noun }) => noun().replace(/(?!^)[aeiou]/g, '') + one(['', '_', 'x']) + digits(2)],
];

// count names, all different. story = all of the post's text.
export function makeNames(count, story) {
  const text = story.toLowerCase();
  const free = (list) => {
    const left = list.filter((w) => !text.includes(w.slice(0, 5)));
    return () => left.splice(roll(left.length), 1)[0];
  };
  const words = { noun: free(NOUNS), adjective: free(ADJECTIVES) };
  const used = new Set();
  const kinds = [];
  while (kinds.length < count) {
    const round = KINDS.flatMap(([n, make]) => Array(n).fill(make));
    while (round.length && kinds.length < count) kinds.push(round.splice(roll(round.length), 1)[0]);
  }
  const names = [];
  for (const make of kinds) {
    let name;
    do name = make(words);
    while (name.length > 22 || used.has(name) || rude(name) || text.includes(name.toLowerCase()));
    used.add(name);
    names.push(name);
  }
  return names;
}
