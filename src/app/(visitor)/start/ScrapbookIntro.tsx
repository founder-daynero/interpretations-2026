"use client";
import { Mascot } from "@/components/Mascot";
import { Frame, Title, textBtn } from "@/components/OnboardingParts";
import { Button } from "@/components/ui";
import { useCatalog } from "@/lib/visitor/catalog-context";

/**
 * The student's second welcome page: what the digital scrapbook is, with a few of the mascots to
 * collect, then yes (badges on) or no thanks (the plain guide). Either way the next step is interests.
 */
export function ScrapbookIntro({ onBack, onChoose }: { onBack: () => void; onChoose: (on: boolean) => void }) {
  const c = useCatalog();
  // A spread of mascots, one from every seventh project, so the row shows different colours.
  const shown = c.projects.filter((_, i) => i % 7 === 0).slice(0, 5);
  return (
    <Frame label="Your scrapbook" onBack={onBack}>
      <div data-testid="scrapbook-intro">
        <Title lead="Your digital" word="scrapbook." />
        <ul className="mt-6 flex gap-2 overflow-hidden" aria-hidden>
          {shown.map((p, i) => (
            <li
              key={p.id}
              className="tile-in grid size-[72px] flex-none place-items-center rounded-full bg-panel"
              style={{ animationDelay: `${i * 70}ms` }}
            >
              <Mascot project={p} size={60} />
            </li>
          ))}
        </ul>
        <ol className="mt-6 grid max-w-[460px] gap-3 text-[16px]">
          <li className="flex gap-3">
            <b className="grid size-7 flex-none place-items-center rounded-full bg-yellow text-fixed-ink">1</b>
            Every project has a mascot at the back of the room.
          </li>
          <li className="flex gap-3">
            <b className="grid size-7 flex-none place-items-center rounded-full bg-yellow text-fixed-ink">2</b>
            Tap your phone on it, or scan its code, and the mascot sticks into your scrapbook.
          </li>
          <li className="flex gap-3">
            <b className="grid size-7 flex-none place-items-center rounded-full bg-yellow text-fixed-ink">3</b>
            Fill it up to unlock special badges. Sign in to keep it on any phone.
          </li>
        </ol>
        <div className="mt-8 flex max-w-[460px] flex-col gap-2">
          <Button onClick={() => onChoose(true)}>Start my scrapbook</Button>
          <button className={`${textBtn} self-center`} onClick={() => onChoose(false)}>
            No thanks, just the guide
          </button>
        </div>
      </div>
    </Frame>
  );
}
