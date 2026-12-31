import { useEffect, useRef } from "react";

// Fetches images before they are shown, so they are there at once when they are.
export function usePreloadedImages(urls: string[]): void {
  // Held on to, or the browser may drop them again.
  const images = useRef(new Map<string, HTMLImageElement>());
  const key = JSON.stringify(urls);

  useEffect(() => {
    for (const url of JSON.parse(key) as string[]) {
      if (!url || images.current.has(url)) continue;
      const image = new Image();
      image.src = url;
      images.current.set(url, image);
    }
  }, [key]);
}
