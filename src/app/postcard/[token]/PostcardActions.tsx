"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { copyText, downloadBlob, fetchBlob, shareNative } from "@/lib/share";

const FILENAME = "interpretations-2026-postcard.png";
const TEXT = "My journey through Interpretations, the SMI Interim show. #SMIInterpretations";

/** Download, share and copy-link buttons under the postcard. */
export function PostcardActions({ token }: { token: string }) {
  const src = `/postcard/${token}/card`;
  // Fetched up front so the share sheet opens on the first tap (Safari needs the file ready).
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    void fetchBlob(src).then((b) => live && b && setFile(new File([b], FILENAME, { type: b.type || "image/png" })));
    return () => {
      live = false;
    };
  }, [src]);

  const link = () => location.href.split("#")[0];

  const download = () => {
    if (file) downloadBlob(file, FILENAME);
    else window.open(src, "_blank", "noopener");
    setMsg("Postcard saved.");
  };

  const share = async () => {
    const r = await shareNative({ file, text: TEXT, url: link(), title: "My Interpretations postcard" });
    if (r === "shared") setMsg("Shared. Thanks for spreading the word!");
    else if (r === "unsupported") {
      download();
      if (await copyText(link())) setMsg("Postcard saved and link copied.");
    }
  };

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-2">
        <Button onClick={share}>Share</Button>
        <Button variant="ghost" onClick={download}>
          Download the postcard
        </Button>
        <Button variant="ghost" onClick={async () => setMsg((await copyText(link())) ? "Link copied" : link())}>
          Copy link
        </Button>
      </div>
      {msg && (
        <p className="text-sm" role="status">
          {msg}
        </p>
      )}
    </div>
  );
}
