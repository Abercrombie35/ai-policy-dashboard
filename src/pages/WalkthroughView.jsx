import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import walkthrough from '../data/walkthrough.json';
import '../styles/Walkthrough.css';

const MEDIA = `${import.meta.env.BASE_URL}walkthrough`;
const SLIDES = walkthrough.slides;
const ZOOM_LEVELS = [1, 2, 3];

const fmt = (s) => {
  if (!Number.isFinite(s)) return '0:00';
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
};

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

// Pan (px, relative to the viewport) that centers focus point (fx%, fy%) of the image at the
// given zoom level, clamped so the image always fully covers the viewport (no gaps at the edges).
const centerPanAt = (fx, fy, level, w, h) => ({
  left: clamp(w / 2 - (fx / 100) * w * level, w - w * level, 0),
  top: clamp(h / 2 - (fy / 100) * h * level, h - h * level, 0),
});

// The inverse: which point of the image is currently centered, given a pan (used after a drag).
const focusFromPan = (pan, level, w, h) => ({
  x: ((w / 2 - pan.left) / (w * level)) * 100,
  y: ((h / 2 - pan.top) / (h * level)) * 100,
});

// The zoom level that fits a region's bounding box snugly in the viewport, with a little margin.
const fitLevel = (region) => {
  const raw = Math.min(100 / Math.max(region.w, 1), 100 / Math.max(region.h, 1)) * 0.82;
  return clamp(raw, 1, 3);
};

// A numbered pin over the center of a zoom region, usable both on the full stage and inside the
// zoom view's own "back to full slide" state.
function Pin({ region, number, onSelect }) {
  return (
    <button
      type="button"
      className="walkthrough-pin"
      style={{ left: `${region.x + region.w / 2}%`, top: `${region.y + region.h / 2}%` }}
      onClick={(e) => { e.stopPropagation(); onSelect(); }}
      aria-label={`Zoom to ${region.label}`}
      title={region.label}
    >
      {number}
    </button>
  );
}

