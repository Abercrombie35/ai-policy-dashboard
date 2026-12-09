// AIPD-602: search box in the page header for people, races and bills.
// Keyboard: type, then the up and down arrows move through the results, Enter
// opens one, Escape closes the list (a second Escape clears the box).
import React, { useId, useMemo, useRef, useState } from 'react';
import { buildSearchIndex, searchSite, KIND_LABELS } from '../lib/siteSearch';
import { useDrafts } from '../lib/drafts';
import { navigate } from '../lib/router';
import '../styles/SiteSearch.css';

const pathOf = (hash) => hash.replace(/^#/, '').split('?')[0];

export default function SiteSearch() {
  const { includeDrafts } = useDrafts();
  const index = useMemo(buildSearchIndex, []);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const inputRef = useRef(null);
  const uid = useId();
  const listId = `${uid}-results`;
  const { results, total } = useMemo(() => searchSite(index, q, { includeDrafts }), [index, q, includeDrafts]);
  const showList = open && q.trim().length >= 2;
  const optionId = (i) => `${uid}-option-${i}`;

  const go = (entry) => {
    setQ('');
    setOpen(false);
    setActive(-1);
    inputRef.current?.blur();
    // The same address again fires no hashchange, so scroll to the bill here.
    if (pathOf(window.location.hash) === pathOf(entry.link)) {
      const anchor = entry.link.split('#')[2];
      if (anchor) document.getElementById(anchor)?.scrollIntoView();
      return;
    }
    navigate(entry.link.replace(/^#/, ''));
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      if (results.length) setActive((i) => (i + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setOpen(true);
      if (results.length) setActive((i) => (i <= 0 ? results.length - 1 : i - 1));
    } else if (e.key === 'Enter') {
      if (!showList || results.length === 0) return;
      e.preventDefault();
      go(results[active >= 0 ? active : 0]);
    } else if (e.key === 'Escape') {
      if (showList) setOpen(false);
      else setQ('');
      setActive(-1);
    } else if (e.key === 'Home' || e.key === 'End') {
      setActive(-1);
    }
  };

  const status = !showList ? '' : results.length === 0 ? 'No people, races or bills match.' : `${total} result${total === 1 ? '' : 's'}${total > results.length ? `, showing the first ${results.length}` : ''}. Use the up and down arrows to choose.`;

  return (
    <div className="site-search" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <label htmlFor={`${uid}-input`} className="visually-hidden">Search people, races and bills</label>
      <input
        ref={inputRef}
        id={`${uid}-input`}
        type="search"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={listId}
        aria-activedescendant={showList && active >= 0 ? optionId(active) : undefined}
        placeholder="Search people, races, bills"
        autoComplete="off"
        spellCheck="false"
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(-1); }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
      />
      <div className="site-search-panel" hidden={!showList}>
        <ul id={listId} role="listbox" aria-label="Search results" className="site-search-results" hidden={results.length === 0}>
          {showList &&
            results.map((r, i) => (
              <li
                key={`${r.kind}-${r.id}`}
                id={optionId(i)}
                role="option"
                aria-selected={i === active}
                className={`site-search-option${i === active ? ' active' : ''}`}
                // Keep focus in the box while choosing with the mouse.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => go(r)}
                onMouseMove={() => active !== i && setActive(i)}
              >
                <span className={`site-search-kind ${r.kind}`}>{KIND_LABELS[r.kind]}</span>
                <span className="site-search-text">
                  <span className="site-search-title">{r.title}</span>
                  <span className="site-search-detail">{r.detail}</span>
                </span>
              </li>
            ))}
        </ul>
        {showList && results.length === 0 && <p className="site-search-empty">No people, races or bills match.</p>}
        {showList && total > results.length && <p className="site-search-more">Showing {results.length} of {total}. Type more to narrow the list.</p>}
      </div>
      <span className="visually-hidden" role="status" aria-live="polite">{status}</span>
    </div>
  );
}
