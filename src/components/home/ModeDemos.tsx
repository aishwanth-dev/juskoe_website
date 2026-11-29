import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUp, AtSign, Bold, Hash, Italic, Link2, Minus, Paperclip, Plus, Send, X } from "lucide-react";
import JuskoeOrb, { type OrbState } from "./JuskoeOrb";

/**
 * The two mode demos (home hero, Key Features, mode pages).
 *
 *   Grammar: Slack. A messy, mistake-filled sentence is spoken (shown above the orb, fillers struck out) and a polished one, with
 *            correct grammar, punctuation and capitals, is pasted into the message box.
 *   AI mode: a request is spoken and the finished result is pasted into the app: Gmail (hero), a Lovable prompt box or a code editor.
 *
 * Each demo is one timeline of four steps: listen, process, paste, hold. The orb sits OUTSIDE and below the app window, with what was
 * said above it and the state label (Listening, Processing, Pasting, Done) below it. Every box has a fixed size, so nothing moves.
 * With reduced motion a demo shows its last step. `onDone` fires once after the last step, which is how Key Features plays
 * Grammar and then AI one after another. Without it the demo moves on to the next example by itself.
 */

export type Step = 0 | 1 | 2 | 3; // listen, process, paste, hold
const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/** How long each step lasts, in ms. The totals also drive the progress bar under the active tab in Key Features. */
export const GRAMMAR_STEPS_MS = [3400, 2400, 2800, 2600];
export const AI_STEPS_MS = [3600, 2200, 3600, 2800];
export const timelineTotal = (ms: number[]) => ms.reduce((a, b) => a + b, 0);

export function useTimeline(stepsMs: number[], { reduce, paused = false, onDone }: { reduce: boolean; paused?: boolean; onDone?: () => void }): number {
  const last = stepsMs.length - 1;
  const [step, setStep] = useState(reduce ? last : 0);
  const remaining = useRef(stepsMs[reduce ? last : 0]);
  const finished = useRef(false);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    if (reduce) setStep(last);
  }, [reduce, last]);

  useEffect(() => {
    if (reduce || paused) return;
    const startedAt = Date.now();
    let fired = false;
    const id = window.setTimeout(() => {
      fired = true;
      if (step < last) {
        remaining.current = stepsMs[step + 1];
        setStep(step + 1);
      } else if (doneRef.current) {
        if (!finished.current) {
          finished.current = true;
          doneRef.current();
        }
      } else {
        remaining.current = stepsMs[0];
        setStep(0);
      }
    }, remaining.current);
    return () => {
      window.clearTimeout(id);
      if (!fired) remaining.current = Math.max(0, remaining.current - (Date.now() - startedAt));
    };
  }, [step, paused, reduce, last, stepsMs]);

  return step;
}

/** Counts how many times a looping timeline has wrapped round, so a demo can use the next example on each pass. */
export function useCycle(step: number): number {
  const prev = useRef(step);
  const [cycle, setCycle] = useState(0);
  useEffect(() => {
    if (step < prev.current) setCycle((c) => c + 1);
    prev.current = step;
  }, [step]);
  return cycle;
}

/** Reveals `text` while `active`, shows all of it once `done`, and nothing before that. */
export function useTyped(text: string, active: boolean, done: boolean, ms: number, still: boolean, paused: boolean) {
  const [n, setN] = useState(still ? text.length : 0);
  useEffect(() => {
    if (still || done) { setN(text.length); return; }
    if (!active) { setN(0); return; }
    if (paused) return;
    const per = Math.max(1, Math.ceil(text.length / (ms / 34)));
    const id = window.setInterval(() => setN((v) => Math.min(text.length, v + per)), 34);
    return () => window.clearInterval(id);
  }, [text, active, done, ms, still, paused]);
  return n;
}

/* ===== the examples ===== */

interface Word { w: string; f?: boolean } // f: a filler or a false start, struck out in the process step
export interface GrammarSet { channel: string; prior: { who: string; tone: string; text: string }[]; raw: Word[]; clean: string }

const TONES: Record<string, string> = { Maya: "#e8912d", Priya: "#2eb67d", Dev: "#36a3d9", Rahul: "#9b59d0", Neha: "#e0527a", Sam: "#2f80c9", Isha: "#d98324", Kiran: "#3b9d8f" };
/** "[um]" marks a filler. Everything else is spoken text, as it comes out of a person's mouth: no capitals, no punctuation, mistakes. */
const parse = (s: string): Word[] => [...s.matchAll(/\[([^\]]+)\]|(\S+)/g)].map((m) => (m[1] ? { w: m[1], f: true } : { w: m[2] }));
const g = (channel: string, prior: [string, string][], raw: string, clean: string): GrammarSet => ({
  channel, prior: prior.map(([who, text]) => ({ who, tone: TONES[who] ?? "#6b6780", text })), raw: parse(raw), clean,
});

/** Hero examples (Slack). */
export const GRAMMAR_SETS: GrammarSet[] = [
  g("design-team", [["Maya", "Standup is moving to 10:30 today."], ["Priya", "Are we still on for Friday?"]],
    "[um] [so basically] [the] the release is [uh] on for friday and i will send the deck tonight",
    "The release is on for Friday and I will send the deck tonight."),
  g("design-team", [["Dev", "Reviews start after lunch."], ["Maya", "The demo clashes with the client call."]],
    "[uh] [so basically] [can you] can you move [the] the demo to [um] thursday",
    "Can you move the demo to Thursday?"),
  g("product", [["Rahul", "Client wants the demo this week."], ["Neha", "Thursday is free for me."]],
    "[uh] [so like] me and priya was [i mean] thinking we should of moved the demo to thursday [you know] cause the client call is [like] clashing [or something]",
    "Priya and I were thinking we should move the demo to Thursday because the client call is clashing."),
  g("eng-help", [["Sam", "Deploy finished at 9."], ["Dev", "Anyone seeing red on main?"]],
    "[okay so] hey can you [um] [like] check the build [basically] its failing since morning and [uh] i dont know why [honestly]",
    "Hey, can you check the build? It has been failing since morning, and I don't know why."),
  g("sales", [["Isha", "Northwind sent the final redlines."], ["Maya", "Great, what did legal say?"]],
    "[so] [basically] the client said [um] they is ready to sign [you know] but [like] they wants a discount of [uh] ten percent",
    "The client said they are ready to sign, but they want a ten percent discount."),
  g("hiring", [["Kiran", "Rahul's interview ended an hour ago."], ["Neha", "How did it go?"]],
    "[um] [so yeah] the interview with rahul went good [i mean] he explain the architecture [kind of] clear and [uh] i think we should [like] move forward",
    "The interview with Rahul went well. He explained the architecture clearly, and I think we should move forward."),
];

