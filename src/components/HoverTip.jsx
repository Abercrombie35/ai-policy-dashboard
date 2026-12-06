import React, { useEffect, useRef, useState } from 'react';

// A hover box for charts and lists: shown on hover or keyboard focus, placed
// above the element (below when there is no room) inside the window, hidden on
// scroll. Styled by .cb-tip (src/styles/CampaignBills.css).
export function useHoverTip() {
  const [tip, setTip] = useState(null);
  const ref = useRef(null);
  const show = (el, content) => setTip({ el, content });
  const hide = () => setTip(null);
  // A tap focuses the element; keep its hover box open until focus moves.
  const leave = (e) => {
    if (!e.currentTarget.contains(document.activeElement)) hide();
  };
  const shownAt = useRef(0);
  const place = () => {
    if (!tip || !ref.current) return;
    const r = tip.el.getBoundingClientRect();
    const t = ref.current;
    const w = t.offsetWidth;
    const ht = t.offsetHeight;
    let x = r.left + r.width / 2 - w / 2;
    x = Math.max(8, Math.min(x, window.innerWidth - w - 8));
    let y = r.top - ht - 8;
    if (y < 8) y = r.bottom + 8;
    if (y + ht > window.innerHeight - 8) y = Math.max(8, window.innerHeight - ht - 8);
    t.style.left = `${x}px`;
    t.style.top = `${y}px`;
    t.style.visibility = 'visible';
  };
  useEffect(() => {
    shownAt.current = performance.now();
    place();
  }, [tip]);
  // Scrolling hides the box, except the scroll a browser makes right after
  // focusing an element off screen (keyboard), which moves it along instead.
  useEffect(() => {
    if (!tip) return undefined;
    const onScroll = () => (performance.now() - shownAt.current < 500 ? place() : hide());
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [tip]);
  const node = tip ? (
    <div className="cb-tip" role="tooltip" ref={ref} style={{ visibility: 'hidden' }}>
      {tip.content}
    </div>
  ) : null;
  return { show, hide, leave, node };
}
