"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A guest review photo that removes itself when the file can't be loaded
 * (e.g. an upload lost in a redeploy) instead of leaving a broken-image icon.
 * Uses a plain <img>: a missing file would otherwise come back from the Next
 * image optimizer as a 400, and the error can fire before hydration, so the
 * ref check below also catches images that already failed.
 */
export function ReviewPhoto({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, []);

  if (failed) return null;
  return (
    <span className="relative block size-24 shrink-0 overflow-hidden rounded-2xl">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={ref}
        src={src}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className="size-full object-cover"
      />
    </span>
  );
}