/** Mode page and Key Features examples (Slack). */
export const MODE_GRAMMAR_SETS: GrammarSet[] = [
  g("finance", [["Isha", "Vendor is asking about the stock."], ["Sam", "Which invoices are pending?"]],
    "[uh] [okay so] reminder that the [the] invoices needs to be send [like] before friday or the vendor [um] wont release the stock [right]",
    "Reminder: the invoices need to be sent before Friday, or the vendor won't release the stock."),
  g("marketing", [["Neha", "Banner sizes are in the brief."], ["Maya", "Launch is on Monday."]],
    "[so basically] [um] i have [i have] finish the banner designs [and] and uploaded it in the drive [you know] please review and [uh] tell me the changes",
    "I have finished the banner designs and uploaded them to the drive. Please review them and let me know of any changes."),
  g("support", [["Kiran", "Customer is waiting on the refund."], ["Priya", "Can we update her today?"]],
    "[um] [so] sorry for the delay [like] the refund is process today [and] and you will [uh] got the money in [um] three days",
    "Sorry for the delay. The refund is processed today, and you will get the money in three days."),
  g("ops", [["Sam", "Alerts fired around midnight."], ["Dev", "Was it the database?"]],
    "[uh] [so basically] the server was down for [for] ten minute last night [you know] because of the memory issue [um] we is fixing it now",
    "The server was down for ten minutes last night because of a memory issue. We are fixing it now."),
  g("team", [["Rahul", "Standup is at 10 as usual."], ["Isha", "Two people are out tomorrow."]],
    "[hmm] [okay] can we shift the [the] standup to ten thirty tomorrow [like] cause half of the team [uh] have appointments",
    "Can we shift the standup to 10:30 tomorrow? Half of the team has appointments."),
  g("dev", [["Dev", "Login bug is back on staging."], ["Neha", "I saw it too."]],
    "[um] [so yeah] i pushed the fix [for] for the login bug [basically] please review it [uh] when you gets time",
    "I pushed the fix for the login bug. Please review it when you get time."),
];

const doc = (intro: string, ...secs: [string, ...string[]][]) => [intro, ...secs.flatMap(([h, ...b]) => ["", h.toUpperCase() + ":", ...b.map((x) => "- " + x)])].join("\n");

const BAKERY = doc("You are a senior full-stack engineer and product designer. Build a complete, production-ready website and ordering app for a neighbourhood bakery called Golden Crust.",
  ["Goal", "Turn walk-by visitors into customers and regular customers into online orders.", "Feel warm, local and trustworthy, never generic or corporate.", "Fast on a phone, because most visitors arrive from a map search.", "Every page must have one clear next step."],
  ["Tech stack", "React with TypeScript and Vite.", "Tailwind CSS with a small set of design tokens.", "Supabase for the database, auth and image storage.", "Stripe Checkout for card payments, plus pay on pickup.", "React Router for pages and React Query for data."],
  ["Design system", "Warm cream background, deep brown text, golden accent for buttons.", "Serif font for headings, clean sans serif for body text.", "Rounded cards, soft shadows, generous spacing.", "Real food photography with lazy loading and alt text.", "Visible focus rings and a contrast ratio of at least 4.5 to 1."],
  ["Home page", "Full screen hero with a short headline, one line of text and an Order now button.", "Today's fresh bakes, loaded live from the database.", "Three reasons to choose us: baked at 4 am, local flour, no preservatives.", "A review strip with five real looking customer quotes.", "Opening hours, a map and a Call us button in the footer."],
  ["Menu page", "Category tabs: Breads, Pastries, Cakes, Cookies, Drinks.", "Product cards with photo, name, short description, price and an Add button.", "Badges for Vegan, Eggless and Gluten free.", "Search box and a filter by dietary need.", "Sold out items stay visible but cannot be added."],
  ["Cart and checkout", "Slide-in cart drawer with quantity steppers and a running total.", "Pickup slot picker for the next 7 days in 30 minute steps.", "Slots fill up: limit each slot to 12 orders.", "Guest checkout with name, phone and email.", "Order confirmation page and an email receipt."],
  ["Custom cakes", "A form for size, flavour, message on the cake and a reference photo upload.", "Show an estimated price range that updates as options change.", "Send the request to the owner and show a thank you screen.", "Require 48 hours notice and explain it in the form."],
  ["Admin dashboard", "Login for the owner only, with row level security.", "Today's orders grouped by pickup time, with a Mark ready button.", "Add, edit and hide products, with photo upload.", "Daily sales summary and the five best sellers.", "Print friendly order tickets for the kitchen."],
  ["Quality", "Every page responsive at 375, 768, 1024 and 1440 pixels.", "Loading skeletons, empty states and friendly error messages.", "Lighthouse scores of 90 or more for performance and accessibility.", "Unit tests for the cart and slot logic.", "Add SEO titles, descriptions and local business structured data."],
  ["Deliverables", "The full project, a README with setup steps and a seed script with 20 sample products.", "A short list of environment variables I need to add.", "Ask me before choosing anything that changes the price or the brand."]);

