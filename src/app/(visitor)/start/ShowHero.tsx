"use client";
import type { CSSProperties } from "react";
import type { Exhibition } from "@/lib/domain/exhibitions";

/**
 * The show's type logo, as the branding team's files draw it: the name in lower case Abolition twice,
 * white below a slanted cut and yellow above it, the yellow half lifted as on the Interim artboard. Built from
 * live text rather than the SVG so it stays sharp and uses the site's own font.
 */
export function ShowWordmark({ show, className = "" }: { show: Exhibition; className?: string }) {
  // Sized to the name, so a long one like Intersections still fits across a phone.
  const fontSize = `min(180px, 24vw, calc((100vw - 40px) / ${(show.name.length * 0.34).toFixed(2)}))`;
  // A slanted cut, falling left to right as in the logo files, set lower so the yellow half reads as on the poster.
  const below = "polygon(0 62%, 100% 48%, 100% 100%, 0 100%)";
  const above = "polygon(0 0, 100% 0, 100% 48.2%, 0 62.2%)";
  const word = show.name.toLowerCase();
  return (
    <span className={`relative inline-block font-display leading-[0.9] normal-case ${className}`} style={{ fontSize }}>
      <span className="sr-only">{show.name}</span>
      <span aria-hidden className="block text-white" style={{ clipPath: below }}>
        {word}
      </span>
      <span
        aria-hidden
        className="absolute inset-0 block text-yellow"
        style={{ clipPath: above, transform: "translate(0.03em, -0.05em)" }}
      >
        {word}
      </span>
    </span>
  );
}

/**
 * The top of a show's screen, after its poster: the line or pattern texture and the theme lettering on
 * the show colour, fading into the flat colour below so the concept note reads on plain ground.
 */
export function ShowHeroArt({ show }: { show: Exhibition }) {
  const h = show.hero;
  // Ends well above the concept note, so the lines are gone by the time the text starts.
  const fade = "linear-gradient(to bottom, #000 40%, rgba(0,0,0,0.55) 70%, transparent 96%)";
  const masked: CSSProperties = { maskImage: fade, WebkitMaskImage: fade };
  /** A one-colour layer: the file is used as a mask and painted in the given colour. */
  const painted = (src: string, color: string, size: string, position: string): CSSProperties => ({
    background: color,
    maskImage: `url(${src})`,
    WebkitMaskImage: `url(${src})`,
    maskSize: size,
    WebkitMaskSize: size,
    maskPosition: position,
    WebkitMaskPosition: position,
    maskRepeat: "no-repeat",
    WebkitMaskRepeat: "no-repeat",
  });
  const letters: CSSProperties = h.letters_color
    ? painted(h.letters, h.letters_color, "100% auto", "top center")
    : {
        backgroundImage: `url(${h.letters})`,
        backgroundSize: "100% auto",
        backgroundPosition: "top center",
        backgroundRepeat: "no-repeat",
      };
  const pattern: CSSProperties = h.pattern_color
    ? painted(h.pattern, h.pattern_color, "cover", "center")
    : { backgroundImage: `url(${h.pattern})`, backgroundSize: "cover", backgroundPosition: "center" };
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[60svh] overflow-hidden" style={masked}>
      {/* The theme lettering edge to edge, as on the poster, with the line texture running over it. */}
      <span
        className="absolute inset-x-[3%] top-[2%] bottom-0 mx-auto max-w-[720px]"
        style={{ ...letters, mixBlendMode: h.letters_blend, opacity: h.letters_opacity }}
      />
      <span
        className="lines-drift absolute -inset-[8%]"
        style={{ ...pattern, mixBlendMode: h.pattern_blend, opacity: h.pattern_opacity }}
      />
    </div>
  );
}

/** The first whole sentences of the note, about two lines' worth, so the preview never stops mid-sentence. */
export function notePreview(text: string, max = 150): { preview: string; more: boolean } {
  const sentences = text.match(/[^.!?]+[.!?]+["’”)]*\s*/g) ?? [text];
  let preview = "";
  for (const s of sentences) {
    if (preview && (preview + s).length > max) break;
    preview += s;
  }
  preview = preview.trim();
  return { preview, more: preview.length < text.trim().length };
}
