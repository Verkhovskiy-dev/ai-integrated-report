export type ShareLocale = "ru" | "en";

// A local preview must never report that a loopback URL is usable outside the
// developer's machine. The deployed site and its existing canonical tags use
// this public origin.
const CANONICAL_PUBLIC_ORIGIN = "https://verkhovskiy.ai";

function publicShareBase(currentHref: string) {
  const current = new URL(currentHref);
  const isLoopback = current.hostname === "localhost" || current.hostname === "127.0.0.1" || current.hostname === "::1";
  return isLoopback
    ? new URL(`${current.pathname}${current.search}${current.hash}`, CANONICAL_PUBLIC_ORIGIN)
    : current;
}

export function buildShareId(prefix: string, key: string | number) {
  const normalized = String(key).toLowerCase().normalize("NFKD").replace(/[^a-z0-9а-яё]+/gi, "-").replace(/^-|-$/g, "").slice(0, 42);
  let hash = 2166136261;
  for (const char of String(key)) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return `${prefix}-${normalized || "item"}-${(hash >>> 0).toString(36)}`;
}

export function getNewsShareToken(id: string) {
  const token = id.match(/-([a-z0-9]+)$/i)?.[1];
  if (!token) throw new Error("Invalid news share id");
  return token;
}

export function buildShareUrl(id: string, locale: ShareLocale, currentHref: string) {
  const url = publicShareBase(currentHref);
  if (id.startsWith("news-")) return `${url.origin}/share/v3/news/${getNewsShareToken(id)}/`;
  url.searchParams.set("share", id);
  url.searchParams.set("lang", locale);
  url.hash = id;
  return url.toString();
}

export function buildTelegramShareUrl(url: string, title: string) {
  const params = new URLSearchParams({ url, text: title });
  return `https://t.me/share/url?${params.toString()}`;
}

export function buildFacebookShareUrl(url: string) {
  const params = new URLSearchParams({ u: url });
  return `https://www.facebook.com/sharer/sharer.php?${params.toString()}`;
}

// Direct popups pass the destination URL to window.open, so dropping the
// opener reference at creation time is safe.
export const SHARE_POPUP_FEATURES = "noopener,noreferrer,width=720,height=640";

// A blank handoff has to keep a Window reference until the preflight settles.
// Chrome returns null when these features include noopener or noreferrer.
export const FACEBOOK_SHARE_HANDOFF_FEATURES = "width=720,height=640";

export interface FacebookSharePopup {
  close: () => void;
  location: { replace: (url: string) => void };
  opener: unknown;
}

export type ShareWindowOpener = (
  url: string,
  target: string,
  features: string,
) => FacebookSharePopup | null;

export type FacebookSharePopupResult = "navigated" | "not-ready";

// Popup blockers drop window.open that runs after await. Open a blank popup
// inside the click, then point it at the sharer once the news card is ready.
export async function openFacebookSharePopup(
  pageUrl: string,
  openWindow: ShareWindowOpener,
  fetcher: typeof fetch = fetch,
): Promise<FacebookSharePopupResult> {
  const popup = openWindow("", "_blank", FACEBOOK_SHARE_HANDOFF_FEATURES);
  if (!popup) {
    if (!await isNewsSharePageReady(pageUrl, fetcher)) return "not-ready";
    openWindow(buildFacebookShareUrl(pageUrl), "_blank", SHARE_POPUP_FEATURES);
    return "navigated";
  }

  popup.opener = null;
  const ready = await isNewsSharePageReady(pageUrl, fetcher).catch(() => false);
  if (!ready) {
    popup.close();
    return "not-ready";
  }
  popup.location.replace(buildFacebookShareUrl(pageUrl));
  return "navigated";
}

export async function isNewsSharePageReady(url: string, fetcher: typeof fetch = fetch) {
  const parsed = new URL(url);
  if (!parsed.pathname.startsWith("/share/v3/news/")) return true;
  try {
    const response = await fetcher(parsed.toString(), { method: "HEAD", cache: "no-store" });
    return response.ok && (response.headers.get("content-type") ?? "").includes("text/html");
  } catch {
    return false;
  }
}

export function shouldUseNativeFacebookShare(userAgent: string, platform: string, maxTouchPoints: number) {
  return /iPad|iPhone|iPod/i.test(userAgent) || (/Mac/i.test(platform) && maxTouchPoints > 1);
}

export type NativeSharePayload = { title: string; text: string; url: string };
export type NativeShareOutcome = "shared" | "cancelled" | "failed" | "unavailable";

// iOS Safari drops the click gesture across an await. Call navigator.share
// before this function returns, and do not start the news-card HEAD first.
export function shareFacebookWithNativeSheet(
  payload: NativeSharePayload,
  share: ((data: NativeSharePayload) => Promise<void>) | undefined,
): Promise<NativeShareOutcome> {
  if (!share) return Promise.resolve("unavailable");
  let pending: Promise<void>;
  try {
    pending = share(payload);
  } catch (error) {
    return Promise.resolve(nativeShareFailure(error));
  }
  return pending.then(() => "shared", (error) => nativeShareFailure(error));
}

function nativeShareFailure(error: unknown): NativeShareOutcome {
  if (error instanceof DOMException && error.name === "AbortError") return "cancelled";
  return "failed";
}
