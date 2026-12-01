'use client';

import { useEffect, useRef, useState } from 'react';

export default function OptimizedVideoBackground() {
  const [showVideo, setShowVideo] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const playback = window.matchMedia('(min-width: 768px) and (prefers-reduced-motion: no-preference)');
    const connection = (navigator as Navigator & { connection?: EventTarget & { effectiveType?: string; saveData?: boolean } }).connection;
    let timer: ReturnType<typeof setTimeout>;
    const update = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        setShowVideo(playback.matches && !connection?.saveData && (!connection?.effectiveType || connection.effectiveType === '4g'));
      }, playback.matches ? 500 : 0);
    };
    update();
    playback.addEventListener('change', update);
    connection?.addEventListener('change', update);
    return () => {
      clearTimeout(timer);
      playback.removeEventListener('change', update);
      connection?.removeEventListener('change', update);
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!showVideo || !video || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) void video.play().catch(() => {});
      else video.pause();
    });
    observer.observe(video);
    return () => observer.disconnect();
  }, [showVideo]);

  return (
    <div
      className="relative aspect-video w-full max-w-3xl overflow-hidden rounded-xl bg-[#09131F] bg-contain bg-center bg-no-repeat lg:justify-self-end"
      style={{ backgroundImage: 'url(/images/market-data-hero.webp)' }}
      aria-hidden="true"
    >
      {showVideo && (
        <video
          ref={videoRef}
          poster="/images/market-data-hero.webp"
          loop
          muted
          playsInline
          preload="metadata"
          className="absolute inset-0 size-full object-contain"
          onError={() => setShowVideo(false)}
        >
          <source src="/videos/market-data-hero.webm" type="video/webm" />
          <source src="/videos/market-data-hero.mp4" type="video/mp4" />
        </video>
      )}
    </div>
  );
}
