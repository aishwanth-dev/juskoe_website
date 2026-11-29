# Juskoe website redesign notes (v1.0.1)

## Direction
Near-black ink sections with violet/blue light, alternating with pale lavender/paper sections.
The signature is the Juskoe aura blob, ported from the desktop app (same raymarched shader,
same palettes for idle, listening, processing and success). Real product facts only.

Tokens: ink #09080F, night #12111A, purple #5424DF, violet #8B4DFF, blue #5CA8FF,
lavender #EDE4FF, paper #FAF9FD. Font: Inter for UI and display (Switzer and Our Lexend
font files are not in the repo, so they are not used), DM Serif Display italic for accent words.

## Sections (home)
1. Floating navbar: expanded edge layout that contracts into a centered capsule (scroll-linked).
2. Hero: WebGL aura blob (lazy), split-text headline, both download buttons, v1.0.1 chip.
3. Feature ticker (marquee, pauses on hover).
4. Live demo: hold Win + Alt mock. Hold, double-tap to lock, tap to stop. Blob changes state,
   waveform reacts, result types out. Five examples show the AI mode routing.
5. Scroll-linked correction: raw speech is struck through and the clean sentence resolves.
6. Pinned feature story (sticky stage): Universal voice, AI mode, Alt + N notes, Alt + M meetings.
7. Meetings: tabs for Transcript, Summary, Ask AI with animated content.
8. Ask Juskoe and memory: chat mock with sources.
9. Export, Pro sync, privacy bento.
10. Works across your apps: icon cluster that releases on scroll.
11. Plans (existing prices and checkout), platforms and download, live member counts.
12. FAQ accordion, final CTA, oversized footer wordmark.

## Motion list (framer-motion)
useScroll + useTransform + useSpring (navbar, hero parallax, correction section, pinned story,
icon cluster, footer), whileInView + variants + staggerChildren (split text, cards),
AnimatePresence (demo output, tabs, FAQ, mobile menu), layout and layoutId (tab underlines, pills),
useInView (count-ups, pausing), useReducedMotion (static fallbacks everywhere), animate() for
the typewriter and count-ups. Only transform and opacity are animated in loops.

## Removed
Old Hero, Features, HowItWorks, Testimonials (fake testimonials), CTA, Showcase, UseCases,
AppMarquee, MagicBento, StarBorder, BlurText, ShinyText, cloud backgrounds, BigJuskoeText, Lenis wrapper.
Removed claims: "relied upon by thousands of users", "$15+/month" competitor line, F7/F8/F9 hotkeys,
the CTO and any third founder, the placeholder Twitter link.
Reference screenshots in website_redesign_files/screenshots are the finance reference site, not Juskoe,
and the images in src/assets were AI-generated mockups with garbled text, so no screenshots are used.
All product visuals are built in code.

## Download tracking fix
`startMacDownload` used to call `recordDownload()` with the default platform, so Mac downloads were counted as
"windows". It now calls `recordDownload("mac")`. `record_download` (supabase/stats.sql) accepts windows, mac and linux
and falls back to windows for anything else. Download links now point at the latest GitHub releases (Windows:
juskoeapp/juskoe.app, macOS: juskoeapp/juskoemac) and open in a new tab. The sign-in gate in `requestDownload` is unchanged.

## Verification
- `npm run build` passes, `npx vitest run` passes (59 tests), `eslint` shows only warnings and pre-existing errors in shadcn ui files.
- Screenshots checked at 1440, 768 and 375 (no horizontal overflow), plus a reduced motion pass.
- The interactive demo was driven in Electron: Listening, Processing, Pasting, Pasted, and the output text appears.

## Not verified
- Real downloads from GitHub, checkout and sign-in were not run.
- The WebGL-unavailable path was only checked through the reduced-motion path (same CSS fallback component).
- Switzer and Our Lexend font files are not in the repo, so Inter and DM Serif Display are used.
- The pricing section keeps the existing timezone based currency choice. There is no manual currency selector because
  the checkout page decides the currency itself.
