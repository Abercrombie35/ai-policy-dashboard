import React, { createContext, useContext, useEffect, useReducer } from 'react';
import { checkOf, archiveOf } from './data';

// One numbered reference list per page (and per pop-up over the map). Sections
// show only a marker such as [3]; the links themselves are listed once, in
// order of first use, under "References" at the bottom. A source cited twice
// keeps one number.
//
// Each provider render starts a fresh registry, so numbers follow the order in
// which the page renders its sources. A section that renders later (an opened
// tab) adds its sources to the end, and the list updates.

const Ctx = createContext(null);
const CONFIRMING = new Set(['confirmed', 'corrected', 'partly-confirmed']);

function createRegistry(idPrefix) {
  const byUrl = new Map();
  const list = [];
  const listeners = new Set();
  let scheduled = false;
  const notify = () => {
    if (scheduled) return;
    scheduled = true;
    // Never update another component during render: tell the list afterwards.
    queueMicrotask(() => {
      scheduled = false;
      listeners.forEach((f) => f());
    });
  };
  // item: a record (with .source and .id) or a bare source ({ title, url }).
  function cite(item) {
    const isSource = item && typeof item.url === 'string';
    const source = isSource ? item : item?.source;
    const url = source?.url;
    if (!url) return null;
    let entry = byUrl.get(url);
    if (!entry) {
      entry = { n: list.length + 1, source, also: [], primary: false };
      byUrl.set(url, entry);
      list.push(entry);
      notify();
    }
    if (!isSource && item) {
      if (item.confidence === 'high') entry.primary = true;
      const check = item.id ? checkOf(item.id) : null;
      if (check && CONFIRMING.has(check.result)) {
        for (const s of check.sources || []) {
          if (s.url !== url && !entry.also.some((a) => a.url === s.url) && entry.also.length < 3) entry.also.push(s);
        }
      }
    }
    return entry.n;
  }
  return { idPrefix, cite, list, subscribe: (f) => (listeners.add(f), () => listeners.delete(f)) };
}

export function ReferencesProvider({ idPrefix = 'ref', children }) {
  const registry = createRegistry(idPrefix);
  return <Ctx.Provider value={registry}>{children}</Ctx.Provider>;
}

export const useReferences = () => useContext(Ctx);

const jump = (id) => (e) => {
  const el = document.getElementById(id);
  if (!el) return;
  e.preventDefault();
  el.scrollIntoView({ block: 'center' });
  el.classList.add('ref-flash');
  setTimeout(() => el.classList.remove('ref-flash'), 1200);
};

// One record per source page, so a list of markers never repeats a number.
export const onePerSource = (records) => [...new Map(records.map((r) => [r.source?.url || r.id, r])).values()];

// The in-text marker: [n], linking to the entry in the page's reference list.
// Outside any provider (should not happen) it falls back to a plain link.
export function Cite({ record, source }) {
  const refs = useContext(Ctx);
  const item = record || source;
  const url = (source || record?.source)?.url;
  if (!url) return null;
  if (!refs) {
    return (
      <sup className="policy-ref">
        <a href={url} target="_blank" rel="noopener noreferrer">[source]</a>
      </sup>
    );
  }
  const n = refs.cite(item);
  const id = `${refs.idPrefix}-${n}`;
  return (
    <sup className="policy-ref">
      <a href={`#${id}`} onClick={jump(id)} aria-label={`Reference ${n}`}>[{n}]</a>
    </sup>
  );
}

// "Outlet: headline" -> "Outlet", for the short confirming-source links.
const outletOf = (s) => (s.title || s.url).split(':')[0].trim();

function Archived({ url }) {
  const a = archiveOf(url);
  if (!a) return null;
  return (
    <span className="src-archive">
      {' '}·{' '}
      <a href={a.archiveUrl} target="_blank" rel="noopener noreferrer" title={`Archived copy captured ${a.capturedOn}`}>archived copy</a>
    </span>
  );
}

// The page's numbered reference list. Render it last, after everything that cites.
export function ReferenceList({ title = 'References' }) {
  const refs = useContext(Ctx);
  const [, force] = useReducer((x) => x + 1, 0);
  useEffect(() => (refs ? refs.subscribe(force) : undefined), [refs]);
  if (!refs || refs.list.length === 0) return null;
  return (
    <section className="reference-list" aria-labelledby={`${refs.idPrefix}-heading`}>
      <h3 id={`${refs.idPrefix}-heading`}>{title}</h3>
      <ol className="source-list">
        {refs.list.map(({ n, source, also, primary }) => (
          <li key={n} id={`${refs.idPrefix}-${n}`} value={n}>
            <span className="src-n">[{n}]</span>{' '}
            <a href={source.url} target="_blank" rel="noopener noreferrer">{source.title || source.url}</a>
            <Archived url={source.url} />
            {primary && <span className="src-primary" title="High confidence: the wording was checked against this source, directly or in the project owner's ChatGPT or Gemini check"> · source checked</span>}
            {also.length > 0 && (
              <span className="src-check">
                {' '}· confirmed by{' '}
                {also.map((a, i) => (
                  <React.Fragment key={a.url}>
                    {i > 0 && ', '}
                    <a href={a.url} target="_blank" rel="noopener noreferrer" title={a.title}>{outletOf(a)}</a>
                  </React.Fragment>
                ))}
              </span>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
