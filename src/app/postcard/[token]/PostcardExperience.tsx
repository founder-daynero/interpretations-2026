"use client";
/* eslint-disable @next/next/no-img-element -- generated postcard images and small mascot files */
import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { POSTCARD_COPY as T } from "@/lib/copy";
import { ACCENTS, BRAND } from "@/lib/theme";
import { copyText, downloadBlob, fetchBlob, shareNative } from "@/lib/share";
import type { PostcardData } from "@/lib/postcard/types";

const CARD_FILE = "interpretations-2026-postcard.png";
const STORY_FILE = "interpretations-2026-story.png";

/**
 * The postcard as something to play with: it arrives in an envelope that opens on a tap (with confetti),
 * the card flips over to a handwritten note of the journey, each mascot on the sash wiggles and says which
 * project it is from, and the share bar sends the postcard, or a story-sized picture, anywhere.
 */
export function PostcardExperience({ postcard }: { postcard: PostcardData }) {
  const { token, badges, stops } = postcard;
  // The postcard grows as the visitor sees more, so the picture's address changes with it (no stale copies).
  const card = `/postcard/${token}/card?v=${stops.length}-${postcard.collected}`;
  const shareText = T.shareText(stops.length, postcard.exhibition);
  const story = `${card}&format=story`;
  const [stage, setStage] = useState<"closed" | "opening" | "open">("closed");
  const open = stage === "open";
  const [flipped, setFlipped] = useState(false);
  const [burst, setBurst] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [wiggle, setWiggle] = useState<{ n: number; key: number } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [files, setFiles] = useState<{ card: File | null; story: File | null }>({ card: null, story: null });
  const sash = useRef<HTMLDivElement>(null);

  // Made ready up front so the share sheet opens on the first tap (Safari needs the file in hand).
  useEffect(() => {
    let live = true;
    const toFile = (b: Blob | null, name: string) => (b ? new File([b], name, { type: b.type || "image/png" }) : null);
    void Promise.all([fetchBlob(card), fetchBlob(story)]).then(
      ([a, b]) => live && setFiles({ card: toFile(a, CARD_FILE), story: toFile(b, STORY_FILE) }),
    );
    return () => {
      live = false;
    };
  }, [card, story]);

  // A link to #badge-<n> opens the envelope and says hi from that mascot.
  useEffect(() => {
    const n = Number(/^#badge-(\d+)$/.exec(location.hash)?.[1]);
    if (!n || !badges.some((b) => b.n === n)) return;
    const t = setTimeout(() => {
      setStage("open");
      setPicked(n);
      setWiggle((w) => ({ n, key: (w?.key ?? 0) + 1 }));
      sash.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 400);
    return () => clearTimeout(t);
  }, [badges]);

  const openEnvelope = () => {
    if (stage !== "closed") return;
    setStage("opening");
    setBurst((b) => b + 1);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => setStage("open"), reduced ? 0 : 650);
  };
  const hello = (n: number) => {
    setPicked((p) => (p === n ? null : n));
    setWiggle((w) => ({ n, key: (w?.key ?? 0) + 1 }));
  };

  const link = () => location.href.split("#")[0];
  const say = (m: string) => setMsg(m);
  const download = (f: File | null, src: string, name: string) => {
    if (f) downloadBlob(f, name);
    else window.open(src, "_blank", "noopener");
  };
  const sharePostcard = async () => {
    const r = await shareNative({
      file: files.card,
      text: shareText,
      url: link(),
      title: "My Interpretations postcard",
    });
    if (r === "shared") say("Sent! Thanks for spreading the word.");
    else if (r === "unsupported") {
      download(files.card, card, CARD_FILE);
      say((await copyText(link())) ? "Postcard saved and link copied." : "Postcard saved.");
    }
  };
  const shareStory = async () => {
    const r = await shareNative({
      file: files.story,
      text: shareText,
      url: link(),
      title: "My Interpretations story",
    });
    if (r === "shared") say("Off it goes to your story!");
    else if (r === "unsupported") {
      download(files.story, story, STORY_FILE);
      say("Story picture saved. Add it to your story from your photos.");
    }
  };
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(shareText)}%20`;
  const picked_ = badges.find((b) => b.n === picked);
  const met = useMemo(() => new Set(stops.filter((st) => st.collected).map((st) => st.n)), [stops]);

  return (
    <div className="grid gap-8">
      <Confetti key={burst} on={burst > 0} />

      {/* The envelope: a tap folds the flap back, then the postcard comes out. */}
      {!open && (
        <div
          className={`relative mx-auto w-full max-w-[560px] ${stage === "opening" ? "pc-open" : ""}`}
          style={{ perspective: 1200 }}
        >
          <button
            onClick={openEnvelope}
            className="relative block aspect-[7/5] w-full cursor-pointer"
            aria-label="Open your postcard"
            data-testid="envelope"
          >
            <Envelope />
            {stage === "closed" && (
              <span className="pc-bob absolute bottom-[12%] left-1/2 -translate-x-1/2 rounded-full border-2 border-black bg-white px-4 py-2 text-[15px] font-bold whitespace-nowrap text-black shadow-[4px_4px_0_#000]">
                Tap to open ✨
              </span>
            )}
          </button>
        </div>
      )}

      {open && (
        <section aria-label="Your postcard" className="grid gap-3" data-testid="postcard-open">
          {/* The card flips over to the note on the back. */}
          <button
            className="mx-auto block w-full max-w-[560px] cursor-pointer"
            style={{ perspective: 1600 }}
            onClick={() => setFlipped((f) => !f)}
            aria-label={flipped ? "Turn the postcard back over" : "Turn the postcard over to read the back"}
            aria-pressed={flipped}
            data-testid="flip-card"
          >
            <div className={`pc-flip relative aspect-[4/5] w-full ${flipped ? "pc-flipped" : ""}`}>
              <img
                src={card}
                width={1200}
                height={1500}
                alt={`Postcard of ${stops.length} projects seen, with their mascots`}
                className="pc-face absolute inset-0 h-full w-full rounded-[22px] border-[3px] border-black object-cover shadow-[8px_8px_0_#000]"
              />
              <NoteBack postcard={postcard} />
            </div>
          </button>
          <p className="text-center text-[15px] font-semibold">
            {flipped ? "Tap to turn it back" : "Tap the card to flip it over 🔄"}
          </p>
        </section>
      )}

      {/* The sash: every mascot says hi when tapped. */}
      {badges.length > 0 && (
        <section
          aria-label="Your mascots"
          ref={sash}
          className="rounded-[28px] border-[3px] border-black bg-[#fff9d6] p-5 text-black"
        >
          <h2 className="text-center font-display text-[32px] leading-none uppercase">Say hi to your crew</h2>
          <p className="mt-1 text-center text-[15px]">
            One for every project you saw. A pink star means you met them in person. Tap a mascot.
          </p>
          <ul className="mt-5 flex flex-wrap justify-center gap-4">
            {badges.map((b, i) => (
              <li key={b.n} id={`badge-${b.n}`} className="relative">
                <button
                  onClick={() => hello(b.n)}
                  aria-label={`Project ${b.n}: ${b.title}${met.has(b.n) ? ", badge collected" : ""}`}
                  aria-pressed={picked === b.n}
                  className="block rounded-full"
                  data-testid="mascot"
                >
                  <span
                    key={wiggle?.n === b.n ? wiggle.key : undefined}
                    className={`grid size-[84px] place-items-center rounded-full border-[3px] border-black bg-white ${wiggle?.n === b.n ? "pc-wiggle" : ""}`}
                    style={{
                      rotate: `${[-6, 5, -3, 7, -5, 4][i % 6]}deg`,
                      boxShadow: `4px 4px 0 ${picked === b.n ? ACCENTS.pink : "#000"}`,
                    }}
                  >
                    <img src={b.image} alt="" width={64} height={64} className="size-16 object-contain" />
                  </span>
                  {met.has(b.n) && (
                    <span
                      aria-hidden
                      className="absolute -top-1 -right-1 grid size-7 place-items-center rounded-full border-2 border-black text-[14px] text-white"
                      style={{ background: ACCENTS.pink }}
                    >
                      ★
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-5 flex min-h-[64px] items-center justify-center" role="status">
            {picked_ ? (
              <span
                key={picked_.n}
                className="pc-pop-in rounded-2xl border-2 border-black bg-white px-4 py-2 text-center text-[15px] leading-tight font-semibold shadow-[3px_3px_0_#000]"
              >
                {met.has(picked_.n) ? "We met! " : "Hi! "}I&apos;m from Project {picked_.n}
                <br />
                <span className="font-normal">{picked_.title}</span>
              </span>
            ) : null}
          </p>
        </section>
      )}

      {/* Pass it on. */}
      <section aria-label="Share" className="rounded-[28px] border-[3px] border-black bg-black p-5 text-white">
        <h2 className="font-display text-[32px] leading-none text-[#fbed21] uppercase">{T.shareHeading}</h2>
        <p className="mt-1 text-[15px]">{T.shareIntro}</p>
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          <ShareButton onClick={sharePostcard} bg={BRAND.yellow}>
            ✨ Share my postcard
          </ShareButton>
          <ShareButton onClick={shareStory} bg={ACCENTS.pink} fg="#fff">
            📸 Post to my story
          </ShareButton>
          <ShareButton
            onClick={() => window.open(whatsapp + encodeURIComponent(link()), "_blank", "noopener")}
            bg="#fff"
          >
            💬 {T.shareWhatsapp}
          </ShareButton>
          <ShareButton
            onClick={async () => say((await copyText(link())) ? "Link copied. Paste it anywhere!" : link())}
            bg="transparent"
            fg="#fff"
          >
            🔗 Copy the link
          </ShareButton>
          <button
            onClick={() => {
              download(files.card, card, CARD_FILE);
              say("Postcard saved.");
            }}
            className="text-left text-[15px] font-semibold underline underline-offset-[3px] sm:col-span-2"
          >
            Download the postcard
          </button>
        </div>
        {msg && (
          <p className="mt-3 text-[15px] font-semibold text-[#fbed21]" role="status">
            {msg}
          </p>
        )}
      </section>
    </div>
  );
}

function ShareButton({
  bg,
  fg = "#000",
  children,
  onClick,
}: {
  bg: string;
  fg?: string;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex min-h-12 items-center justify-center rounded-full border-[3px] border-white px-4 text-[16px] font-bold"
      style={{ background: bg, color: fg }}
    >
      {children}
    </button>
  );
}

/** A drawn envelope with a heart seal; its flap folds back when the envelope opens. */
function Envelope() {
  return (
    <svg viewBox="0 0 700 500" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
      <rect x="6" y="6" width="688" height="488" rx="28" fill="#fff9d6" stroke="#000" strokeWidth="8" />
      <path d="M10 470 L350 250 L690 470" fill="none" stroke="#000" strokeWidth="6" strokeLinejoin="round" />
      <g className="pc-flap">
        <path d="M10 14 L350 290 L690 14 Z" fill={BRAND.yellow} stroke="#000" strokeWidth="8" strokeLinejoin="round" />
      </g>
      <circle cx="350" cy="280" r="46" fill={ACCENTS.pink} stroke="#000" strokeWidth="6" />
      <path
        d="M350 300 C330 285 320 272 326 262 C332 252 346 254 350 264 C354 254 368 252 374 262 C380 272 370 285 350 300 Z"
        fill="#fff"
      />
    </svg>
  );
}

/** The back of the postcard: a handwritten note of the visit, a mascot stamp and a postmark. */
function NoteBack({ postcard: d }: { postcard: PostcardData }) {
  const { stops, badges } = d;
  const stamp = badges.find((b) => stops.some((s) => s.n === b.n && s.collected)) ?? badges[0];
  const show = d.exhibition ? `the SMI ${d.exhibition} show` : "Interpretations";
  const hoped = d.topJourney !== null && d.interests.includes(d.topJourney);
  return (
    <div className="pc-face pc-back absolute inset-0 flex flex-col overflow-hidden rounded-[22px] border-[3px] border-black bg-[#fffdf2] p-6 text-left text-black shadow-[8px_8px_0_#000]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-condensed text-[13px] font-semibold tracking-[0.12em] uppercase">Greetings from</p>
          <p className="font-display text-[30px] leading-none uppercase">{d.exhibition ?? "Interpretations"}</p>
          <span
            className="mt-2 inline-block rounded-full border-2 px-2 py-0.5 text-center text-[10px] font-bold tracking-wide uppercase"
            style={{ borderColor: ACCENTS.pink, color: ACCENTS.pink, rotate: "-6deg" } as CSSProperties}
          >
            {d.date}
          </span>
        </div>
        <div className="relative flex-none">
          <div className="grid size-[76px] place-items-center border-[3px] border-dashed border-black bg-[#fbed21] p-1">
            {stamp ? (
              <img src={stamp.image} alt="" width={60} height={60} className="size-[60px] object-contain" />
            ) : (
              <span className="font-display text-[22px]">2026</span>
            )}
          </div>
        </div>
      </div>
      <p className="mt-3 text-[15px] leading-snug">
        Dear future me, today I wandered through {show} and saw {stops.length} project
        {stops.length === 1 ? "" : "s"}
        {d.collected ? `, met ${d.collected} of their mascots in person` : ""}
        {d.topJourney ? `, mostly ${d.topJourney}${hoped ? ", just like I hoped" : ""}` : ""}. Here&apos;s where I went:
      </p>
      <ol className="mt-2 grid min-h-0 flex-1 content-start gap-1 overflow-hidden text-[14px] leading-tight">
        {stops.slice(0, 6).map((s, i) => (
          <li key={s.n} className="flex items-center gap-2">
            <span
              className="grid size-6 flex-none place-items-center rounded-full border-2 border-black text-[12px] font-bold"
              style={{ background: s.collected ? ACCENTS.pink : "#fff", color: s.collected ? "#fff" : "#000" }}
            >
              {s.collected ? "★" : i + 1}
            </span>
            <span className="truncate">{s.title}</span>
          </li>
        ))}
      </ol>
      {stops.length > 6 && <p className="mt-1 text-[13px]">and {stops.length - 6} more</p>}
      <p className="mt-2 font-display text-[20px] leading-none uppercase">
        {d.name ? `Love, ${d.name} ♥` : "See you at the next one ♥"}
      </p>
    </div>
  );
}

/** A burst of paper confetti in the brand colours, once, when the envelope opens. */
function Confetti({ on }: { on: boolean }) {
  const pieces = useMemo(() => {
    const colours = [BRAND.yellow, ACCENTS.pink, ACCENTS.teal, "#000", "#fff"];
    // A fixed pattern (no randomness) keeps server and browser renders the same.
    return Array.from({ length: 60 }, (_, i) => ({
      left: (i * 37) % 100,
      dx: `${((i * 53) % 40) - 20}vw`,
      spin: `${((i * 97) % 720) - 360}deg`,
      dur: `${1.6 + ((i * 29) % 14) / 10}s`,
      delay: `${((i * 13) % 10) / 20}s`,
      colour: colours[i % colours.length],
      w: 8 + (i % 3) * 4,
      round: i % 4 === 0,
    }));
  }, []);
  if (!on) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="pc-confetti absolute -top-4 border border-black"
          style={
            {
              left: `${p.left}%`,
              width: p.w,
              height: p.round ? p.w : p.w * 1.6,
              borderRadius: p.round ? "50%" : 2,
              background: p.colour,
              animationDelay: p.delay,
              "--dx": p.dx,
              "--spin": p.spin,
              "--dur": p.dur,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
