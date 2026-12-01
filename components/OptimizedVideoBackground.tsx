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
    <div className="absolute inset-0 -z-20 bg-cover bg-center" style={{ backgroundImage: 'url(/images/video-poster.jpg)' }} aria-hidden="true">
      {showVideo && (
        <video ref={videoRef} loop muted playsInline preload="metadata" className="h-full w-full object-cover" onError={() => setShowVideo(false)}>
          <source src="/videos/Create_a_premium_bit_pixel_a.mp4" type="video/mp4" />
        </video>
      )}
    </div>
  );
}
