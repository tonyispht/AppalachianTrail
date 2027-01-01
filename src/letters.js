// Letters from home (owner's wish, 2026-12-31): your other saved characters write now and then, and the letter waits at the next post office. Bad news, put nicely.
// The same file in all four trail games. {me} you, {from} the writer. They come in this order, so the stories go on.
const L = [
  'Everything is fine here. Do not worry about the kitchen. We never liked that wall, and now there is so much more light.',
  'I water your plants every day, as you asked. They were plastic. They look very clean.',
  'The fire department is lovely. We know all their names now. About the kitchen: I was making toast.',
  'Your neighbor asked when you are coming back. Then she asked if you are coming back. Then she asked about your parking space.',
  'I sold some of your old junk at a yard sale. We made four dollars! Question: was the guitar junk?',
  'Good news: the cat has been found. Other news: we do not have a cat. It lives here now and it has opinions.',
  'I told everybody at the party how far you have walked. Nobody believed me, so I doubled it. Then they believed me.',
  'The cat is called Gerald. He sleeps on your pillow. He has asked me to say that it is his pillow.',
  'I tried one of your trail meals to feel closer to you. I do not feel closer to you. I feel sorry for you.',
  'The car is fine. The other car is fine too. The mailbox was very old anyway.',
  'We repainted your room as a surprise. The color on the tin said “whisper.” It does not whisper.',
  'I went for a walk in the woods to see what you see. I saw a squirrel and came home. Very moving.',
  'Gerald had kittens. We have learned something about Gerald.',
  'A man came to the door and said you won a prize. I gave him your bank details. Joking! I gave him a kitten.',
  'I wore your good jacket. Just once. It is a good jacket. Was. It was a good jacket.',
  'Do not listen to anyone who says the basement flooded. It is a pool. It is a small, cold, free pool.',
  'I found your diary and I did not read it. Page 40 is very well written.',
  'Your boss called to ask when you are coming back to work. I made the sound of a bad telephone line for six minutes.',
  'We all miss you. We set a place for you at dinner on Sunday. Gerald took it. He had two helpings.',
  'The kitchen wall is back! It is a different wall, and it is not straight, but it has a lot of character. Like you.',
  'I am learning to bake bread for when you come home. The first loaf is holding the back door open.',
  'Somebody keeps leaving casseroles on the porch. I think they think you died. I have not corrected them. The lasagna is excellent.',
  'Your old boots asked about you. I have been alone with the kittens for three weeks.',
  'You are doing it. You are really doing it. I tell everyone, even people who did not ask, and mostly those. Come home when you are done, and not before.'
];
const SIGN = ['Love, {from}', 'Your {from}', 'Proud of you, {from}', 'Miss you, {from}', 'Keep walking, {from}'];
export const LETTERS = L.length;
/** who can write: names of your other characters. Without any, the neighbor does */
export const writers = (L2) => (L2?.length ? L2 : ['Mrs. Pell next door']);
export function letter(i, from, me) { const t = L[i % L.length], s = SIGN[i % SIGN.length]; return { text: `Dear ${me},`, body: t, sign: s.replace('{from}', from) }; }
/** S.post = { n letters read, next: hiked miles when the next one is sent, at: town mile, from }. Returns true when one was just sent to a town ahead */
export function sendOne(S, hikedMi, towns, names, R = Math.random) {
  const p = (S.post ||= { n: 0, next: 35 + R() * 25 }); if (p.at !== undefined && p.at !== null) return false; if (hikedMi < p.next) return false; const t = towns.find((q) => q.mi > 4); if (!t) return false; const w = writers(names); p.at = t.to; p.from = w[(p.n + Math.floor(R() * w.length)) % w.length]; return true;
}
export function openIt(S, hikedMi, me, R = Math.random) { const p = S.post, l = letter(p.n, p.from, me); p.n++; p.at = null; p.next = hikedMi + 70 + R() * 70; return l; }
