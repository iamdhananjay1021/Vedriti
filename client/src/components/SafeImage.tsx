"use client";

import { useEffect, useRef, useState } from "react";

export function SafeImage({ src, fallback, alt, className }: { src?: string; fallback: string; alt: string; className?: string }) {
  const [broken, setBroken] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setBroken(true);
  }, []);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img ref={ref} src={!src || broken ? fallback : src} alt={alt} className={className} loading="lazy" onError={() => setBroken(true)} />
  );
}