// The click-to-zoom lightbox: pan/drag, a 1x/2x/3x toggle, and (when the slide has zoomRegions)
// numbered hotspots with a caption card and Next/Back controls to step through every detail.
function SlideZoom({ slide, zoom, setZoom, showPins, onClose }) {
  const viewportRef = useRef(null);
  const dragRef = useRef(null);
  const regions = slide.zoomRegions || [];
  const region = zoom.regionIndex != null ? regions[zoom.regionIndex] : null;

  // Recompute pan whenever the focus point, zoom level or active region changes (open, region
  // switch, level toggle, back-to-full) - not on every drag frame, which sets pan directly.
  useLayoutEffect(() => {
    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect?.width || !rect.height) return;
    const pan = centerPanAt(zoom.focusX, zoom.focusY, zoom.level, rect.width, rect.height);
    setZoom((z) => {
      if (!z) return z;
      if (Math.round(z.pan.left) === Math.round(pan.left) && Math.round(z.pan.top) === Math.round(pan.top)) return z;
      return { ...z, pan };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom.level, zoom.focusX, zoom.focusY, zoom.regionIndex]);

  useEffect(() => {
    const onResize = () => {
      const rect = viewportRef.current?.getBoundingClientRect();
      if (!rect) return;
      setZoom((z) => (z ? { ...z, pan: centerPanAt(z.focusX, z.focusY, z.level, rect.width, rect.height) } : z));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [setZoom]);

  const goToRegion = (i) => {
    const r = regions[i];
    if (!r) return;
    setZoom((z) => ({ ...z, level: fitLevel(r), regionIndex: i, focusX: r.x + r.w / 2, focusY: r.y + r.h / 2 }));
  };
  const backToFullSlide = () => setZoom((z) => ({ ...z, level: 1, regionIndex: null, focusX: 50, focusY: 50 }));
  const nextRegion = () => {
    if (regions.length === 0) return;
    if (zoom.regionIndex == null) goToRegion(0);
    else if (zoom.regionIndex >= regions.length - 1) backToFullSlide();
    else goToRegion(zoom.regionIndex + 1);
  };
  const setLevel = (n) => setZoom((z) => ({ ...z, level: n }));

  const onPointerDown = (e) => {
    if (zoom.level <= 1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { x: e.clientX, y: e.clientY, pan: zoom.pan };
  };
  const onPointerMove = (e) => {
    if (!dragRef.current) return;
    const rect = viewportRef.current.getBoundingClientRect();
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    const left = clamp(dragRef.current.pan.left + dx, rect.width - rect.width * zoom.level, 0);
    const top = clamp(dragRef.current.pan.top + dy, rect.height - rect.height * zoom.level, 0);
    setZoom((z) => (z ? { ...z, pan: { left, top } } : z));
  };
  const onPointerUp = () => {
    if (!dragRef.current) return;
    dragRef.current = null;
    const rect = viewportRef.current.getBoundingClientRect();
    setZoom((z) => (z ? { ...z, ...focusFromPanState(z, rect) } : z));
  };
  const focusFromPanState = (z, rect) => {
    const f = focusFromPan(z.pan, z.level, rect.width, rect.height);
    return { focusX: f.x, focusY: f.y };
  };

  return (
    <div className="zoom-overlay" role="dialog" aria-modal="true" aria-label={`Zoomed view of slide ${slide.index}`} onClick={onClose}>
      <div className="zoom-content" onClick={(e) => e.stopPropagation()}>
        <div className="zoom-toolbar">
          <div className="zoom-level-group" role="group" aria-label="Zoom level">
            {ZOOM_LEVELS.map((n) => (
              <button
                key={n}
                type="button"
                className={`chip zoom-level-btn ${Math.abs(zoom.level - n) < 0.05 ? 'active' : ''}`}
                onClick={() => setLevel(n)}
              >
                {n}x
              </button>
            ))}
          </div>
          {regions.length > 0 && (
            <div className="zoom-region-group">
              <button type="button" className="chip" onClick={backToFullSlide}>Back to full slide</button>
              <button type="button" className="chip zoom-next" onClick={nextRegion}>Next zoom region →</button>
            </div>
          )}
          <button type="button" className="chip zoom-close" onClick={onClose} aria-label="Close zoom view">✕ Close</button>
        </div>

        <div
          className="zoom-viewport"
          ref={viewportRef}
          style={{ cursor: zoom.level > 1 ? 'grab' : 'default' }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <img
            className="zoom-img"
            src={`${MEDIA}/slides/${slide.file}`}
            alt={slide.title}
            draggable={false}
            style={{ width: `${zoom.level * 100}%`, height: `${zoom.level * 100}%`, left: zoom.pan.left, top: zoom.pan.top }}
          />
          {/* Pins are positioned as a plain percent of the viewport box, which only lines up with
              the image when it exactly fills the viewport (level 1) - panned/zoomed-in views
              would show them in the wrong place. */}
          {showPins && zoom.level <= 1.001 && regions.map((r, i) => (
            <Pin key={i} region={r} number={i + 1} onSelect={() => goToRegion(i)} />
          ))}
        </div>

        {region && (
          <div className="zoom-caption-card">
            <strong>{region.label}</strong>
            <p>{region.caption}</p>
          </div>
        )}
      </div>
    </div>
  );
}

const SOURCE_LABEL = { walkthrough: 'Walkthrough Audio', tts: 'AI Voiceover (TTS)' };

// A slideshow of the GLBL 6115 / CPSC 6110 final-project walkthrough. Most slides are synced to
// the narration recording; a few (audioSource: "tts") play a separate per-slide AI voiceover clip
// instead - the two <audio> elements below are the unified controller that makes "the slide
// that's showing" and "the audio that's sounding" always agree, across both sources.
function WalkthroughView() {
  const [index, setIndex] = useState(0);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [mainTime, setMainTime] = useState(0);
  const [ttsTime, setTtsTime] = useState(0);
  const [ttsDuration, setTtsDuration] = useState(0);
  const [showPins, setShowPins] = useState(true);
  const [zoom, setZoom] = useState(null); // { level, regionIndex, focusX, focusY, pan: {left, top} } | null
  const mainAudioRef = useRef(null);
  const ttsAudioRef = useRef(null);
  // A slide the viewer picked by hand (dot, thumbnail, arrow key) should not be immediately
  // overridden by the next timeupdate tick while audio keeps playing through an earlier range.
  const manualRef = useRef(false);

  const slide = SLIDES[index];
  const last = SLIDES.length - 1;
  const regions = slide.zoomRegions || [];
  const hasAudio = slide.audioSource === 'tts' ? Boolean(slide.ttsAudio) : slide.audioEnd > slide.audioStart;

  // Only one of the two elements plays at a time: starting one always pauses the other first.
  // Both elements are headless (no `controls`) - our own buttons and progress bar are the only
  // transport, so `playing` is set explicitly at every call site instead of trusting native
  // play/pause events (which would race: pausing one element to start the other fires an async
  // `pause` event that can otherwise land after the new element's `play` and flip the state back).
  const playWalkthroughSlide = (s) => {
    const audio = mainAudioRef.current;
    if (!audio) return;
    ttsAudioRef.current?.pause();
    audio.currentTime = s.audioStart;
    audio.play();
  };
  const playTtsSlide = (s) => {
    const audio = ttsAudioRef.current;
    if (!audio || !s.ttsAudio) return;
    mainAudioRef.current?.pause();
    const src = `${MEDIA}/${s.ttsAudio}`;
    if (audio.dataset.src !== src) {
      audio.src = src;
      audio.dataset.src = src;
    }
    audio.currentTime = 0;
    audio.play();
  };
  const playSlideAudio = (s) => {
    manualRef.current = false;
    if (s.audioSource === 'tts') playTtsSlide(s);
    else playWalkthroughSlide(s);
  };

  // When auto-advance is on and a slide's audio finishes (its own audioEnd for a walkthrough
  // segment, the clip's natural end for TTS), move to the next slide and start its audio -
  // walkthrough-to-walkthrough, walkthrough-to-TTS and TTS-to-TTS all go through this one path.
  const advanceAuto = (fromIndex) => {
    if (!autoAdvance || fromIndex >= last) {
      setPlaying(false);
      return;
    }
    const nextIndex = fromIndex + 1;
    setIndex(nextIndex);
    playSlideAudio(SLIDES[nextIndex]);
    setPlaying(true);
  };

  const goTo = useCallback((i, { autoplay = false } = {}) => {
    const clamped = Math.max(0, Math.min(last, i));
    manualRef.current = true;
    setIndex(clamped);
    if (autoplay) {
      playSlideAudio(SLIDES[clamped]);
      setPlaying(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [last]);

  const next = useCallback(() => goTo(index + 1), [goTo, index]);
  const prev = useCallback(() => goTo(index - 1), [goTo, index]);

  // Changing slides (by any route, including auto-advance) closes any open zoom view - a zoomed
  // view of the slide that was just left behind would otherwise linger on screen.
  useEffect(() => { setZoom(null); }, [index]);

  useEffect(() => {
    const onKey = (e) => {
      if (zoom) {
        if (e.key === 'Escape') { e.preventDefault(); setZoom(null); }
        return;
      }
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'AUDIO') return;
      if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev, zoom]);

  // The main recording's own continuous timeline: every walkthrough slide's audioEnd is a
  // boundary. Reaching one always pauses; auto-advance (if on) immediately starts the next
  // slide's audio there. The very last walkthrough slide's boundary is the file's real end, left
  // to the native `ended` event below instead, so the two paths can never both fire for it.
  const onMainTimeUpdate = () => {
    const audio = mainAudioRef.current;
    if (!audio) return;
    const t = audio.currentTime;
    setMainTime(t);
    if (manualRef.current) return;

    const found = SLIDES.findIndex((s) => s.audioSource === 'walkthrough' && t >= s.audioStart && t < s.audioEnd);
    if (found === -1) return;
    if (found !== index) setIndex(found);

    const atFileEnd = Math.abs(SLIDES[found].audioEnd - walkthrough.totalDuration) < 0.05;
    if (!atFileEnd && t >= SLIDES[found].audioEnd - 0.05) {
      audio.pause();
      advanceAuto(found);
    }
  };

  // A fresh manual jump should stop blocking sync once playback has moved past that slide's
  // own range (otherwise picking slide 3 while slide 5 is playing would snap right back).
  useEffect(() => {
    manualRef.current = false;
  }, [index]);

  const playSlide = () => {
    if (!hasAudio) return;
    playSlideAudio(slide);
    setPlaying(true);
  };

  const togglePlay = () => {
    if (playing) {
      mainAudioRef.current?.pause();
      ttsAudioRef.current?.pause();
      setPlaying(false);
    } else if (hasAudio) {
      playSlideAudio(slide);
      setPlaying(true);
    }
  };

  const progressPct = !hasAudio ? 0 : slide.audioSource === 'tts'
    ? (ttsDuration ? Math.min(100, Math.max(0, (ttsTime / ttsDuration) * 100)) : 0)
    : Math.min(100, Math.max(0, ((mainTime - slide.audioStart) / (slide.audioEnd - slide.audioStart)) * 100));
  const timeLabel = slide.audioSource === 'tts'
    ? `${fmt(ttsTime)} / ${fmt(ttsDuration)}`
    : `${fmt(mainTime)} / ${fmt(walkthrough.totalDuration)}`;

  const openZoomAt = (x, y) => setZoom({ level: 2, regionIndex: null, focusX: x, focusY: y, pan: { left: 0, top: 0 } });
  const openZoomRegion = (i) => {
    const r = regions[i];
    if (!r) return;
    setZoom({ level: fitLevel(r), regionIndex: i, focusX: r.x + r.w / 2, focusY: r.y + r.h / 2, pan: { left: 0, top: 0 } });
  };

  const onStageClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    openZoomAt(x, y);
  };

  // Clicking a slide in the progress dots or thumbnail strip selects it AND starts its audio;
  // Prev/Next and the arrow keys stay pure navigation (so stepping through slides by hand doesn't
  // force sound on and off).
  const thumbs = useMemo(() => SLIDES.map((s) => (
    <button
      key={s.index}
      className={`walkthrough-thumb ${s.index - 1 === index ? 'active' : ''}`}
      onClick={() => goTo(s.index - 1, { autoplay: true })}
      aria-label={`Go to slide ${s.index}: ${s.title}`}
      aria-current={s.index - 1 === index ? 'true' : undefined}
    >
      <img src={`${MEDIA}/slides/${s.file}`} alt="" loading="lazy" />
      <span>{s.index}</span>
    </button>
  )), [index, goTo]);

  if (!slide) return null;

  return (
    <div className="page walkthrough-page">
      <header className="page-head">
        <h2>Walkthrough</h2>
        <p>
          A narrated, slide-by-slide tour of the final-project presentation for Computer Science and Global Affairs
          (CPSC 6110 / GLBL 6115): why the tracker is built the way it is, and what it found. Step through the {SLIDES.length}{' '}
          slides on their own, or press play and let the narration drive them. Click a slide to zoom in, or use its numbered
          hotspots to jump straight to a chart or table.
        </p>
      </header>

      <div className="walkthrough-grid">
        <div className="walkthrough-stage-col">
          <div className="walkthrough-stage" onClick={onStageClick}>
            <img src={`${MEDIA}/slides/${slide.file}`} alt={slide.title} />
            {showPins && regions.map((r, i) => (
              <Pin key={i} region={r} number={i + 1} onSelect={() => openZoomRegion(i)} />
            ))}
            <div className="walkthrough-stage-badges">
              <span className={`walkthrough-source-badge ${slide.audioSource}`}>{SOURCE_LABEL[slide.audioSource]}</span>
              <button
                type="button"
                className="walkthrough-stage-play"
                onClick={(e) => { e.stopPropagation(); togglePlay(); }}
                disabled={!hasAudio}
                aria-label={playing ? 'Pause slide audio' : 'Play slide audio'}
                title={hasAudio ? undefined : (slide.audioSource === 'tts' ? 'TTS narration not yet generated' : 'Not covered in the narrated audio')}
              >
                {playing ? '⏸' : '▶'}
              </button>
            </div>
          </div>

          <div className="walkthrough-nav">
            <button className="chip" onClick={prev} disabled={index === 0} aria-label="Previous slide">← Previous</button>
            <span className="walkthrough-count">Slide {slide.index} of {SLIDES.length}</span>
            <button className="chip" onClick={next} disabled={index === last} aria-label="Next slide">Next →</button>
          </div>

          {regions.length > 0 && (
            <label className="walkthrough-pin-toggle">
              <input type="checkbox" checked={showPins} onChange={(e) => setShowPins(e.target.checked)} />
              <span>Show hotspots ({regions.length})</span>
            </label>
          )}

          <div className="walkthrough-dots" role="tablist" aria-label="Slide progress">
            {SLIDES.map((s) => (
              <button
                key={s.index}
                role="tab"
                aria-selected={s.index - 1 === index}
                aria-label={`Slide ${s.index}: ${s.title}`}
                className={`walkthrough-dot ${s.index - 1 === index ? 'active' : ''}`}
                onClick={() => goTo(s.index - 1, { autoplay: true })}
              />
            ))}
          </div>

          <div className="walkthrough-thumbstrip">{thumbs}</div>
        </div>

        <div className="walkthrough-panel">
          <h3>{slide.title}</h3>
          <p className="walkthrough-description">{slide.description}</p>

          {slide.keyTakeaways?.length > 0 && (
            <section className="walkthrough-takeaways">
              <h4>Key takeaways</h4>
              <ul>
                {slide.keyTakeaways.map((t, i) => <li key={i}>{t}</li>)}
              </ul>
            </section>
          )}

          {slide.transcript ? (
            <details
              className="walkthrough-transcript"
              open={transcriptOpen}
              onToggle={(e) => setTranscriptOpen(e.target.open)}
            >
              <summary>Transcript for this slide</summary>
              <p>{slide.transcript}</p>
            </details>
          ) : slide.ttsScript ? (
            <details
              className="walkthrough-transcript"
              open={transcriptOpen}
              onToggle={(e) => setTranscriptOpen(e.target.open)}
            >
              <summary>AI voiceover script for this slide</summary>
              <p>{slide.ttsScript}</p>
            </details>
          ) : (
            <p className="walkthrough-no-audio">Appendix slide — not covered in the narrated audio.</p>
          )}
        </div>
      </div>

      <div className="walkthrough-player" role="group" aria-label="Walkthrough audio player">
        <div className="walkthrough-player-row">
          <button
            className="chip walkthrough-play-slide"
            onClick={playSlide}
            disabled={!hasAudio}
            title={hasAudio ? undefined : (slide.audioSource === 'tts' ? 'TTS narration not yet generated' : 'Not covered in the narrated audio')}
          >
            ▶ Play this slide
          </button>
          <button className="chip" onClick={togglePlay}>{playing ? '⏸ Pause' : '▶ Play'}</button>
          <label className="walkthrough-autoadvance">
            <input
              type="checkbox"
              checked={autoAdvance}
              onChange={(e) => setAutoAdvance(e.target.checked)}
            />
            <span>Auto-advance slides</span>
          </label>
          <span className="walkthrough-time">{timeLabel}</span>
        </div>

        <div className="walkthrough-slide-progress">
          <div className="walkthrough-slide-progress-fill" style={{ width: `${progressPct}%` }} />
        </div>

        {/* Headless: both elements are driven entirely by the buttons above and the dots/thumbnails,
            never shown with native controls - that avoids two separate native transport bars for
            what the viewer should experience as a single continuous audio track. */}
        <audio
          ref={mainAudioRef}
          src={`${MEDIA}/${walkthrough.audioFile}`}
          preload="metadata"
          onTimeUpdate={onMainTimeUpdate}
          onEnded={() => advanceAuto(index)}
        />
        <audio
          ref={ttsAudioRef}
          preload="none"
          onTimeUpdate={(e) => setTtsTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setTtsDuration(e.currentTarget.duration)}
          onEnded={() => advanceAuto(index)}
        />
      </div>

      {zoom && <SlideZoom slide={slide} zoom={zoom} setZoom={setZoom} showPins={showPins} onClose={() => setZoom(null)} />}
    </div>
  );
}

export default WalkthroughView;
