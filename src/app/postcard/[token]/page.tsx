import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { POSTCARD_COPY as T } from "@/lib/copy";
import { loadPostcard } from "@/lib/postcard/data";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/postcard/[token]">): Promise<Metadata> {
  const { token } = await params;
  return {
    title: "Your postcard",
    robots: { index: false, follow: false },
    openGraph: { images: [`/postcard/${token}/card`] },
  };
}

/** The online version of the emailed postcard, with a download button. */
export default async function PostcardPage({ params }: PageProps<"/postcard/[token]">) {
  const { token } = await params;
  const d = await loadPostcard(token);
  if (!d) notFound();
  return (
    <main className="mx-auto grid max-w-[720px] gap-5 px-4 py-8">
      <h1 className="text-[clamp(32px,6vw,52px)] font-extrabold">{T.heading}</h1>
      <p className="text-lg">{T.intro(d.badges.length, d.stops.length)}</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/postcard/${token}/card`}
        width={1200}
        height={1500}
        alt={`Postcard with ${d.badges.length} badges and ${d.stops.length} stops`}
        className="h-auto w-full rounded-card"
      />
      <a
        href={`/postcard/${token}/card`}
        download="interpretations-2026-postcard.png"
        className="inline-flex min-h-11 items-center justify-center justify-self-start rounded-full bg-blue px-[18px] font-semibold text-on-blue no-underline"
      >
        Download the postcard
      </a>
    </main>
  );
}
