import React, { useEffect, useRef, useState } from 'react';
import { useDrafts } from '../lib/drafts';
import { shortDate } from '../lib/data';
import '../styles/Assistant.css';

// AIPD-608: "Ask" button on every page. Answers are at most two lines, come
// from the site's own data and link to where the site shows it. The question
// goes to the site's server function (api/ask.js), which may have an AI model
// write the answer from the matching passages; if the server cannot be reached
// (for example on a local copy), the same search runs in the browser.
const ENDPOINT = `${import.meta.env.BASE_URL}api/ask`;

let localIndex = null;
async function answerLocally(question, includeDrafts) {
  const [{ buildIndex }, { answerQuestion }] = await Promise.all([import('../lib/assistantIndex.js'), import('../lib/assistantSearch.js')]);
  localIndex ||= buildIndex();
  return answerQuestion(localIndex, question, { includeDrafts });
}

async function ask(question, includeDrafts) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30_000);
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, drafts: includeDrafts }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (res.status === 429) return { covered: false, text: 'Too many questions in a short time. Please wait a minute and ask again.', link: null, mode: 'limit' };
    const type = res.headers.get('content-type') || '';
    if (res.ok && type.includes('application/json')) {
      const a = await res.json();
      if (typeof a?.text === 'string') return a;
    }
  } catch {
    // Server not reachable: answer in the browser instead.
  }
  return answerLocally(question, includeDrafts);
}

const LABELS = {
  ai: { text: 'AI-generated answer', title: 'Written by an AI model (Claude) from the site passages linked below; check the page.' },
  search: { text: "Matched from the site's data", title: 'The passage of the site that best matches your question, shown as written. No AI model was used.' },
};

// The source the answer's passage cites, with its date unless the title already has one.
function sourceLine(source) {
  if (!source?.url) return null;
  const date = source.date && !/\b(19|20)\d\d\b/.test(source.title) ? `, ${shortDate(source.date)}` : '';
  return (
    <>
      Source: <a href={source.url} target="_blank" rel="noopener noreferrer">{source.title}</a>{date}
    </>
  );
}

export default function Assistant() {
  const { includeDrafts } = useDrafts();
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [answers, setAnswers] = useState([]);
  const inputRef = useRef(null);
  const buttonRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);
  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [answers, busy]);

  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  async function submit(e) {
    e.preventDefault();
    const q = question.trim();
    if (q.length < 3 || busy) return;
    setBusy(true);
    setQuestion('');
    const a = await ask(q.slice(0, 300), includeDrafts);
    setAnswers((list) => [...list.slice(-9), { q, a, id: Date.now() }]);
    setBusy(false);
    inputRef.current?.focus();
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={`assistant-button ${open ? 'is-open' : ''}`}
        aria-expanded={open}
        aria-controls="assistant-panel"
        onClick={() => (open ? close() : setOpen(true))}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18">
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.2 3.6c-.5.4-1.3.1-1.3-.6V16A2.5 2.5 0 0 1 4 13.5z" fill="currentColor" />
        </svg>
        {open ? 'Close' : 'Ask'}
      </button>
      {open && (
        <section
          id="assistant-panel"
          className="assistant-panel"
          role="dialog"
          aria-label="Ask about this site"
          onKeyDown={(e) => e.key === 'Escape' && close()}
        >
          <header className="assistant-head">
            <h2>Ask about this site</h2>
            <button type="button" className="assistant-close" onClick={close} aria-label="Close the assistant">×</button>
          </header>
          <p className="assistant-intro">
            Short answers from this site's data, with a link to where it is shown. No predictions or endorsements.{' '}
            <a href="#/methods#assistant">How it works</a>
          </p>
          <div className="assistant-log" ref={listRef} aria-live="polite">
            {answers.length === 0 && !busy && (
              <p className="assistant-hint">For example: “Who won the Michigan Senate race?” or “What is Texas HB 149?”</p>
            )}
            {answers.map(({ q, a, id }) => {
              const label = LABELS[a.mode];
              return (
                <article key={id} className={`assistant-answer ${a.covered ? '' : 'not-covered'}`}>
                  <p className="assistant-q">{q}</p>
                  <p className="assistant-a">{a.text}</p>
                  <p className="assistant-meta">
                    {label && <span className={`assistant-tag ${a.mode}`} title={label.title}>{label.text}</span>}
                    {a.draft && <span className="assistant-tag draft">Unverified draft</span>}
                    {a.link && <a href={a.link}>{a.covered ? `Read more: ${a.linkLabel}` : `Go to ${a.linkLabel}`}</a>}
                  </p>
                  {a.covered && a.source && <p className="assistant-source">{sourceLine(a.source)}</p>}
                </article>
              );
            })}
            {busy && <p className="assistant-busy">Looking it up…</p>}
          </div>
          <form className="assistant-form" onSubmit={submit}>
            <label htmlFor="assistant-input" className="visually-hidden">Your question</label>
            <input
              id="assistant-input"
              ref={inputRef}
              type="text"
              value={question}
              maxLength={300}
              autoComplete="off"
              placeholder="Ask about a race, person or bill"
              onChange={(e) => setQuestion(e.target.value)}
            />
            <button type="submit" disabled={busy || question.trim().length < 3}>Ask</button>
          </form>
          <p className="assistant-privacy">
            Your question is sent to this site's server to find the answer and is not stored. Don't include personal details.{' '}
            <a href="#/methods#privacy">Privacy</a>
          </p>
        </section>
      )}
    </>
  );
}
