"use client";
import { useRef, useState } from "react";
export default function Film() {
  const v = useRef<HTMLVideoElement>(null), [src, setSrc] = useState("");
  const play = (s: string) => { setSrc(s); requestAnimationFrame(() => { v.current?.load(); v.current?.play().catch(() => {}); v.current?.focus(); }); };
  return (
    <section className="film" id="film" aria-label="The film">
      <div className="film-pic"><video ref={v} src={src || undefined} poster="/film/poster.jpg" preload="none" controls={!!src} playsInline tabIndex={-1} aria-label="Open Your Eyes, the film" />
      {!src && <button className="film-play" onClick={() => play("/film/open-your-eyes.mp4")}><svg width="30" height="34" viewBox="0 0 30 34" aria-hidden><path d="M0 0l30 17L0 34z" fill="currentColor" /></svg><span><b>Watch the film</b>Open Your Eyes, 5 minutes, 29 MB</span></button>}</div>
      <p className="film-more">{src !== "/film/open-your-eyes-low.mp4" && <button className="link" onClick={() => play("/film/open-your-eyes-low.mp4")}>Low data version, 11 MB</button>}<a href="/film/">Read the film in words</a></p>
    </section>
  );
}
