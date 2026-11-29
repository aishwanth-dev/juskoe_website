import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Preservation (task 7): the two static hand-off pages keep their inline scripts byte for byte.
 * The hashes were recorded on the UNFIXED code before any edit (see .cache/baseline-website-redesign.md).
 * Only the <style> blocks may change later (task 13.8).
 *
 * Hash input: the exact text between `<script>` and `</script>` of each inline block (blocks with `src` are skipped), UTF-8,
 * with CRLF turned into LF so the result does not depend on git's autocrlf setting.
 * (On disk with CRLF the raw hashes at recording time were:
 *   auth/callback 97c64d30566a095704c2b01251cbfbf2279f902f22bc91b55321d64290f3ae92
 *   checkout      fd1cbf94d0ff698f718a6e530feac2a53d36e7e606016859b1bf150c88e09dd0)
 *
 * **Validates: Requirements 3.7, 3.8, 3.11, 3.13**
 */
const PUBLIC = resolve(__dirname, "../../public");
const CALLBACK_HASH = "3c32f0f53251f89d8dfe15ff5e0315cc79615dabd823ed81097c4f60bc9d99a9";
const CHECKOUT_HASH = "4ce1300e58b50fa00e390a488dd69c9919d960ebdb3512deff08d4247aa1e3bb";

const html = (file: string) => readFileSync(resolve(PUBLIC, file), "utf8");
const sha256 = (s: string) => createHash("sha256").update(s, "utf8").digest("hex");

/** Bodies of the <script> blocks that have no `src`. */
function inlineScripts(source: string): string[] {
  const out: string[] = [];
  const re = /<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(source))) {
    if (/\ssrc\s*=/.test(m[1] ?? "")) continue;
    out.push(m[2].replace(/\r\n/g, "\n"));
  }
  return out;
}

describe("auth/callback/index.html (desktop OAuth hand-off)", () => {
  const src = html("auth/callback/index.html");

  it("has exactly one inline script and its SHA-256 is unchanged", () => {
    const scripts = inlineScripts(src);
    expect(scripts).toHaveLength(1);
    expect(sha256(scripts[0])).toBe(CALLBACK_HASH);
  });

  it("still relays to localhost:47831/auth-complete and falls back to juskoe://auth-callback", () => {
    expect(src).toContain("localhost:47831/auth-complete");
    expect(src).toContain("juskoe://auth-callback");
  });

  it("keeps the element ids the script writes to", () => {
    for (const id of ["sp", "icon", "t", "m", "sub"]) expect(src).toContain(`id="${id}"`);
  });
});

describe("checkout/index.html (Razorpay checkout)", () => {
  const src = html("checkout/index.html");

  it("has exactly one inline script and its SHA-256 is unchanged", () => {
    const scripts = inlineScripts(src);
    expect(scripts).toHaveLength(1);
    expect(sha256(scripts[0])).toBe(CHECKOUT_HASH);
  });

  it("still loads Razorpay from its script URL", () => {
    expect(src).toMatch(/<script\s+src="https:\/\/checkout\.razorpay\.com\/v1\/checkout\.js"\s*><\/script>/);
  });

  it("keeps the checkout element ids the script reads and writes", () => {
    for (const id of ["planName", "planBadge", "planPrice", "payBtn", "statusMsg", "couponInput", "couponBtn", "couponMsg"]) {
      expect(src).toContain(`id="${id}"`);
    }
  });
});
