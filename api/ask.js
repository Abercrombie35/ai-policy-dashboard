// AIPD-608: the assistant's server function (Vercel), at /api/ask and, through
// the site's rewrites, /aipolicy/api/ask.
//
// POST { "question": "...", "drafts": false } -> { covered, text, link, linkLabel, source, mode }
// GET -> { ok, ai } (whether answers are written by an AI model)
//
// Without ANTHROPIC_API_KEY (or with ASSISTANT_AI=off) every answer is the
// site's own matched passage, and nothing leaves Vercel. With a key, Claude
// writes the answer from the matched passages (api/_answer.js). The question is
// never logged or stored. Limits, per server instance: ASSISTANT_PER_MINUTE
// (default 6) and ASSISTANT_PER_DAY (default 40) questions from one address,
// and ASSISTANT_DAILY_LIMIT (default 300) AI-written answers a day in all, after
// which answers fall back to the site's own; the hard cap on spending is the
// monthly spend limit set on the API key's workspace at console.anthropic.com.
import { createHash, randomBytes } from 'node:crypto';
import index from './_assistant-index.js';
import * as search from '../src/lib/assistantSearch.js';
import { makeAnswerer } from './_answer.js';

const num = (v, d) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : d);
const PER_MINUTE = num(process.env.ASSISTANT_PER_MINUTE, 6);
const PER_DAY = num(process.env.ASSISTANT_PER_DAY, 40);
const DAILY_LIMIT = num(process.env.ASSISTANT_DAILY_LIMIT, 300);
const aiOn = () => Boolean(process.env.ANTHROPIC_API_KEY) && process.env.ASSISTANT_AI !== 'off';

let answerWithAI = null;
// Rate limits are kept in memory only, keyed by a salted hash of the address
// that changes every day, so no address is stored or can be recovered.
const salt = randomBytes(16).toString('hex');
let day = '';
let aiToday = 0;
const seen = new Map();

function allow(req) {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) {
    day = today;
    aiToday = 0;
    seen.clear();
  }
  const addr = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
  const key = createHash('sha256').update(`${salt}:${today}:${addr}`).digest('hex').slice(0, 24);
  const now = Date.now();
  const entry = seen.get(key) || { recent: [], count: 0 };
  entry.recent = entry.recent.filter((t) => now - t < 60_000);
  if (entry.recent.length >= PER_MINUTE || entry.count >= PER_DAY) return false;
  entry.recent.push(now);
  entry.count += 1;
  seen.set(key, entry);
  return true;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') return res.status(200).json({ ok: true, ai: aiOn() });
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Use POST with a question.' });
  }
  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }
  const question = typeof body?.question === 'string' ? body.question.trim() : '';
  if (question.length < 3 || question.length > 300) return res.status(400).json({ error: 'Ask a question of 3 to 300 characters.' });
  if (!allow(req)) {
    res.setHeader('Retry-After', '60');
    return res.status(429).json({ error: 'Too many questions from this address; try again in a minute.' });
  }
  const includeDrafts = body.drafts === true;
  if (aiOn() && aiToday < DAILY_LIMIT) {
    answerWithAI ||= makeAnswerer(index, search);
    aiToday += 1;
    const answer = await answerWithAI(question, { includeDrafts });
    return res.status(200).json(answer);
  }
  return res.status(200).json(search.answerQuestion(index, question, { includeDrafts }));
}
