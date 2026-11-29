# Juskoe website

Public marketing site for Juskoe 1.0.1 (Windows and macOS). Built by Aishwanth M S (CEO & Founder) and Vishwajeeth Rao B (Co-Founder) in Bengaluru, India.

Stack: Vite, React, TypeScript, Tailwind CSS, shadcn/ui, framer-motion, Supabase (auth, plans, public counters), Razorpay checkout.

## Scripts

```sh
npm install
npm run dev       # local dev server on port 8080
npm run build     # production build into dist/
npm run preview   # serve the production build
npm test          # vitest
```

## Where things are

- `src/pages/Index.tsx`: home page and SEO (title, meta, JSON-LD).
- `src/components/aura/`: the aura blob. `AuraCanvas.tsx` is a WebGL port of the desktop app's shader (loaded lazily), `AuraBlob.tsx` falls back to a CSS version for reduced motion or when WebGL is missing.
- `src/components/`: Hero, VoiceDemo (interactive Win + Alt demo), CorrectionScroll, FeatureStory, MeetingsSection, AskSection, BentoSection, AppsCluster, Pricing, Platforms, FAQ, CTA, Footer.
- `src/lib/download.ts`: download links (GitHub releases), sign-in gate and tracking. The Mac button records platform `mac`.
- `src/lib/stats.ts`: the only live numbers on the site (member and Pro member counts from Supabase RPCs).
- `REDESIGN_NOTES.md`: design notes for the v1.0.1 redesign.

## Content rules

Only real product facts. No invented customers, reviews, ratings or user counts. No long dashes in site copy.
