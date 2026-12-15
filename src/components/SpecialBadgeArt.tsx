import type { SpecialBadgeId } from "@/lib/domain/badges";
import { ACCENTS, BRAND } from "@/lib/theme";

/**
 * The three special badges, drawn as round stickers. Locked ones are a dashed outline of the same
 * drawing, so a visitor can see what they are working towards.
 */
export function SpecialBadgeArt({
  id,
  got,
  className = "size-16",
}: {
  id: SpecialBadgeId;
  got: boolean;
  className?: string;
}) {
  const ink = got ? BRAND.black : "currentColor";
  const fill = got ? FILLS[id] : "none";
  return (
    <svg viewBox="0 0 64 64" className={`flex-none ${className}`} aria-hidden>
      <circle
        cx="32"
        cy="32"
        r="29"
        fill={fill}
        stroke={ink}
        strokeWidth={3}
        strokeDasharray={got ? undefined : "5 5"}
      />
      <g
        fill="none"
        stroke={ink}
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={got ? 1 : 0.55}
      >
        {id === "journey" && (
          <>
            {/* A winding route of stops that ends at a flag. */}
            <path d="M15 46c6 0 7-8 13-8s5 8 11 8" strokeDasharray="1 5" />
            <circle cx="15" cy="46" r="2.6" fill={ink} />
            <path d="M43 46V17" />
            <path d="M43 18h11l-3.5 5 3.5 5H43" fill={got ? ACCENTS.pink : "none"} />
          </>
        )}
        {id === "all" && (
          <>
            {/* A star with a full ring of dots: every project. */}
            <path
              d="M32 18l4.1 8.6 9.4 1.2-6.9 6.5 1.8 9.3L32 39l-8.4 4.6 1.8-9.3-6.9-6.5 9.4-1.2z"
              fill={got ? BRAND.yellow : "none"}
            />
            {Array.from({ length: 12 }, (_, i) => {
              const a = (i / 12) * Math.PI * 2;
              return (
                <circle
                  key={i}
                  cx={32 + Math.cos(a) * 22}
                  cy={31 + Math.sin(a) * 22}
                  r="1.4"
                  fill={ink}
                  stroke="none"
                />
              );
            })}
          </>
        )}
        {id === "bts" && (
          <>
            {/* A clapperboard: behind the scenes with the branding crew. */}
            <rect x="17" y="29" width="30" height="18" rx="2" fill={got ? BRAND.yellow : "none"} />
            <path d="M17 29l28-8.5 1.5 5L18.6 34" />
            <path d="M24 26.9l4 5M33 24.2l4 5M42 21.5l3 4" />
            <text
              x="32"
              y="42.5"
              textAnchor="middle"
              fontSize="9"
              fontWeight="700"
              fill={ink}
              stroke="none"
              fontFamily="var(--font-condensed), sans-serif"
            >
              BTS
            </text>
          </>
        )}
      </g>
    </svg>
  );
}

const FILLS: Record<SpecialBadgeId, string> = {
  journey: BRAND.yellow,
  all: ACCENTS.pink,
  bts: ACCENTS.cyan,
};
