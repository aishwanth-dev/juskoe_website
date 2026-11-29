import { describe, expect, it, beforeEach } from "vitest";
import {
  DOWNLOAD_URL,
  MAC_DOWNLOAD_URL,
  hasPendingDownload,
  rememberDownloadIntent,
  resumePendingDownload,
  startDownload,
  startMacDownload,
  takeDownloadIntent,
} from "@/lib/download";

/** Records the URLs handed to the browser, without actually navigating. */
const recorder = () => {
  const urls: string[] = [];
  return { urls, open: (url: string) => void urls.push(url) };
};

describe("DOWNLOAD_URL", () => {
  it("points at the Windows installer of the v1.0.0 release on GitHub", () => {
    expect(DOWNLOAD_URL).toBe("https://github.com/juskoeapp/juskoe.app/releases/download/v1.0.0/Juskoe-Setup-1.0.0.exe");
  });

  it("points at the latest macOS release on GitHub", () => {
    expect(MAC_DOWNLOAD_URL).toBe("https://github.com/juskoeapp/juskoemac/releases/latest");
  });

  it("uses absolute https URLs on github.com", () => {
    for (const raw of [DOWNLOAD_URL, MAC_DOWNLOAD_URL]) {
      const url = new URL(raw);
      expect(url.protocol).toBe("https:");
      expect(url.host).toBe("github.com");
    }
  });
});
describe("download intent", () => {
  beforeEach(() => sessionStorage.clear());

  it("is empty when nothing was remembered", () => {
    expect(hasPendingDownload()).toBe(false);
    expect(takeDownloadIntent()).toBeNull();
  });

  it("round-trips once and then clears", () => {
    rememberDownloadIntent();
    expect(hasPendingDownload()).toBe(true);
    expect(takeDownloadIntent()).toBe("windows");
    expect(takeDownloadIntent()).toBeNull();
    expect(hasPendingDownload()).toBe(false);
  });

  it("ignores unexpected stored values", () => {
    sessionStorage.setItem("juskoe:resume-download", "linux");
    expect(hasPendingDownload()).toBe(false);
    expect(takeDownloadIntent()).toBeNull();
  });

  it("does not collide with the checkout intent key", () => {
    rememberDownloadIntent();
    expect(sessionStorage.getItem("juskoe:resume-checkout")).toBeNull();
    expect(sessionStorage.getItem("juskoe:resume-download")).toBe("windows");
  });

  it("round-trips the mac target once and then clears", () => {
    rememberDownloadIntent("mac");
    expect(hasPendingDownload()).toBe(true);
    expect(takeDownloadIntent()).toBe("mac");
    expect(takeDownloadIntent()).toBeNull();
    expect(hasPendingDownload()).toBe(false);
  });
});

describe("startDownload", () => {
  it("hands the canonical URL to the browser", () => {
    const { urls, open } = recorder();
    expect(startDownload(open)).toBe(DOWNLOAD_URL);
    expect(urls).toEqual([DOWNLOAD_URL]);
  });
});

describe("startMacDownload", () => {
  it("hands the canonical Mac URL to the browser", () => {
    const { urls, open } = recorder();
    expect(startMacDownload(open)).toBe(MAC_DOWNLOAD_URL);
    expect(urls).toEqual([MAC_DOWNLOAD_URL]);
  });
});

describe("resumePendingDownload", () => {
  beforeEach(() => sessionStorage.clear());

  // The full gate: click Download signed out → intent stored → after auth the
  // download fires exactly once and the intent is gone.
  it("completes the round trip an anonymous Download click starts", () => {
    const { urls, open } = recorder();

    // 1. Signed-out click stores the intent instead of downloading.
    rememberDownloadIntent();
    expect(urls).toHaveLength(0);
    expect(hasPendingDownload()).toBe(true);

    // 2. Auth completes → the download resumes.
    expect(resumePendingDownload({ open, notify: false })).toBe(true);
    expect(urls).toEqual([DOWNLOAD_URL]);

    // 3. A reload of the callback must not download again.
    expect(resumePendingDownload({ open, notify: false })).toBe(false);
    expect(urls).toEqual([DOWNLOAD_URL]);
    expect(hasPendingDownload()).toBe(false);
  });

  it("is a no-op for users who signed in without asking to download", () => {
    const { urls, open } = recorder();
    expect(resumePendingDownload({ open, notify: false })).toBe(false);
    expect(urls).toHaveLength(0);
  });

  // Same round trip, but for a visitor who asked for the Mac build.
  it("completes the round trip for a pending Mac download", () => {
    const { urls, open } = recorder();

    rememberDownloadIntent("mac");
    expect(urls).toHaveLength(0);
    expect(hasPendingDownload()).toBe(true);

    expect(resumePendingDownload({ open, notify: false })).toBe(true);
    expect(urls).toEqual([MAC_DOWNLOAD_URL]);

    expect(resumePendingDownload({ open, notify: false })).toBe(false);
    expect(urls).toEqual([MAC_DOWNLOAD_URL]);
    expect(hasPendingDownload()).toBe(false);
  });
});


