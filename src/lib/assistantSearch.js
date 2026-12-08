// AIPD-608: find the passages in the assistant's index that answer a
// question, and the short answer that goes with them. Pure functions with no
// imports, so the browser and the server function (api/ask.js) answer alike.
// The answer is always one passage of the site's own data, never new text.

const STOP = new Set(('a an and are as at be been but by can could did do does for from had has have how i in into is it its ' +
  'me my of on or our please s so tell than that the their them there these they this those to was we were what when where ' +
  'which who whom whose why will with would you your about any some just also more most much many').split(' '));

export const tokens = (text) =>
  (text || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/'s\b/g, '')
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !STOP.has(w))
    .map(stem);

function stem(w) {
  if (w.length > 5 && w.endsWith('ies')) return `${w.slice(0, -3)}y`;
  if (w.length > 5 && w.endsWith('ing')) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith('ed')) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  return w;
}

// What the question asks for: each intent favours passages of these kinds.
const INTENTS = [
  { kinds: ['result'], re: /\b(won|win|wins|winner|winning|beat|lost|lose|defeat\w*|result|results|margin|votes?|vote share|percent|elected|seats|largest party)\b/i },
  { kinds: ['cert'], re: /\b(certif\w*|canvass\w*|official|officially|final result)\b/i },
  { kinds: ['race'], re: /\b(running|candidates?|nominees?|who is in|field|contest|on the ballot|when is|date of|election date|runoff)\b/i },
  { kinds: ['record'], re: /\b(position|positions|stance|stances|think|thinks|say|said|says|view|views|support\w*|oppos\w*|want\w*|propos\w*|plan|plans|promis\w*|stand|believe\w*|statement|record|records|call\w* for|back\w*)\b/i },
  { kinds: ['category', 'state'], re: /\b(which|what) (candidates?|politicians?|people|senators?|governors?|states?|bills?|laws?)\b|\bwho (wants?|supports?|backs?|opposes?|proposed|called for)\b|\bhow many\b|\bnumber of\b/i },
  { kinds: ['page', 'state'], re: /\b(where (can|do) i (see|find|read)|show me|which page)\b/i },
  { kinds: ['bill'], re: /\b(bills?|laws?|legislation|act|acts|passed|signed|enacted|sponsor\w*|introduc\w*|veto\w*|statute)\b/i },
  { kinds: ['line'], re: /\b(party line|party lines|administration|trump|white house|party'?s? position|line on|deviat\w*)\b/i },
  { kinds: ['opinion'], re: /\b(public opinion|americans|adults|gallup|pew|survey|concerned|excited|worried|voters think|public think)\b/i },
  { kinds: ['poll'], re: /\b(poll|polls|polling|priorit\w*|issues? (mattered|matter)|top issue|most important issue)\b/i },
  { kinds: ['method', 'page'], re: /\b(the site|this site|website|dashboard|cookies?|analytics|tracking|how (do|does|did|are|is|was|were)|method\w*|defin\w*|mean|means|meaning|label\w*|confidence|verif\w*|codebook|cod(e|ed|ing)|chosen|select\w*|why|sources?|photos?|privacy|correct\w*|filter\w*|salience|where (can|do) i|which page|find|download\w*|csv|neutral\w*|bias\w*)\b/i },
  { kinds: ['person', 'profile'], re: /\b(who is|who's|profile|about|background|biography|bio)\b/i },
  { kinds: ['endorsement'], re: /\b(endors\w*|super ?pacs?|pacs?|backed by|backers?|spent|spending|ads? against)\b/i },
  { kinds: ['region'], re: /\b(regions?|northeast|southeast|midwest|mountain west|west coast|national group|grouped)\b/i },
];
const OFFICES = [
  { tag: 'senate', re: /\b(senate|senator|senators)\b/i },
  { tag: 'governor', re: /\b(governor|governors|gubernatorial)\b/i },
  { tag: 'house', re: /\b(house|representative|congressional|ct-?4|district)\b/i },
  { tag: 'president', re: /\b(president|presidential|presidency)\b/i },
  { tag: 'parliament', re: /\b(parliament\w*|general election|congress of deputies|sejm|eduskunta|chamber)\b/i },
];
const PARTIES = [
  { tag: 'party:Democratic', re: /\b(democrats?|democratic|dems?)\b/i },
  { tag: 'party:Republican', re: /\b(republicans?|gop)\b/i },
];
// Topic words, mapped to the codebook's categories and policy questions.
const TOPICS = [
  { tags: ['data-centers', 'dc-moratorium', 'dc-ratepayer', 'dc-tax-incentives', 'dc-local-control', 'dc-water-environment', 'dc-economy-jobs', 'dc-permitting', 'dc-security', 'dc-transparency'], re: /\bdata ?(center|centre)s?\b/i, broad: true },
  { tags: ['dc-moratorium'], re: /\b(moratori\w*|pause|freeze|ban on new)\b/i },
  { tags: ['dc-ratepayer'], re: /\b(electricity|energy|power|grid|ratepayers?|utilit\w*|electric bills?)\b/i },
  { tags: ['dc-tax-incentives'], re: /\b(tax breaks?|incentives?|tax credits?|tax exemptions?|subsid\w*)\b/i },
  { tags: ['dc-local-control'], re: /\b(siting|zoning|local control)\b/i },
  { tags: ['dc-water-environment'], re: /\b(water|environment\w*|emissions|climate)\b/i },
  { tags: ['preemption', 'ai-preemption'], re: /\b(preempt\w*|override state|state (ai )?(laws?|rules?|regulations?)|federal vs\.? state|states' rights|state authority)\b/i },
  { tags: ['harmful-content', 'ai-child-safety'], re: /\b(child\w*|kids?|minors?|teens?|chatbots?|companion|online safety)\b/i },
  { tags: ['harmful-content', 'ai-deepfakes'], re: /\b(deepfakes?|deep fakes?|synthetic media|non-?consensual)\b/i },
  { tags: ['ai-privacy-surveillance'], re: /\b(privacy|surveillance|facial recognition|biometric\w*)\b/i },
  { tags: ['ai-copyright'], re: /\b(copyright\w*|creators?|artists?|likeness)\b/i },
  { tags: ['chip-sales-china', 'ai-chips-china'], re: /\b(chips?|china|chinese|export controls?|exports?|nvidia|semiconductors?)\b/i },
  { tags: ['ai-national-security'], re: /\b(national security|defen[cs]e|military)\b/i },
  { tags: ['workers', 'ai-workers'], re: /\b(workers?|jobs?|employment|labou?r|unions?|job loss\w*)\b/i },
  { tags: ['safety-rules', 'ai-frontier-safety'], re: /\b(frontier|safety rules|ai safety|high-risk|catastroph\w*|safety testing)\b/i },
  { tags: ['ai-comprehensive'], re: /\b(comprehensive|broad ai law|governance law)\b/i },
  { tags: ['ai-consumer-protection'], re: /\b(consumers?|discriminat\w*|bias in|algorithmic)\b/i },
  { tags: ['ai-innovation'], re: /\b(innovation|research funding|public investment)\b/i },
  { tags: ['ai-sovereignty'], re: /\b(sovereignty|european champions?)\b/i },
  { tags: ['eu-ai-act'], re: /\b(ai act|eu ai act)\b/i },
];
// Bill numbers ("HB 149", "S. 5199", "H.R. 9925", "SB 757-760") as one key each: b:hb149, b:s5199, b:hr9925, b:sb757.
export function billKeys(text) {
  const out = new Set();
  const re = /\b(h\.?\s?r|s\.?\s?b|h\.?\s?b|a\.?\s?b|s\.?\s?f|h\.?\s?f|l\.?\s?d|s)\.?\s?(\d{1,5})\b/gi;
  for (const m of (text || '').matchAll(re)) out.add(`b:${m[1].replace(/[^a-z]/gi, '').toLowerCase()}${m[2]}`);
  return [...out];
}
const COUNTRY_WORDS = { FR: /\b(france|french)\b/i, ES: /\b(spain|spanish)\b/i, FI: /\b(finland|finnish)\b/i, IT: /\b(italy|italian)\b/i, PL: /\b(poland|polish)\b/i, EU: /\b(eu|european union)\b/i };
// Asking the site to forecast or endorse: it does neither.
const PREDICT = /\b(will (win|lose)|going to win|who should i vote|should i vote|predict\w*|forecast\w*|better candidate|best candidate|(do|does|would|will) (you|the site|this site|the assistant) endorse|your endorsement|recommend a candidate|odds)\b/i;

// The people, places and topics a question names.
export function analyse(index, question) {
  const q = ` ${question} `;
  const lower = q.toLowerCase();
  const entities = new Set();
  // People: full name, or a last name that only one person has.
  const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const lastCount = {};
  for (const p of index.people) {
    const last = plain(p.name).replace(/\s*\(.*?\)/g, '').split(/\s+/).slice(-1)[0];
    lastCount[last] = (lastCount[last] || 0) + 1;
  }
  const pq = plain(q);
  // Institutions that sponsor bills ("Government of Spain") match only by their full name.
  const INSTITUTION = /\b(government|council|ministry|ministers|commission|committee|parliament|office|department|assembly|cabinet|of)\b/;
  for (const p of index.people) {
    const name = plain(p.name).replace(/\s*\(.*?\)/g, '');
    const last = name.split(/\s+/).slice(-1)[0];
    const byLast = !INSTITUTION.test(name) && last.length > 3 && lastCount[last] === 1;
    if (pq.includes(name) || (byLast && new RegExp(`\\b${last.replace(/[^a-z0-9-]/g, '')}\\b`).test(pq))) {
      entities.add(`p:${p.id}`);
    }
  }
  for (const s of index.states) {
    if (lower.includes(s.name.toLowerCase()) && !(s.name === 'Virginia' && lower.includes('west virginia'))) entities.add(`s:${s.abbr}`);
    else if (new RegExp(`\\b${s.abbr}\\b`).test(q) && s.abbr !== 'IN' && s.abbr !== 'ME' && s.abbr !== 'OR') entities.add(`s:${s.abbr}`);
  }
  if (/\bmaine\b/i.test(q)) entities.add('s:ME');
  for (const b of billKeys(q)) entities.add(b);
  for (const [code, re] of Object.entries(COUNTRY_WORDS)) if (re.test(q)) entities.add(`c:${code}`);
  if (/\b(federal|congress(?! of deputies)|national|nationwide|u\.?s\.? (law|bill)s?)\b/i.test(q)) entities.add('national');
  const offices = OFFICES.filter((o) => o.re.test(q)).map((o) => `o:${o.tag}`);
  const parties = PARTIES.filter((p) => p.re.test(q)).map((p) => p.tag);
  const tags = new Set(TOPICS.filter((t) => t.re.test(q)).flatMap((t) => t.tags));
  // Tags from narrow topics ("moratorium") count more than the broad "data centers".
  const specific = new Set(TOPICS.filter((t) => !t.broad && t.re.test(q)).flatMap((t) => t.tags));
  const counting = /\b(how many|number of)\b/i.test(q);
  const kinds = new Set(INTENTS.filter((i) => i.re.test(q)).flatMap((i) => i.kinds));
  if (kinds.has('cert')) kinds.delete('result'); // "When was the result certified?" asks about certification
  if (/\brace\b/i.test(q) && ![...kinds].some((k) => ['result', 'cert', 'record', 'bill', 'poll'].includes(k))) kinds.add('race');
  const enacted = /\b(passed|enacted|signed into law|adopted|in force)\b/i.test(q);
  return { entities, offices, parties, tags, specific, counting, kinds, enacted, words: tokens(question), predict: PREDICT.test(q) };
}

// Inverse document frequency of each word across the index, kept per index.
const IDF = new WeakMap();
function idfOf(index) {
  if (IDF.has(index)) return IDF.get(index);
  const df = new Map();
  const docs = index.passages.map((p) => new Set(tokens(`${p.title} ${p.text} ${p.terms}`)));
  for (const d of docs) for (const w of d) df.set(w, (df.get(w) || 0) + 1);
  const n = docs.length;
  const out = { docs, idf: (w) => Math.log(1 + n / (1 + (df.get(w) || 0))) };
  IDF.set(index, out);
  return out;
}

// Passages ranked for a question: the people, places and topics it names
// count most, then what it asks for, then shared words.
export function rank(index, question, { includeDrafts = false, limit = 8 } = {}) {
  const a = analyse(index, question);
  const { docs, idf } = idfOf(index);
  const named = [...a.entities].filter((e) => e.startsWith('p:') || e.startsWith('b:'));
  const places = [...a.entities].filter((e) => /^(s|c|r):|^national$/.test(e));
  const scored = [];
  index.passages.forEach((p, i) => {
    if (p.draft && !includeDrafts) return;
    const ents = new Set(p.entities);
    const personHits = named.filter((e) => ents.has(e)).length;
    // A question about a person or a bill number only gets passages about them (or the site's own pages).
    if (named.length && !personHits && !['method', 'page'].includes(p.kind)) return;
    const placeHits = places.filter((e) => ents.has(e)).length;
    if (places.length && !placeHits && !named.length && ['race', 'result', 'cert', 'bill', 'poll', 'state', 'record', 'profile', 'endorsement'].includes(p.kind)) return;
    const officeHits = a.offices.filter((e) => ents.has(e)).length;
    const partyHits = a.parties.filter((e) => ents.has(e)).length;
    const topicHits = p.tags.filter((t) => a.tags.has(t)).length;
    const specificHit = p.tags.some((t) => a.specific.has(t));
    const words = a.words.reduce((s, w) => s + (docs[i].has(w) ? idf(w) : 0), 0);
    let score = 8 * personHits + 4 * placeHits + 3 * officeHits + 2 * partyHits + (topicHits ? 3 : 0) + (specificHit ? 3 : 0) + 0.6 * words;
    if (a.kinds.has(p.kind)) score += 5;
    if (a.tags.size && !topicHits && ['record', 'bill', 'line'].includes(p.kind)) score -= 4;
    if (a.offices.length && !officeHits && ['race', 'result', 'cert', 'record'].includes(p.kind)) score -= 3;
    if (p.kind === 'record' && a.kinds.has('record')) score += 1;
    if (p.kind === 'method') score += 1; // a specific method beats the general Methodology page
    // "What do Republicans think about ...?" asks about the party, not one candidate.
    if (a.parties.length && !named.length && ['line', 'opinion'].includes(p.kind)) score += 5;
    if (a.parties.length && !named.length && p.kind === 'record') score -= 3;
    // "Which candidates ...?" and "How many ...?" ask for a summary, not one record.
    if (a.kinds.has('category') && !named.length && ['record', 'bill'].includes(p.kind)) score -= 3;
    if (a.counting && ['state', 'category'].includes(p.kind)) score += 4;
    if (a.enacted && p.kind === 'bill') score += p.enacted ? 3 : -2;
    // Newer records first among equals.
    const date = p.source?.date ? Number(p.source.date.slice(0, 4)) + Number(p.source.date.slice(5, 7)) / 12 : 0;
    score += date ? (date - 2024) / 20 : 0;
    if (score > 0) scored.push({ passage: p, score, entityHits: personHits + placeHits });
  });
  scored.sort((x, y) => y.score - x.score);
  return { analysis: a, ranked: scored.slice(0, limit) };
}

const NOT_COVERED = "This site's data doesn't cover that.";

// The answer: the best passage, or a one-line "not covered" with the closest page.
export function answerQuestion(index, question, { includeDrafts = false } = {}) {
  const q = (question || '').trim();
  if (q.length < 3) return { covered: false, text: 'Ask a question about the races, people, bills or methods on this site.', link: '#/methods#assistant', linkLabel: 'How the assistant works', source: null, passageId: null, mode: 'search' };
  const { analysis, ranked } = rank(index, q, { includeDrafts });
  const best = ranked[0];
  if (analysis.predict) {
    // Link to the race only if the question named it (a place or a candidate).
    const where = ranked.find((r) => ['race', 'result'].includes(r.passage.kind) && r.entityHits > 0)?.passage;
    return {
      covered: false,
      text: 'The site makes no predictions or endorsements; it records what candidates said and proposed, with sources.',
      link: where?.link || '#/methods#neutrality', linkLabel: where?.linkLabel || 'Methodology: neutrality', source: null, passageId: where?.id || null, mode: 'search',
    };
  }
  const strong = best && (best.entityHits > 0 || best.score >= 7);
  if (!strong) {
    const page = ranked.find((r) => ['page', 'method'].includes(r.passage.kind) && r.score >= 4)?.passage;
    return {
      covered: false,
      text: `${NOT_COVERED} ${page ? `The closest page is ${page.linkLabel}.` : 'Try the People, Legislation or Methodology pages.'}`,
      link: page?.link || '#/methods', linkLabel: page?.linkLabel || 'Methodology', source: null, passageId: null, mode: 'search',
    };
  }
  const p = best.passage;
  return { covered: true, text: p.text, link: p.link, linkLabel: p.linkLabel, source: p.source, passageId: p.id, draft: p.draft, mode: 'search' };
}