const EXPENSES = doc("Act as a senior front-end engineer. Build a personal expense tracker dashboard that feels calm, fast and clear.",
  ["Goal", "Help one person see where their money goes each month in under ten seconds.", "Make adding an expense take less than five seconds.", "All data stays on the device."],
  ["Tech stack", "React, TypeScript and Vite.", "Tailwind CSS and shadcn/ui components.", "Recharts for charts and date-fns for dates.", "Local storage through a small typed store with a version number."],
  ["Layout", "Left sidebar on desktop: Overview, Transactions, Budgets, Settings.", "Bottom tab bar on mobile.", "Top bar with the month picker and a prominent Add expense button.", "Content width capped at 1200 pixels."],
  ["Overview page", "Four summary cards: total spent, income, savings and days left in the month.", "Donut chart of spending by category with the percentage on hover.", "Line chart of daily spending compared with the previous month.", "List of the five largest expenses.", "A friendly insight sentence, for example: you spent 18 percent more on food than last month."],
  ["Transactions page", "Table with date, merchant, category, amount and a note.", "Search, category filter, date range filter and sort.", "Inline edit and delete with an undo toast.", "Select several rows to change their category at once.", "Export the current view to CSV."],
  ["Add expense form", "Amount, category, date, merchant and note.", "Amount field opens the numeric keypad on phones.", "Remember the last used category.", "Quick buttons for recurring items such as rent and subscriptions.", "Validate every field with clear messages."],
  ["Budgets", "Set a monthly limit for each category.", "Progress bars turn amber at 80 percent and red above 100 percent.", "Show how much is left per day for the rest of the month.", "Allow a rollover of unused budget."],
  ["States and polish", "Skeleton loaders and helpful empty states with a first step.", "Light and dark theme that follows the system.", "Smooth transitions of 150 to 250 milliseconds, and respect reduced motion.", "Keyboard shortcuts: N for new expense, slash to search."],
  ["Quality", "Responsive at 375, 768, 1024 and 1440 pixels.", "WCAG AA contrast and visible focus.", "Unit tests for the totals and budget maths.", "No console errors or warnings."],
  ["Deliverables", "The full project with a README.", "Twenty rows of realistic sample data, loaded by a Load demo data button.", "A short note on how to move the data to a real backend later."]);

const LOGIN = doc("You are a front-end engineer with a strong eye for detail. Build a clean, trustworthy login and sign up experience.",
  ["Goal", "Let a returning user sign in with one click and a new user join in under a minute.", "Never make the user guess what went wrong."],
  ["Tech stack", "React, TypeScript and Vite.", "Tailwind CSS, React Hook Form and Zod for validation.", "Supabase Auth with email and password, magic link and Google."],
  ["Layout", "Centred card, 420 pixels wide, on a soft gradient background.", "Logo on top, then the heading and one line of help text.", "On large screens a second panel shows a short product quote."],
  ["Sign in", "Continue with Google as the first and most visible button.", "A divider that says or use your email.", "Email and password fields with a show password toggle.", "Forgot password link under the password field.", "A primary Sign in button with a loading spinner."],
  ["Sign up", "Switch between Sign in and Sign up without leaving the page.", "Name, email and password with a live strength meter.", "A checkbox to accept the terms and the privacy policy, with links.", "Send a verification email and show a clear Check your inbox screen."],
  ["Errors and edge cases", "Inline messages under each field, never only a red border.", "Wrong password, unknown email, unverified email and rate limited have different messages.", "Offline state with a Try again button.", "Do not reveal whether an email exists on the reset screen."],
  ["Security", "Never log passwords or tokens.", "Redirect to the page the user came from after login.", "Session stored in a secure cookie, refreshed silently.", "Protect every private route and show a loading state while the session is checked."],
  ["Quality", "Fully keyboard accessible with correct labels and autocomplete attributes.", "Responsive at 375, 768, 1024 and 1440 pixels.", "Tests for validation and for the redirect after login."],
  ["Deliverables", "The pages, a reusable AuthCard component and a README with the Supabase setup steps."]);

const SAAS = doc("You are a staff engineer. Plan, then build, a project management web app for small teams, called Orbit. Work step by step and show the plan before writing code.",
  ["Goal", "A fast, keyboard friendly tool where a team of 5 to 20 people plans work in boards and sees progress at a glance.", "Simple enough to learn in five minutes."],
  ["Tech stack", "Next.js with the App Router and TypeScript.", "PostgreSQL with Prisma, and NextAuth for sign in.", "Tailwind CSS with Radix UI primitives.", "TanStack Query, dnd-kit for drag and drop, Zod for validation.", "Vitest and Playwright for tests."],
  ["Data model", "Workspace, Member, Project, Board, Column, Task, Comment, Label and Activity.", "A task has title, description, assignee, due date, priority, labels and an ordered position.", "Soft delete for tasks and projects.", "Every change writes an Activity row."],
  ["Core features", "Kanban board with drag and drop between columns, saved instantly with optimistic updates.", "Task side panel with markdown description, checklist, comments and attachments.", "List view and calendar view of the same tasks.", "Filters by assignee, label, priority and due date, saved as views.", "Command palette on Ctrl K for jumping and creating."],
  ["Team features", "Invite by email with a role: Owner, Admin, Member or Viewer.", "Mentions in comments create a notification.", "Notification bell with unread count, and a daily email digest.", "Real time updates when a teammate moves a card."],
  ["Reports", "Burndown chart per project.", "Workload view: open tasks per person.", "Overdue list with one click reschedule.", "Export a project to CSV."],
  ["Design", "Clean, dense and calm: neutral greys with one indigo accent.", "Inter font, 14 pixel base size, 8 pixel spacing grid.", "Full dark mode.", "Empty states with a clear first action.", "Motion kept under 200 milliseconds and disabled for reduced motion."],
  ["Non functional", "Pages load in under 1.5 seconds on a fast 3G connection.", "Server side permission checks on every action.", "Rate limit the public API.", "Accessible: keyboard drag and drop, screen reader announcements."],
  ["Testing", "Unit tests for permissions and ordering logic.", "End to end tests: sign up, create a project, move a task, invite a member."],
  ["Deliverables", "Folder structure first, then migrations, then the API, then the UI.", "A README with setup, scripts and environment variables.", "A seed script with one demo workspace.", "Stop after each milestone and wait for my approval."]);

const SHOP = doc("Act as a senior backend and front-end engineer. Build an online store with a storefront and an admin panel for a small apparel brand.",
  ["Goal", "Let customers browse, pay and track orders, and let the owner manage everything without code.", "Keep it fast and simple."],
  ["Tech stack", "Next.js, TypeScript and Tailwind CSS.", "PostgreSQL with Prisma.", "Razorpay for payments, with webhooks to confirm orders.", "Cloudinary for images and Resend for emails."],
  ["Storefront", "Home with a featured collection and new arrivals.", "Collection pages with filters for size, colour, price and sort.", "Product page with a gallery, size guide, stock status and related products.", "Wishlist saved to the account.", "Search with instant suggestions."],
  ["Cart and checkout", "Persistent cart for guests and signed in users.", "Address book, coupon codes and shipping charge by pincode.", "Cash on delivery for orders under a set amount.", "Idempotent payment confirmation so an order is never created twice.", "Order success page and an email with an invoice."],
  ["Orders", "Status flow: placed, packed, shipped, delivered, returned.", "Customer order page with a tracking timeline.", "Return request within 7 days, with a reason."],
  ["Admin panel", "Dashboard with sales, orders and low stock alerts.", "Products with variants, bulk edit and bulk image upload.", "Orders table with filters, status updates and a printable packing slip.", "Coupons and a simple customer list."],
  ["Quality", "Responsive at 375, 768, 1024 and 1440 pixels.", "Server side validation of every input.", "Tests for pricing, coupons and the payment webhook.", "Good SEO: titles, descriptions, product structured data and a sitemap."],
  ["Deliverables", "Working project with a README and a seed script of 30 products.", "A list of environment variables.", "Explain any decision that affects money or stock before you implement it."]);


