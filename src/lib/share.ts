/**
 * Saving and sharing images (project posters, journey postcards) from the browser.
 *
 * Phones get the native share sheet with the image attached, so it can go straight to Instagram,
 * WhatsApp or Photos. Browsers that can't share files get a plain download, and the page link can
 * always be shared or copied instead.
 */

export type ShareResult = "shared" | "cancelled" | "unsupported";

/** Saves a blob as a file. The link must be in the page for Firefox, and revoked later for Safari. */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Fetches an image as a blob, or null when it can't be read (offline, or another site without CORS). */
export async function fetchBlob(url: string): Promise<Blob | null> {
  try {
    const r = await fetch(url);
    return r.ok ? await r.blob() : null;
  } catch {
    return null;
  }
}

export function canShareFile(file: File | null): file is File {
  try {
    return Boolean(file && navigator.canShare?.({ files: [file] }));
  } catch {
    return false;
  }
}

/**
 * Opens the share sheet. Call it straight from a tap with the file already made: Safari refuses
 * to share once the tap has been spent waiting on something else.
 */
export async function shareNative(data: {
  file?: File | null;
  text: string;
  url: string;
  title: string;
}): Promise<ShareResult> {
  if (typeof navigator.share !== "function") return "unsupported";
  const payload: ShareData = canShareFile(data.file ?? null)
    ? { files: [data.file as File], text: `${data.text} ${data.url}`, title: data.title }
    : { url: data.url, text: data.text, title: data.title };
  try {
    await navigator.share(payload);
    return "shared";
  } catch (e) {
    return e instanceof DOMException && e.name === "AbortError" ? "cancelled" : "unsupported";
  }
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
