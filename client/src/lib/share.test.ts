import { describe, expect, it, vi } from "vitest";
import { buildFacebookShareUrl, buildShareId, buildShareUrl, buildTelegramShareUrl, FACEBOOK_SHARE_HANDOFF_FEATURES, isNewsSharePageReady, openFacebookSharePopup, SHARE_POPUP_FEATURES, shareFacebookWithNativeSheet, shouldUseNativeFacebookShare } from "./share";

describe("dashboard sharing", () => {
  it("builds a section URL while preserving existing filters", () => {
    const result = new URL(buildShareUrl("insights", "ru", "https://example.com/?role=ceo#old"));
    expect(result.searchParams.get("role")).toBe("ceo");
    expect(result.searchParams.get("share")).toBe("insights");
    expect(result.searchParams.get("lang")).toBe("ru");
    expect(result.hash).toBe("#insights");
  });

  it("uses the canonical public origin when a local preview shares a section", () => {
    expect(buildShareUrl("insight-1", "ru", "http://127.0.0.1:4179/?view=executive#insights"))
      .toBe("https://verkhovskiy.ai/?view=executive&share=insight-1&lang=ru#insight-1");
  });

  it("encodes Telegram copy without double encoding", () => {
    const result = new URL(buildTelegramShareUrl("https://example.com/?share=news#news", "Новости AI & тренды"));
    expect(result.searchParams.get("url")).toBe("https://example.com/?share=news#news");
    expect(result.searchParams.get("text")).toBe("Новости AI & тренды");
  });

  it("encodes the Facebook target", () => {
    const result = new URL(buildFacebookShareUrl("https://example.com/?share=signals#signals"));
    expect(result.searchParams.get("u")).toBe("https://example.com/?share=signals#signals");
  });

  it("builds stable, URL-safe item anchors", () => {
    expect(buildShareId("news", "Новый AI-агент: запуск!")).toBe(buildShareId("news", "Новый AI-агент: запуск!"));
    expect(buildShareId("news", "Новый AI-агент: запуск!")).toMatch(/^news-[a-zа-яё0-9-]+-[a-z0-9]+$/i);
  });

  it("uses a dedicated static page for a news item", () => {
    expect(buildShareUrl("news-example-abc", "ru", "https://verkhovskiy.ai/?view=executive"))
      .toBe("https://verkhovskiy.ai/share/v3/news/abc/");
  });

  it("uses the native share sheet for Facebook on iPhone and touch iPad", () => {
    expect(shouldUseNativeFacebookShare(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)",
      "iPhone",
      5,
    )).toBe(true);
    expect(shouldUseNativeFacebookShare("Mozilla/5.0 (Macintosh)", "MacIntel", 5)).toBe(true);
    expect(shouldUseNativeFacebookShare("Mozilla/5.0 (Macintosh)", "MacIntel", 0)).toBe(false);
    expect(shouldUseNativeFacebookShare("Mozilla/5.0 (Linux; Android 15)", "Linux armv8l", 5)).toBe(false);
  });

  it("verifies a dedicated news page before sharing it", async () => {
    const readyFetch = vi.fn().mockResolvedValue(new Response(null, {
      status: 200,
      headers: { "content-type": "text/html; charset=utf-8" },
    }));
    const missingFetch = vi.fn().mockResolvedValue(new Response(null, { status: 404 }));

    await expect(isNewsSharePageReady("https://verkhovskiy.ai/share/v3/news/abc/", readyFetch)).resolves.toBe(true);
    await expect(isNewsSharePageReady("https://verkhovskiy.ai/share/v3/news/abc/", missingFetch)).resolves.toBe(false);
    expect(readyFetch).toHaveBeenCalledWith(
      "https://verkhovskiy.ai/share/v3/news/abc/",
      { method: "HEAD", cache: "no-store" },
    );
  });

  it("does not preflight ordinary dashboard section links", async () => {
    const fetcher = vi.fn();
    await expect(isNewsSharePageReady("https://verkhovskiy.ai/?share=insights#insights", fetcher)).resolves.toBe(true);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("opens a blank Facebook popup before the news card preflight resolves", async () => {
    const pageUrl = "https://verkhovskiy.ai/share/v3/news/abc/";
    const order: string[] = [];
    let resolveReady: (response: Response) => void = () => {};
    const popup = { location: { replace: vi.fn() }, close: vi.fn(), opener: {} };
    const openWindow = vi.fn(() => {
      order.push("open");
      return popup;
    });
    const fetcher = vi.fn(() => {
      order.push("preflight");
      return new Promise<Response>((resolve) => {
        resolveReady = resolve;
      });
    });

    const pending = openFacebookSharePopup(pageUrl, openWindow, fetcher);

    expect(order).toEqual(["open", "preflight"]);
    expect(openWindow).toHaveBeenCalledWith("", "_blank", FACEBOOK_SHARE_HANDOFF_FEATURES);
    expect(FACEBOOK_SHARE_HANDOFF_FEATURES).not.toContain("noopener");
    expect(popup.opener).toBeNull();
    expect(popup.location.replace).not.toHaveBeenCalled();
    expect(fetcher).toHaveBeenCalledWith(pageUrl, { method: "HEAD", cache: "no-store" });

    resolveReady(new Response(null, {
      status: 200,
      headers: { "content-type": "text/html; charset=utf-8" },
    }));
    await expect(pending).resolves.toBe("navigated");
    expect(popup.location.replace).toHaveBeenCalledWith(buildFacebookShareUrl(pageUrl));
    expect(popup.close).not.toHaveBeenCalled();
  });

  it("closes the blank popup when the news card is not ready", async () => {
    const popup = { location: { replace: vi.fn() }, close: vi.fn(), opener: {} };
    const openWindow = vi.fn(() => popup);
    const fetcher = vi.fn().mockResolvedValue(new Response(null, { status: 404 }));

    await expect(openFacebookSharePopup("https://verkhovskiy.ai/share/v3/news/abc/", openWindow, fetcher)).resolves.toBe("not-ready");
    expect(popup.close).toHaveBeenCalledTimes(1);
    expect(popup.location.replace).not.toHaveBeenCalled();
    expect(openWindow).toHaveBeenCalledTimes(1);
  });

  it("closes the blank popup when the readiness check fails", async () => {
    const popup = { location: { replace: vi.fn() }, close: vi.fn(), opener: {} };
    const fetcher = vi.fn().mockRejectedValue(new Error("offline"));

    await expect(openFacebookSharePopup("https://verkhovskiy.ai/share/v3/news/abc/", () => popup, fetcher)).resolves.toBe("not-ready");
    expect(popup.close).toHaveBeenCalledTimes(1);
    expect(popup.location.replace).not.toHaveBeenCalled();
  });

  it("falls back to opening the sharer directly when the blank popup is blocked", async () => {
    const pageUrl = "https://verkhovskiy.ai/share/v3/news/abc/";
    let resolveReady: (response: Response) => void = () => {};
    const openWindow = vi.fn()
      .mockReturnValueOnce(null)
      .mockReturnValueOnce({ location: { replace: vi.fn() }, close: vi.fn(), opener: null });
    const fetcher = vi.fn(() => new Promise<Response>((resolve) => {
      resolveReady = resolve;
    }));

    const pending = openFacebookSharePopup(pageUrl, openWindow, fetcher);
    expect(openWindow).toHaveBeenCalledTimes(1);
    expect(openWindow).toHaveBeenCalledWith("", "_blank", FACEBOOK_SHARE_HANDOFF_FEATURES);

    resolveReady(new Response(null, {
      status: 200,
      headers: { "content-type": "text/html" },
    }));
    await expect(pending).resolves.toBe("navigated");
    expect(openWindow).toHaveBeenNthCalledWith(2, buildFacebookShareUrl(pageUrl), "_blank", SHARE_POPUP_FEATURES);
  });

  it("does not open Facebook when a blocked popup's news card is not ready", async () => {
    const openWindow = vi.fn().mockReturnValue(null);
    const fetcher = vi.fn().mockResolvedValue(new Response(null, { status: 404 }));

    await expect(openFacebookSharePopup("https://verkhovskiy.ai/share/v3/news/abc/", openWindow, fetcher)).resolves.toBe("not-ready");
    expect(openWindow).toHaveBeenCalledTimes(1);
  });

  it("navigates a section share without a news preflight", async () => {
    const pageUrl = "https://verkhovskiy.ai/?share=insights#insights";
    const popup = { location: { replace: vi.fn() }, close: vi.fn(), opener: {} };
    const fetcher = vi.fn();

    await expect(openFacebookSharePopup(pageUrl, () => popup, fetcher)).resolves.toBe("navigated");
    expect(fetcher).not.toHaveBeenCalled();
    expect(popup.location.replace).toHaveBeenCalledWith(buildFacebookShareUrl(pageUrl));
    expect(popup.close).not.toHaveBeenCalled();
  });

  it("starts the iOS share sheet with the news URL before any readiness fetch", async () => {
    const pageUrl = "https://verkhovskiy.ai/share/v3/news/abc/";
    const fetcher = vi.fn();
    let resolveShare: () => void = () => {};
    const share = vi.fn(() => new Promise<void>((resolve) => {
      resolveShare = resolve;
    }));

    const pending = shareFacebookWithNativeSheet(
      { title: "Новость", text: "Новость\n\nОписание", url: pageUrl },
      share,
    );

    expect(share).toHaveBeenCalledTimes(1);
    expect(share).toHaveBeenCalledWith({
      title: "Новость",
      text: "Новость\n\nОписание",
      url: pageUrl,
    });
    expect(fetcher).not.toHaveBeenCalled();

    resolveShare();
    await expect(pending).resolves.toBe("shared");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("treats a cancelled iOS share sheet as finished and does not need a fallback", async () => {
    const share = vi.fn().mockRejectedValue(new DOMException("Share cancelled", "AbortError"));
    await expect(shareFacebookWithNativeSheet(
      { title: "Новость", text: "Новость", url: "https://verkhovskiy.ai/share/v3/news/abc/" },
      share,
    )).resolves.toBe("cancelled");
  });

  it("reports a failed iOS share sheet so the Facebook fallback can run", async () => {
    const share = vi.fn().mockRejectedValue(new DOMException("Gesture lost", "NotAllowedError"));
    await expect(shareFacebookWithNativeSheet(
      { title: "Новость", text: "Новость", url: "https://verkhovskiy.ai/share/v3/news/abc/" },
      share,
    )).resolves.toBe("failed");
  });

  it("reports an unavailable share sheet without calling share", async () => {
    await expect(shareFacebookWithNativeSheet(
      { title: "Новость", text: "Новость", url: "https://verkhovskiy.ai/?share=insights#insights" },
      undefined,
    )).resolves.toBe("unavailable");
  });
});