export type AiApp = "gmail" | "lovable" | "ide" | "antigravity";
/** What is asked out loud (`ask`) and what is pasted (`out`: the email body, the prompt or the code). */
export interface AiExample { app: AiApp; ask: string; out: string; to?: string; subject?: string; project?: string; chat?: string; file?: string; before?: string[]; long?: boolean }

/** Hero examples (Gmail). To and Subject are already filled in; only the body is pasted. */
export const HERO_AI: AiExample[] = [
  { app: "gmail", ask: "Write an email to my team about the pricing meeting", to: "team@northwind.co", subject: "Pricing meeting follow up",
    out: "Hi team,\n\nThanks for joining the pricing meeting this morning. We agreed to keep the Pro plan at 499 per month and add a 20 percent discount on annual plans.\n\nI will share the revised deck by Friday. Please send any questions before Thursday evening.\n\nBest regards,\nAishwanth" },
  { app: "gmail", ask: "Tell Rahul the invoice is paid and ask him to confirm", to: "rahul@acme.com", subject: "Invoice payment confirmation",
    out: "Hi Rahul,\n\nI hope you are doing well. The payment for invoice 2041 was made today by bank transfer, and the reference number is on the attached receipt.\n\nCould you please confirm once it reaches your account, so I can close this on our side?\n\nThanks,\nAishwanth" },
  { app: "antigravity", ask: "Give me a prompt to build a project management app for small teams", out: SAAS, long: true },
  { app: "gmail", ask: "Reply to the client that the demo moved to Thursday at 3 PM", to: "client@bluepeak.io", subject: "Demo moved to Thursday",
    out: "Hello,\n\nI am writing to let you know that our product demo has moved to Thursday at 3 PM IST. We will walk through the new dashboard and answer any questions.\n\nPlease let me know if that time works for you, and I will send the meeting link right away.\n\nBest regards,\nAishwanth" },
  { app: "gmail", ask: "Ask the vendor for a quote for fifty laptops", to: "sales@techmart.com", subject: "Quote request for 50 laptops",
    out: "Hello,\n\nWe are planning to buy fifty laptops for our growing team. Could you share a quote with the specifications, warranty terms, bulk discount and expected delivery time?\n\nIf possible, please reply by Friday so we can finalise the order this month.\n\nThanks,\nAishwanth" },
  { app: "antigravity", ask: "Write a prompt for an online store with an admin panel for my clothing brand", out: SHOP, long: true },
];

/** Mode page and Key Features examples: Lovable prompts and code in an editor. */
export const MODE_AI: AiExample[] = [
  { app: "lovable", project: "Bakery site", chat: "What would you like to build?", ask: "Give me a prompt for a landing page for a bakery",
    out: BAKERY, long: true },
  { app: "ide", file: "validate.ts", before: ['import { log } from "./log";', ""], ask: "Write a function that checks if an email is valid",
    out: "function isEmail(s: string): boolean {\n  return /^\\S+@\\S+\\.\\S+$/.test(s);\n}" },
  { app: "lovable", project: "Expense tracker", chat: "Tell me what the app should do.", ask: "I need a prompt for a dashboard to track my expenses",
    out: EXPENSES, long: true },
  { app: "ide", file: "debounce.ts", before: ["// helpers", ""], ask: "Create a debounce function",
    out: "export function debounce(fn: () => void, ms = 300) {\n  let t: number;\n  return () => {\n    clearTimeout(t);\n    t = setTimeout(fn, ms);\n  };\n}" },
  { app: "lovable", project: "Login page", chat: "Describe the page you need.", ask: "Write me a prompt for a login page with Google sign in",
    out: LOGIN, long: true },
  { app: "ide", file: "read_rows.py", before: ["# csv helpers", ""], ask: "Write a Python function to read a CSV file and return the rows",
    out: "import csv\n\ndef read_rows(path):\n    with open(path, newline=\"\") as f:\n        return list(csv.DictReader(f))" },
];


const rawText = (s: GrammarSet) => s.raw.map((x) => x.w).join(" ");

export interface Script { rawN: number; cleanN: number; askN: number; outN: number }

/** All the typing of one demo, driven by the step. `kind` says which of the two demos is on screen. */
export function useScript(kind: "grammar" | "ai", step: number, set: GrammarSet, ai: AiExample, reduce: boolean, paused: boolean): Script {
  const gr = kind === "grammar";
  const rawN = useTyped(rawText(set), gr && step === 0, gr && step >= 1, GRAMMAR_STEPS_MS[0] - 1000, reduce, paused);
  const cleanN = useTyped(set.clean, gr && step === 2, gr && step >= 3, GRAMMAR_STEPS_MS[2] - 1000, reduce, paused);
  const askN = useTyped(ai.ask, !gr && step === 0, !gr && step >= 1, AI_STEPS_MS[0] - 1000, reduce, paused);
  const typed = useTyped(ai.out, !gr && step === 2, !gr && step >= 3, AI_STEPS_MS[2] - 800, reduce, paused);
  const outN = ai.long ? (!gr && step >= 2 ? ai.out.length : 0) : typed; // a long prompt is pasted in one go
  return { rawN, cleanN, askN, outN };
}

/* ===== the orb, the status label ===== */

export const STEP_LABELS = ["Listening", "Processing", "Pasting", "Done"];
const ORB: OrbState[] = ["listening", "processing", "done", "done"];
export const orbFor = (step: number): OrbState => ORB[step];
/** The dot colours of the desktop overlay (Overlay.css): listening, processing, pasting, success. */
const DOT = ["#e9d5ff", "#facc15", "#22c55e", "#22c55e"];

