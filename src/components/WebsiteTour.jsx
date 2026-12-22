import { useEffect, useRef } from 'react';
import { APP_VERSION } from '../version';

const MEDIA = `${import.meta.env.BASE_URL}media/website-tour`;
// The files keep their names when the tour is rebuilt, so the site version goes in the address:
// a browser that cached part of an older video then fetches the new one instead of mixing the two.
const V = `?v=${APP_VERSION}`;
// Opening a pop-up rebuilds the Map page, so the tour keeps its place (and a viewer's pause) here.
const memory = { time: 0, viewerPaused: false };

// The narrated tour under the maps (built by tools/walkthrough-video). It plays, muted, while
// at least half of it is on screen, and pauses and mutes again when scrolled away; it resumes
// on the way back. It also waits while a state, country or race pop-up is open. A pause the
// viewer makes is never undone, and it does not start by itself for viewers who ask their
// system for reduced motion.
export default function WebsiteTour({ hold = false }) {
  const ref = useRef(null);
  const state = useRef({ visible: false, hold, viewerPaused: false, ours: null, reduceMotion: false });

  const update = () => {
    const video = ref.current;
    const s = state.current;
    if (!video) return;
    const play = s.visible && !s.hold && !s.viewerPaused && !s.reduceMotion && !video.ended;
    if (play && video.paused) {
      s.ours = 'play';
      video.play().catch(() => { s.ours = null; });
    } else if (!play && !video.paused) {
      s.ours = 'pause';
      video.pause();
    }
    if (!s.visible) video.muted = true;
  };

  useEffect(() => {
    const video = ref.current;
    const s = state.current;
    if (!video || typeof IntersectionObserver === 'undefined') return undefined;
    s.reduceMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    video.muted = true; // browsers only start video by themselves when it is muted
    s.viewerPaused = memory.viewerPaused;
    let pending = memory.time > 0;
    const seek = () => { video.currentTime = memory.time; pending = false; };
    if (pending && video.readyState >= 1) seek();
    else if (pending) video.addEventListener('loadedmetadata', seek, { once: true });
    // Tell this component's own play and pause calls apart from the viewer's clicks.
    const onPlay = () => { if (s.ours === 'play') s.ours = null; else s.viewerPaused = false; };
    const onPause = () => { if (s.ours === 'pause') s.ours = null; else if (!video.ended) s.viewerPaused = true; };
    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
    const observer = new IntersectionObserver(([entry]) => {
      s.visible = entry.intersectionRatio >= 0.5;
      update();
    }, { threshold: [0, 0.5] });
    observer.observe(video);
    return () => {
      // Keep the remembered place if this mount never got to restore it.
      if (pending) video.removeEventListener('loadedmetadata', seek);
      else {
        memory.time = video.currentTime;
        memory.viewerPaused = s.viewerPaused;
      }
      observer.disconnect();
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
    };
  }, []);

  useEffect(() => {
    state.current.hold = hold;
    update();
  }, [hold]);

  return (
    <section className="map-panel tour-panel" aria-labelledby="website-tour-title">
      <div className="panel-head">
        <h2 id="website-tour-title">Website Tour</h2>
      </div>
      <p className="panel-note" id="website-tour-note">
        A narrated walkthrough of each page and what its data shows, from the map to the Ask chat box. It plays without sound
        while it is on screen and pauses when you scroll past. Use the player for sound or captions.
      </p>
      <video
        ref={ref}
        className="tour-video"
        controls
        muted
        playsInline
        preload="metadata"
        poster={`${MEDIA}-poster.jpg${V}`}
        aria-describedby="website-tour-note"
      >
        <source src={`${MEDIA}.mp4${V}`} type="video/mp4" />
        <track kind="captions" src={`${MEDIA}.vtt${V}`} srcLang="en" label="English" />
        <a href={`${MEDIA}.mp4${V}`}>Download the Website Tour video</a>
      </video>
    </section>
  );
}
