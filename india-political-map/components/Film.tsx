"use client";
import { useRef, useState } from "react";
export default function Film() {
  const v = useRef<HTMLVideoElement>(null), [on, setOn] = useState(false);
  return (
    <section className="film" aria-label="The film">
      <video ref={v} src="/film/open-your-eyes.mp4" poster="/film/poster.jpg" preload="none" controls={on} playsInline onEnded={() => setOn(false)} />
      {!on && <button onClick={() => { setOn(true); v.current?.play(); }}><svg width="30" height="34" viewBox="0 0 30 34" aria-hidden><path d="M0 0l30 17L0 34z" fill="currentColor" /></svg><span><b>Watch the film</b>Open Your Eyes, 5 minutes, 29 MB</span></button>}
    </section>
  );
}