/** The label of the overlay: a dot that pulses, then the real state text. */
export const StatusPill = ({ step, reduce }: { step: number; reduce: boolean }) => (
  <div className="flex w-fit max-w-full items-center gap-2 rounded-full bg-[rgba(16,17,26,0.92)] px-3.5 py-2 text-[13px] font-semibold leading-none text-slate-50 shadow-[0_0_0_1px_rgba(255,255,255,0.1),0_14px_30px_-10px_rgba(10,6,60,0.7),inset_0_1px_0_rgba(255,255,255,0.12)]">
    <span
      className={`h-2 w-2 shrink-0 rounded-full ${step < 2 && !reduce ? "animate-pulse" : ""}`}
      style={{ background: DOT[step], boxShadow: `0 0 8px ${DOT[step]}` }}
      aria-hidden="true"
    />
    <motion.span key={STEP_LABELS[step]} className="truncate" initial={reduce ? false : { opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: EASE }}>
      {STEP_LABELS[step]}
    </motion.span>
  </div>
);

/* ===== Slack ===== */

/** A filler word: a line is drawn through it, then it fades. */
const Filler = ({ text, struck, index, reduce }: { text: string; struck: boolean; index: number; reduce: boolean }) => (
  <motion.span
    className="relative inline-block text-[#8a859c]"
    initial={false}
    animate={{ opacity: struck ? 0.45 : 1 }}
    transition={reduce ? { duration: 0 } : { duration: 0.5, delay: struck ? 0.35 + index * 0.2 : 0 }}
  >
    {text}
    <motion.i
      className="absolute -inset-x-0.5 top-[56%] block h-[2px] origin-left rounded-full bg-[#e01e5a]"
      initial={false}
      animate={{ scaleX: struck ? 1 : 0 }}
      transition={reduce ? { duration: 0 } : { duration: 0.32, ease: EASE, delay: struck ? index * 0.2 : 0 }}
    />
  </motion.span>
);

const RawText = ({ set, n, struck, reduce }: { set: GrammarSet; n: number; struck: boolean; reduce: boolean }) => {
  let off = 0;
  let fi = 0;
  return (
    <>
      {set.raw.map((t, i) => {
        const start = off;
        off += t.w.length + 1;
        const shown = t.w.slice(0, Math.max(0, n - start));
        if (!shown) return null;
        const el = t.f ? <Filler text={shown} struck={struck} index={fi++} reduce={reduce} /> : shown;
        return <Fragment key={i}>{i > 0 ? " " : ""}{el}</Fragment>;
      })}
    </>
  );
};

const Avatar = ({ tone, who }: { tone: string; who: string }) => (
  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] text-[13px] font-bold text-white" style={{ background: tone }} aria-hidden="true">{who[0]}</span>
);

/** The window frame shared by the apps: three dots and the app name. */
const TitleBar = ({ children, hero }: { children: ReactNode; hero: boolean }) => (
  <div className={`flex items-center gap-2 bg-[#f4f4f6] px-4 ${hero ? "h-11 sm:px-5" : "h-9"}`}>
    <span className="h-2.5 w-2.5 rounded-full bg-[#ff6159]" aria-hidden="true" /><span className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]" aria-hidden="true" /><span className="h-2.5 w-2.5 rounded-full bg-[#28c940]" aria-hidden="true" />
    <span className="ml-2 flex items-center gap-2 text-[12.5px] font-semibold text-[#4b4760]">{children}</span>
  </div>
);

/** Slack: the channel, the last messages and the message box the polished sentence lands in. */
export const SlackWindow = ({ step, set, script, reduce, hero = false }: { step: number; set: GrammarSet; script: Script; reduce: boolean; hero?: boolean }) => {
  const clean = step >= 2;
  const prior = hero ? set.prior : set.prior.slice(-1);
  return (
    <div className="overflow-hidden bg-white text-left text-[#17151d]" aria-label="Slack">
      <TitleBar hero={hero}><img src="/icons/slack.svg" alt="" width={16} height={16} className="h-4 w-4" draggable={false} />Slack</TitleBar>
      <div className="flex items-center gap-1.5 border-b border-[#efeef4] px-4 py-2 text-[13.5px] font-bold sm:px-5"><Hash className="h-3.5 w-3.5 text-[#6b6780]" aria-hidden="true" />{set.channel}</div>
      <div className={`space-y-3 overflow-hidden px-4 py-3 sm:px-5 ${hero ? "h-[150px]" : "h-[52px] py-2"}`}>
        {prior.map((m) => (
          <div key={m.who + m.text} className="flex items-start gap-2.5">
            <Avatar tone={m.tone} who={m.who} />
            <p className="min-w-0 text-[13.5px] leading-snug"><b>{m.who}</b> <span className="text-[#3d3950]">{m.text}</span></p>
          </div>
        ))}
      </div>
      <div className="px-3 pb-3 sm:px-4">
        <div className="overflow-hidden rounded-[10px] ring-1 ring-[#c9c7d1]">
          <div className="flex items-center gap-3 border-b border-[#efeef4] bg-[#f8f8fa] px-3 py-1.5 text-[#6b6780]" aria-hidden="true">
            <Bold className="h-3.5 w-3.5" /><Italic className="h-3.5 w-3.5" /><Link2 className="h-3.5 w-3.5" />
          </div>
          <div className={`overflow-hidden px-3 py-2 leading-[1.45] ${hero ? "h-[96px] text-[15px]" : "h-[68px] text-[14px]"}`} aria-label="Slack message box">
            {clean ? (
              <motion.p key="clean" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }} className="text-[#17151d]">
                {set.clean.slice(0, script.cleanN)}
                {step === 2 && <span className="caret" aria-hidden="true" />}
              </motion.p>
            ) : (
              <p className="text-[#8a859c]">Message #{set.channel}{step < 2 && <span className="caret" aria-hidden="true" />}</p>
            )}
          </div>
          <div className="flex items-center gap-3 px-3 py-1.5 text-[#6b6780]">
            <Plus className="h-4 w-4" aria-hidden="true" /><AtSign className="h-4 w-4" aria-hidden="true" />
            <motion.span
              className="ml-auto flex h-7 w-8 items-center justify-center rounded-md text-white"
              initial={false}
              animate={{ backgroundColor: clean ? "#007a5a" : "#e4e2ea", scale: step === 3 && !reduce ? [1.18, 1] : 1 }}
              transition={reduce ? { duration: 0 } : { duration: 0.45, ease: EASE }}
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            </motion.span>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ===== Gmail ===== */

