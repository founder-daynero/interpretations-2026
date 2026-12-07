/* eslint-disable @next/next/no-img-element -- small static brand files; next/image adds nothing here */
/**
 * The Interpretations 2026 logo and the SMI institute logo, as supplied in the Visual Identity
 * Guidelines. The logo is artwork, never retyped: don't stretch, recolour, fade or add shadows to it.
 *
 * - "auto" swaps with the colour scheme: black 2026 block on light pages, white 2026 block on dark.
 * - "dark" is for black or coloured panels that stay dark in both schemes (the welcome screens).
 */
export function Logo({
  className = "",
  tone = "auto",
  priority = false,
}: {
  className?: string;
  tone?: "auto" | "dark" | "light";
  priority?: boolean;
}) {
  // Both files are 1000 × 458.
  const common = { width: 1000, height: 458, fetchPriority: priority ? ("high" as const) : undefined };
  if (tone === "dark")
    return (
      <img src="/brand/logo-on-dark.png" alt="Interpretations 2026" className={`h-auto ${className}`} {...common} />
    );
  if (tone === "light")
    return (
      <img src="/brand/logo-on-light.png" alt="Interpretations 2026" className={`h-auto ${className}`} {...common} />
    );
  return (
    <>
      <img
        src="/brand/logo-on-light.png"
        alt="Interpretations 2026"
        className={`logo-light h-auto ${className}`}
        {...common}
      />
      <img src="/brand/logo-on-dark.png" alt="" aria-hidden className={`logo-dark h-auto ${className}`} {...common} />
    </>
  );
}

/**
 * Srishti Manipal Institute logo. The guidelines keep it on white, so instead of a bare white box it sits
 * in a white card with the brand's corner radius and a yellow edge, echoing the logo's offset blocks.
 * The artwork has its white made transparent (smi-logo-clear.png) so the card's padding sets the space.
 */
export function SmiLogo({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-stretch overflow-hidden rounded-card border border-[#e4e4dc] bg-white shadow-[0_2px_10px_#0000000d] ${className}`}
    >
      <i aria-hidden className="block w-1.5 flex-none bg-yellow" />
      <span className="block min-w-0 flex-1 px-4 py-3">
        <img
          src="/brand/smi-logo-clear.png"
          alt="Srishti Manipal Institute of Art, Design and Technology, Bengaluru"
          width={750}
          height={140}
          className="block h-auto w-full"
        />
      </span>
    </span>
  );
}
