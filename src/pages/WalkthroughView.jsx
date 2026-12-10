import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import walkthrough from '../data/walkthrough.json';
import '../styles/Walkthrough.css';

const MEDIA = `${import.meta.env.BASE_URL}walkthrough`;
const SLIDES = walkthrough.slides;

const fmt = (s) => {
  if (!Number.isFinite(s)) return '0:00';
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
};

// A slideshow of the GLBL 6115 / CPSC 6110 final-project walkthrough, synced to its narration
// audio: step through slides on their own, or press play and let the audio drive the slide that's
// showing. Every description and takeaway on the right is grounded in what the narrator says.
function WalkthroughView() {
  const [index, setIndex] = useState(0);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const audioRef = useRef(null);
  // A slide the viewer picked by hand (dot, thumbnail, arrow key) should not be immediately
  // overridden by the next timeupdate tick while audio keeps playing through an earlier range.
  const manualRef = useRef(false);
  const clipEndRef = useRef(null);

  const slide = SLIDES[index];
  const last = SLIDES.length - 1;

  const goTo = useCallback((i) => {
    const clamped = Math.max(0, Math.min(last, i));
    manualRef.current = true;
    clipEndRef.current = null;
    setIndex(clamped);
  }, [last]);

  const next = useCallback(() => goTo(index + 1), [goTo, index]);
  const prev = useCallback(() => goTo(index - 1), [goTo, index]);

  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'AUDIO') return;
      if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev]);

  // Continuous playback sync: while playing straight through (not clipped to one slide), move
  // the active slide forward as soon as currentTime crosses into the next slide's range.
  const onTimeUpdate = () => {
    const audio = audioRef.current;
    if (!audio) return;
    const t = audio.currentTime;
    setCurrentTime(t);

    if (clipEndRef.current != null && t >= clipEndRef.current) {
      audio.pause();
      clipEndRef.current = null;
      return;
    }
    if (!autoAdvance || manualRef.current) return;
    const found = SLIDES.findIndex((s) => t >= s.audioStart && t < s.audioEnd);
    if (found !== -1 && found !== index) setIndex(found);
  };

  // A fresh manual jump should stop blocking sync once playback has moved past that slide's
  // own range (otherwise picking slide 3 while slide 5 is playing would snap right back).
  useEffect(() => {
    manualRef.current = false;
  }, [index]);

  const hasAudio = slide.audioEnd > slide.audioStart;

  const playSlide = () => {
    const audio = audioRef.current;
    if (!audio || !hasAudio) return;
    manualRef.current = false;
    clipEndRef.current = slide.audioEnd;
    audio.currentTime = slide.audioStart;
    audio.play();
  };

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      clipEndRef.current = null;
      audio.play();
    } else {
      audio.pause();
    }
  };

  const progressPct = slide && hasAudio ? Math.min(100, Math.max(0,
    ((currentTime - slide.audioStart) / (slide.audioEnd - slide.audioStart)) * 100)) : 0;

  const thumbs = useMemo(() => SLIDES.map((s) => (
    <button
      key={s.index}
      className={`walkthrough-thumb ${s.index - 1 === index ? 'active' : ''}`}
      onClick={() => goTo(s.index - 1)}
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
          slides on their own, or press play and let the narration drive them.
        </p>
      </header>

      <div className="walkthrough-grid">
        <div className="walkthrough-stage-col">
          <div className="walkthrough-stage">
            <img src={`${MEDIA}/slides/${slide.file}`} alt={slide.title} />
          </div>

          <div className="walkthrough-nav">
            <button className="chip" onClick={prev} disabled={index === 0} aria-label="Previous slide">← Previous</button>
            <span className="walkthrough-count">Slide {slide.index} of {SLIDES.length}</span>
            <button className="chip" onClick={next} disabled={index === last} aria-label="Next slide">Next →</button>
          </div>

          <div className="walkthrough-dots" role="tablist" aria-label="Slide progress">
            {SLIDES.map((s) => (
              <button
                key={s.index}
                role="tab"
                aria-selected={s.index - 1 === index}
                aria-label={`Slide ${s.index}: ${s.title}`}
                className={`walkthrough-dot ${s.index - 1 === index ? 'active' : ''}`}
                onClick={() => goTo(s.index - 1)}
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
            title={hasAudio ? undefined : 'Not covered in the narrated audio'}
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
          <span className="walkthrough-time">{fmt(currentTime)} / {fmt(walkthrough.totalDuration)}</span>
        </div>

        <div className="walkthrough-slide-progress">
          <div className="walkthrough-slide-progress-fill" style={{ width: `${progressPct}%` }} />
        </div>

        <audio
          ref={audioRef}
          src={`${MEDIA}/${walkthrough.audioFile}`}
          controls
          preload="metadata"
          onTimeUpdate={onTimeUpdate}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => { setPlaying(false); clipEndRef.current = null; }}
        />
      </div>
    </div>
  );
}

export default WalkthroughView;