/** The Gmail compose window. To and Subject are already filled in; the body is what gets pasted. */
export const GmailWindow = ({ step, ex, script, reduce, hero = false }: { step: number; ex: AiExample; script: Script; reduce: boolean; hero?: boolean }) => {
  const field = "flex items-center gap-3 border-b border-[#efeef4] px-4 text-[13.5px] sm:px-5";
  const inBody = step < 3;
  return (
    <div className="overflow-hidden bg-white text-left text-[#17151d]" aria-label="Gmail compose window">
      <div className={`flex items-center gap-2 bg-[#f2f6fc] px-4 text-[#3c4043] ${hero ? "h-11 sm:px-5" : "h-9"}`}>
        <img src="/icons/gmail.svg" alt="" width={16} height={16} className="h-4 w-4" draggable={false} />
        <span className="text-[12.5px] font-semibold">New message</span>
        <span className="ml-auto flex items-center gap-3 text-[#5f6368]" aria-hidden="true"><Minus className="h-3.5 w-3.5" /><X className="h-3.5 w-3.5" /></span>
      </div>
      <div className={`${field} ${hero ? "h-10" : "h-8"}`}>
        <span className="w-12 shrink-0 text-[#8a859c]">To</span>
        <span className="min-w-0 truncate font-medium" aria-label="To">{ex.to}</span>
      </div>
      <div className={`${field} ${hero ? "h-10" : "h-8"}`}>
        <span className="w-12 shrink-0 text-[#8a859c]">Subject</span>
        <span className="min-w-0 truncate font-medium" aria-label="Subject">{ex.subject}</span>
      </div>
      <div className={`overflow-hidden px-4 py-2.5 sm:px-5 ${hero ? "h-[276px] sm:h-[236px]" : "h-[136px]"}`}>
        <p className={`whitespace-pre-line leading-[1.5] text-[#17151d] ${hero ? "text-[13.5px] sm:text-[16px]" : "text-[12px]"}`} aria-label="Email body">
          {script.outN > 0 ? ex.out.slice(0, script.outN) : step === 1 ? (
            <span className="inline-flex gap-1 align-middle" aria-hidden="true"><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#7a63ff]" /><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#7a63ff] [animation-delay:150ms]" /><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#7a63ff] [animation-delay:300ms]" /></span>
          ) : null}
          {step === 2 && inBody && <span className="caret" aria-hidden="true" />}
        </p>
      </div>
      <div className="flex items-center gap-3 px-4 pb-3 sm:px-5">
        <motion.span
          className="rounded-full px-4 py-1.5 text-[12.5px] font-bold text-white"
          initial={false}
          animate={{ backgroundColor: step >= 3 ? "#0b57d0" : "#a8c7fa", scale: step === 3 && !reduce ? [1.1, 1] : 1 }}
          transition={reduce ? { duration: 0 } : { duration: 0.45, ease: EASE }}
        >Send</motion.span>
        <Paperclip className="h-4 w-4 text-[#5f6368]" aria-hidden="true" />
      </div>
    </div>
  );
};

/** A box that scrolls by itself (the pasted prompt is read from top to bottom) and can also be scrolled by hand. */
const ScrollBox = ({ run, ms, className, label, children }: { run: boolean; ms: number; className: string; label: string; children: ReactNode }) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!run) { el.scrollTop = 0; return; }
    const max = el.scrollHeight - el.clientHeight;
    if (max <= 0) return;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / ms);
      el.scrollTop = max * p;
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run, ms]);
  return <div ref={ref} className={`overflow-y-auto overscroll-contain [scrollbar-width:thin] ${className}`} aria-label={label}>{children}</div>;
};

/* ===== Lovable (a prompt box) ===== */

const Heart = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <defs><linearGradient id="lv" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#ff8a3d" /><stop offset="0.5" stopColor="#ff3d8b" /><stop offset="1" stopColor="#6d4aff" /></linearGradient></defs>
    <path d="M12 21s-7.5-4.6-9.6-9.2C.8 8.2 3 4.5 6.6 4.5c2 0 3.6 1 5.4 3 1.8-2 3.4-3 5.4-3 3.6 0 5.8 3.7 4.2 7.3C19.500 16.400 12 21 12 21z" fill="url(#lv)" />
  </svg>
);

/** Lovable: a chat with a prompt box. The polished prompt is pasted into the box. */
export const PromptWindow = ({ step, ex, script, reduce }: { step: number; ex: AiExample; script: Script; reduce: boolean }) => (
  <div className="flex h-full flex-col overflow-hidden bg-[#fbf9ff] text-left text-[#17151d]" aria-label="Lovable">
    <div className="flex h-9 shrink-0 items-center gap-2 border-b border-[#eee9fb] bg-white px-4">
      <Heart /><span className="text-[12.5px] font-bold">Lovable</span><span className="text-[12.5px] text-[#8a859c]">/ {ex.project}</span>
    </div>
    <div className="flex min-h-0 flex-1 items-start gap-2.5 overflow-hidden px-4 pt-2.5">
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white shadow-[0_2px_8px_-2px_rgba(80,40,200,0.35)]"><Heart size={14} /></span>
      <p className="rounded-[14px] rounded-tl-[4px] bg-white px-3.5 py-1.5 text-[12.5px] text-[#3d3950] shadow-[0_6px_16px_-10px_rgba(60,40,180,0.45)]">{ex.chat}</p>
    </div>
    <div className="m-3 mt-2 shrink-0 rounded-[18px] bg-white p-3 shadow-[0_14px_34px_-18px_rgba(70,40,200,0.55)] ring-1 ring-[#e3def5]">
      <ScrollBox run={step >= 2 && !reduce} ms={5400} label="Lovable prompt box" className="h-[96px] whitespace-pre-wrap pr-1 text-[12px] leading-[1.5]">
        {script.outN > 0 ? <span>{ex.out.slice(0, script.outN)}</span> : <span className="text-[#a29db4]">Ask Lovable to build something…{step < 2 && <span className="caret" aria-hidden="true" />}</span>}
      </ScrollBox>
      <div className="mt-1 flex items-center gap-2 text-[#6b6780]">
        <Plus className="h-4 w-4" aria-hidden="true" /><span className="rounded-full bg-[#f3f0ff] px-2.5 py-1 text-[11.5px] font-semibold text-[#4b34e6]">Chat</span>
        <motion.span
          className="ml-auto flex h-8 w-8 items-center justify-center rounded-full text-white"
          initial={false}
          animate={{ backgroundColor: step >= 3 ? "#17151d" : "#e4e2ea", scale: step === 3 && !reduce ? [1.18, 1] : 1 }}
          transition={reduce ? { duration: 0 } : { duration: 0.45, ease: EASE }}
        ><ArrowUp className="h-4 w-4" aria-hidden="true" /></motion.span>
      </div>
    </div>
  </div>
);

