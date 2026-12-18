"use client";
import Link from "next/link";
import { QrScanButton } from "@/components/QrScan";
import { Mascot } from "@/components/Mascot";
import { BTS_PROJECT_ID, SPECIAL_BADGES } from "@/lib/domain/badges";
import { SpecialBadgeArt } from "@/components/SpecialBadgeArt";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { useProgress, useVisitor } from "@/lib/visitor/hooks";
import { SHEEN } from "@/lib/theme";
import { PostcardButton } from "@/components/PostcardButton";
import { useAccount } from "@/lib/visitor/account";

export function ScrapbookView() {
  const c = useCatalog();
  const s = useVisitor();
  const { specials } = useProgress();
  const { signedIn } = useAccount();
  // The branding crew's badge is a special badge (Behind the scenes), not an exhibit in the grid.
  const exhibits = c.projects.filter((p) => p.id !== BTS_PROJECT_ID);
  const collected = exhibits.filter((p) => s.collected.includes(p.id)).length;
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-[clamp(42px,7vw,68px)]">My scrapbook</h1>
        <p className="text-sm text-muted">
          {collected} of {exhibits.length} badges ·{" "}
          {signedIn ? "Saved to your account" : <Link href="/account">Sign in to keep them</Link>}
        </p>
      </div>
      <QrScanButton
        label="Scan a badge QR code"
        className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-yellow px-5 text-[15px] font-semibold sm:min-h-12 sm:text-base text-fixed-ink"
      />
      {collected > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-3" data-testid="scrapbook-postcard">
          <PostcardButton>See my postcard</PostcardButton>
          <span className="text-sm text-muted">
            Your mascots on a postcard, to send to friends or put on your story.
          </span>
        </div>
      )}
      <div className="mt-4 mb-7 grid gap-3.5 md:grid-cols-3">
        {SPECIAL_BADGES.map((b) => {
          const got = specials.includes(b.id);
          return (
            <div
              key={b.id}
              className={`flex items-center gap-3.5 rounded-card p-[18px] ${got ? "bg-blue text-on-blue" : "bg-panel"}`}
            >
              <SpecialBadgeArt id={b.id} got={got} />
              <div>
                <h3 className="text-[21px] font-semibold uppercase">{b.name}</h3>
                <p className="text-sm">{b.description}</p>
                <p className="text-sm font-semibold">{got ? "Unlocked" : "Locked"}</p>
              </div>
            </div>
          );
        })}
      </div>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3.5">
        {exhibits.map((p) => {
          const got = s.collected.includes(p.id);
          return (
            <li key={p.id}>
              <Link
                href={`/projects/${p.n}`}
                className="block rounded-card bg-panel p-3 text-center text-ink no-underline"
              >
                <div
                  className="mx-auto mb-2 size-28 rounded-full p-[5px]"
                  style={{
                    background: got ? SHEEN : "var(--line)",
                  }}
                >
                  <div
                    className={`grid size-full place-items-center overflow-hidden rounded-full bg-bg ${got ? "" : "opacity-35 grayscale"}`}
                  >
                    <Mascot project={p} size={92} />
                  </div>
                </div>
                <b className="block text-sm leading-tight">{p.title}</b>
                <span className="text-[13px] text-muted">
                  {got ? "Collected" : s.picks.includes(p.id) ? "In your plan" : c.buildingName(p.buildingId)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
