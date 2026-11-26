import { preload } from "react-dom";

const KNOWN = new Set(["ai", "hackathon", "design", "career", "mobile", "data", "security", "networking"]);
const WIDTHS = [480, 960, 1440];

interface Props {
  cover: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}

/** Responsive artwork: AVIF → WebP via <picture>, three widths, lazy unless it is the LCP image. Decorative. */
export function EventCover({ cover, sizes, priority = false, className }: Props) {
  const name = KNOWN.has(cover) ? cover : "networking";
  const srcset = (ext: string) => WIDTHS.map((w) => `/covers/${name}-${w}.${ext} ${w}w`).join(", ");
  if (priority) {
    // LCP image: hint it from <head> so the browser fetches it before parsing the body and running scripts.
    preload(`/covers/${name}-960.avif`, { as: "image", type: "image/avif", imageSrcSet: srcset("avif"), imageSizes: sizes, fetchPriority: "high" });
  }
  return (
    <picture className={className}>
      <source type="image/avif" srcSet={srcset("avif")} sizes={sizes} />
      <source type="image/webp" srcSet={srcset("webp")} sizes={sizes} />
      {/* hand-built <picture> with pre-generated AVIF/WebP sets instead of next/image */}
      <img
        src={`/covers/${name}-960.webp`}
        alt=""
        width={1600}
        height={900}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding={priority ? "sync" : "async"}
      />
    </picture>
  );
}