/* ===== Antigravity: an editor with the agent side panel ===== */

const AG_CODE = ["import express from \"express\";", "import { router } from \"./routes\";", "", "const app = express();", "app.use(express.json());", "app.use(\"/api\", router);", "", "app.get(\"/health\", (_req, res) => {", "  res.json({ ok: true });", "});", "", "app.listen(3000);"];

/** Antigravity: the editor on the left and the agent side panel on the right. The huge prompt is pasted into the panel at once. */
export const AntigravityWindow = ({ step, ex, script, reduce }: { step: number; ex: AiExample; script: Script; reduce: boolean }) => (
  <div className="flex h-[460px] flex-col overflow-hidden bg-[#1b1b21] text-left sm:h-[420px]" aria-label="Antigravity">
    <div className="flex h-11 shrink-0 items-center gap-2 bg-[#2a2a31] px-4 sm:px-5">
      <span className="h-2.5 w-2.5 rounded-full bg-[#ff6159]" aria-hidden="true" /><span className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]" aria-hidden="true" /><span className="h-2.5 w-2.5 rounded-full bg-[#28c940]" aria-hidden="true" />
      <span className="ml-2 flex items-center gap-1.5 text-[12.5px] font-semibold text-[#d7d9e0]"><img src="/icons/antigravity.jpg" alt="" width={18} height={18} className="h-[18px] w-[18px] rounded-[4px]" draggable={false} />Antigravity</span>
    </div>
    <div className="flex min-h-0 flex-1">
      <div className="hidden w-[46%] flex-col border-r border-white/10 sm:flex">
        <div className="flex h-9 shrink-0 items-center bg-[#23232a] px-3"><span className="rounded-md bg-[#1b1b21] px-3 py-1 font-mono text-[12px] text-[#e7e8ee]">server.ts</span></div>
        <div className="flex-1 overflow-hidden px-3 py-3">
          {AG_CODE.map((l, i) => <div key={i} className="flex whitespace-pre font-mono text-[12px] leading-[20px]"><span className="w-6 shrink-0 select-none pr-3 text-right text-[#5f5f6c]">{i + 1}</span><span className="text-[#c9ccd6]">{l}</span></div>)}
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col bg-[#17171c]">
        <div className="flex h-9 shrink-0 items-center justify-between border-b border-white/10 px-3.5">
          <span className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#e7e8ee]"><img src="/icons/antigravity.jpg" alt="" width={14} height={14} className="h-3.5 w-3.5 rounded-[3px]" draggable={false} />Agent</span>
          <span className="rounded-full bg-[#2a2a36] px-2.5 py-0.5 text-[11px] font-semibold text-[#a9b8ff]">Planning</span>
        </div>
        <div className="min-h-0 flex-1 overflow-hidden px-3.5 pt-3">
          <p className="w-fit max-w-full rounded-[12px] rounded-tl-[3px] bg-[#25252d] px-3 py-1.5 text-[12.5px] text-[#c9ccd6]">Workspace is ready. What should we build?</p>
        </div>
        <div className="m-3 mt-2 shrink-0 rounded-[14px] bg-[#25252d] p-2.5 ring-1 ring-white/10">
          <ScrollBox run={step >= 2 && !reduce} ms={5400} label="Antigravity prompt box" className="h-[190px] whitespace-pre-wrap pr-1 text-[11.5px] leading-[1.5] text-[#e7e8ee] sm:h-[200px]">
            {script.outN > 0 ? <span>{ex.out.slice(0, script.outN)}</span> : <span className="text-[#7c7c8a]">Plan, @ for context, / for commands{step < 2 && <span className="caret" aria-hidden="true" />}</span>}
          </ScrollBox>
          <div className="mt-1.5 flex items-center gap-2 text-[#8d8d9c]">
            <Plus className="h-4 w-4" aria-hidden="true" /><span className="rounded-full bg-[#2f2f3a] px-2.5 py-0.5 text-[11px] font-semibold text-[#c9ccd6]">Fast</span>
            <motion.span
              className="ml-auto flex h-7 w-7 items-center justify-center rounded-full"
              initial={false}
              animate={{ backgroundColor: step >= 3 ? "#ffffff" : "#3a3a46", color: step >= 3 ? "#17171c" : "#8d8d9c", scale: step === 3 && !reduce ? [1.18, 1] : 1 }}
              transition={reduce ? { duration: 0 } : { duration: 0.45, ease: EASE }}
            ><ArrowUp className="h-4 w-4" aria-hidden="true" /></motion.span>
          </div>
        </div>
      </div>
    </div>
  </div>
);

/* ===== a code editor ===== */

/** An editor: the file is open, the cursor is on an empty line, and the code is pasted there. */
export const CodeWindow = ({ step, ex, script }: { step: number; ex: AiExample; script: Script }) => {
  const before = ex.before ?? [];
  const typed = ex.out.slice(0, script.outN).split("\n");
  const shown = script.outN > 0 ? typed : [""];
  const row = "flex min-h-[20px] whitespace-pre font-mono text-[12.5px] leading-[20px]";
  const num = (n: number) => <span className="w-7 shrink-0 select-none pr-3 text-right text-[#6c6c7a]">{n}</span>;
  const color = (l: string) => (/^\s*(\/\/|#)/.test(l) ? "text-[#7f8aa0]" : "text-[#d7d9e0]");
  return (
    <div className="flex h-full flex-col overflow-hidden bg-[#1e1e24] text-left" aria-label="Code editor">
      <div className="flex h-9 shrink-0 items-center gap-2 bg-[#2a2a31] px-4">
        <span className="h-2.5 w-2.5 rounded-full bg-[#ff6159]" aria-hidden="true" /><span className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]" aria-hidden="true" /><span className="h-2.5 w-2.5 rounded-full bg-[#28c940]" aria-hidden="true" />
        <span className="ml-3 rounded-md bg-[#1e1e24] px-3 py-1 font-mono text-[12px] text-[#e7e8ee]">{ex.file}</span>
      </div>
      <div className="flex-1 overflow-hidden px-3 py-3" aria-label="Code editor text">
        {before.map((l, i) => <div key={i} className={row}>{num(i + 1)}<span className={color(l)}>{l}</span></div>)}
        {shown.map((l, i) => (
          <div key={i} className={`${row} -mx-3 px-3 ${script.outN > 0 ? "bg-[#1f3a2c]" : ""}`}>
            {num(before.length + i + 1)}<span className={color(l)}>{l}</span>
            {step === 2 && i === shown.length - 1 && <span className="caret" aria-hidden="true" />}
            {script.outN === 0 && step < 2 && i === 0 && <span className="caret" aria-hidden="true" />}
          </div>
        ))}
      </div>
    </div>
  );
};

/* ===== the overlay: what was said, the orb, the label ===== */

/** What was said, in a bubble above the orb. In Grammar the filler words are struck out while it is processed. */
const Caption = ({ kind, set, ai, script, step, reduce }: { kind: "grammar" | "ai"; set: GrammarSet; ai: AiExample; script: Script; step: number; reduce: boolean }) => {
  const shown = kind === "grammar" ? script.rawN > 0 : script.askN > 0;
  return (
    <div className="flex min-h-[48px] w-full items-center justify-center" aria-label="What you said">
      <p className={`max-w-full rounded-[16px] bg-white/85 px-3.5 py-1.5 text-center text-[12.5px] leading-snug text-[#3d3950] shadow-[0_8px_20px_-12px_rgba(50,30,170,0.6)] transition-opacity duration-300 sm:text-[13px] ${shown ? "opacity-100" : "opacity-0"}`}>
        {kind === "grammar" ? (
          <RawText set={set} n={script.rawN} struck={step >= 1} reduce={reduce} />
        ) : (
          <>&ldquo;{ai.ask.slice(0, script.askN)}{script.askN >= ai.ask.length ? "\u201d" : ""}</>
        )}
      </p>
    </div>
  );
};

/** Below the app window, on the panel: what was said, the Juskoe orb, and its state label. Nothing else. */
export const OrbDock = ({ step, kind, reduce, set, ai, script, size = 70 }: { step: Step; kind: "grammar" | "ai"; reduce: boolean; set: GrammarSet; ai: AiExample; script: Script; size?: number }) => (
  <div data-orb-dock className="pointer-events-none mx-auto mt-2 flex w-full max-w-[520px] flex-col items-center gap-1.5">
    <Caption kind={kind} set={set} ai={ai} script={script} step={step} reduce={reduce} />
    <JuskoeOrb state={orbFor(step)} size={size} />
    <StatusPill step={step} reduce={reduce} />
  </div>
);

/** The app window for an AI example. */
export const AiWindow = ({ ex, step, script, reduce, hero = false }: { ex: AiExample; step: number; script: Script; reduce: boolean; hero?: boolean }) =>
  ex.app === "gmail" ? <GmailWindow step={step} ex={ex} script={script} reduce={reduce} hero={hero} /> : ex.app === "lovable" ? <PromptWindow step={step} ex={ex} script={script} reduce={reduce} /> : ex.app === "antigravity" ? <AntigravityWindow step={step} ex={ex} script={script} reduce={reduce} /> : <CodeWindow step={step} ex={ex} script={script} />;

/* ===== the two demos ===== */

interface DemoProps {
  /** Called once, after the last step has been held. Without it the demo starts over with the next example. */
  onDone?: () => void;
  /** Holds the timeline where it is (for example while the pointer is over the panel). */
  paused?: boolean;
}

/** With `onDone` (Key Features) each play starts on the next example; otherwise a demo starts on the first. */
const startCounter = { grammar: 0, ai: 0 };
const useStart = (kind: "grammar" | "ai", len: number, hasDone: boolean) => useState(() => (hasDone ? startCounter[kind]++ % len : 0))[0];

const windowFrame = "h-[280px] overflow-hidden rounded-[20px] bg-white shadow-[0_24px_46px_-22px_rgba(30,20,140,0.75)]";

/** Grammar mode: speak a messy sentence in Slack, get a polished one pasted into the message box. */
export const GrammarDemo = ({ onDone, paused = false }: DemoProps) => {
  const reduce = !!useReducedMotion();
  const step = useTimeline(GRAMMAR_STEPS_MS, { reduce, paused, onDone }) as Step;
  const cycle = useCycle(step);
  const start = useStart("grammar", MODE_GRAMMAR_SETS.length, !!onDone);
  const set = MODE_GRAMMAR_SETS[(start + cycle) % MODE_GRAMMAR_SETS.length];
  const script = useScript("grammar", step, set, MODE_AI[0], reduce, paused);
  return (
    <div className="flex w-full flex-col" data-demo="grammar" data-step={step}>
      <div className={windowFrame}><SlackWindow step={step} set={set} script={script} reduce={reduce} /></div>
      <OrbDock step={step} kind="grammar" reduce={reduce} set={set} ai={MODE_AI[0]} script={script} />
    </div>
  );
};

/** AI mode: you ask for something out loud, and the finished result is pasted into a prompt box or a code editor. */
export const AiDemo = ({ onDone, paused = false }: DemoProps) => {
  const reduce = !!useReducedMotion();
  const step = useTimeline(AI_STEPS_MS, { reduce, paused, onDone }) as Step;
  const cycle = useCycle(step);
  const start = useStart("ai", MODE_AI.length, !!onDone);
  const ex = MODE_AI[(start + cycle) % MODE_AI.length];
  const script = useScript("ai", step, MODE_GRAMMAR_SETS[0], ex, reduce, paused);
  return (
    <div className="flex w-full flex-col" data-demo="ai" data-step={step}>
      <div className={windowFrame}><AiWindow ex={ex} step={step} script={script} reduce={reduce} /></div>
      <OrbDock step={step} kind="ai" reduce={reduce} set={MODE_GRAMMAR_SETS[0]} ai={ex} script={script} />
    </div>
  );
};

/** The lavender panel the demos sit in on the mode pages (Key Features has its own panel with the same look). */
export const DemoPanel = ({ children, label }: { children: ReactNode; label: string }) => (
  <div className="relative mx-auto w-full max-w-[520px] overflow-hidden rounded-[32px] p-4 shadow-[0_40px_80px_-44px_rgba(60,40,180,0.6)] sm:p-7" style={{ background: "linear-gradient(160deg, #cfcbff 0%, #b8b2ff 55%, #a59dff 100%)" }} role="img" aria-label={label}>
    <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/35 blur-3xl" aria-hidden="true" />
    <div className="relative">{children}</div>
  </div>
);





