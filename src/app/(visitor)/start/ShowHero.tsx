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
  // The cut runs from 55% of the height on the left to 42% on the right in all three logo files.
  const below = "polygon(0 55.5%, 100% 41.6%, 100% 100%, 0 100%)";
  const above = "polygon(0 0, 100% 0, 100% 41.8%, 0 55.5%)";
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
        style={{ clipPath: above, transform: "translate(0.03em, -0.09em)" }}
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
  const fade = "linear-gradient(to bottom, #000 62%, transparent 100%)";
  const masked: CSSProperties = { maskImage: fade, WebkitMaskImage: fade };
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[78svh] overflow-hidden" style={masked}>
      <span
        className="lines-drift absolute -inset-[8%] bg-cover bg-center"
        style={{
          backgroundImage: `url(${show.hero.pattern})`,
          mixBlendMode: show.hero.pattern_blend,
          opacity: show.hero.pattern_opacity,
        }}
      />
      <span
        className="absolute inset-x-[6%] top-[3%] bottom-[2%] bg-contain bg-top bg-no-repeat md:inset-x-[18%]"
        style={{
          backgroundImage: `url(${show.hero.letters})`,
          mixBlendMode: show.hero.letters_blend,
          opacity: show.hero.letters_opacity,
        }}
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
