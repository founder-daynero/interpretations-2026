import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { POSTCARD_COPY as T } from "@/lib/copy";
import { loadPostcard } from "@/lib/postcard/data";
import { Logo } from "@/components/Brand";
import { PostcardExperience } from "./PostcardExperience";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/postcard/[token]">): Promise<Metadata> {
  const { token } = await params;
  return {
    title: "Your postcard",
    robots: { index: false, follow: false },
    openGraph: { images: [`/postcard/${token}/card`] },
  };
}

/**
 * The visitor's journey postcard, made only from what they saw, to play with and pass on: it opens from an
 * envelope, flips over, its mascots say hi, and it shares as a postcard or a story-sized picture.
 */
export default async function PostcardPage({ params }: PageProps<"/postcard/[token]">) {
  const { token } = await params;
  const d = await loadPostcard(token);
  if (!d) notFound();
  const seen = d.stops.length;
  return (
    <div className="min-h-dvh bg-[#fbed21] text-black">
      <main className="mx-auto grid max-w-[720px] gap-6 px-4 py-8">
        <div className="flex justify-center">
          <span className="rounded-full border-2 border-black bg-white px-4 py-1.5 text-[13px] font-bold tracking-[0.15em] uppercase">
            💌 {T.kicker(d.name)}
          </span>
        </div>
        {seen === 0 ? (
          <section className="grid gap-4 text-center" data-testid="postcard-empty">
            <h1 className="font-display text-[clamp(44px,9vw,72px)] leading-[0.95] uppercase">{T.emptyHeading}</h1>
            <p className="mx-auto max-w-[520px] text-lg">{T.emptyIntro}</p>
            <Link
              href="/"
              className="mx-auto inline-flex min-h-12 items-center rounded-full border-[3px] border-black bg-black px-6 font-bold text-[#fbed21] no-underline"
            >
              Back to my plan
            </Link>
          </section>
        ) : (
          <>
            <h1 className="text-center font-display text-[clamp(44px,9vw,72px)] leading-[0.95] uppercase">
              {d.name ? `${T.cheer(seen).replace(/!$/, "")}, ${d.name}!` : T.cheer(seen)}
            </h1>
            <p className="mx-auto max-w-[520px] text-center text-lg">
              {T.intro({
                seen,
                buildings: d.buildings,
                collected: d.collected,
                exhibition: d.exhibition,
                topJourney: d.topJourney,
              })}
            </p>
            <PostcardExperience postcard={d} />
          </>
        )}
        <div className="flex justify-center pt-2">
          <div className="rounded-[20px] bg-black px-6 py-4">
            <Logo tone="dark" className="w-[180px]" />
          </div>
        </div>
      </main>
    </div>
  );
}
