import { Helmet } from "react-helmet-async";
import PageShell from "@/components/PageShell";
import { LegalSection } from "@/components/pages/PageBits";

interface PolicySection {
  id: string;
  title: string;
  paragraphs?: string[];
  bullets?: string[];
}

/**
 * Mirrors the policy shown inside the Juskoe 1.0.1 app (src/renderer/legal/privacyPolicy.ts).
 * If the app's policy changes, change this text in the same edit.
 */
const UPDATED = "November 12, 2026";
const POLICY: PolicySection[] = [
    {
        id: 'summary',
        title: 'The short version',
        bullets: [
            'Juskoe listens only while you hold or lock the listening shortcut, or while a meeting you started is recording. It never listens in the background.',
            'Dictation audio is sent to be turned into text and is not kept. Meeting audio is kept on your computer only until its transcript is ready, then deleted.',
            'Your notes, meetings, memories and chats are stored on your computer. They are uploaded only if you are on Pro and switch on Cloud Sync.',
            'We count how the app is used (how many times, which mode, how long). We never send what you said or wrote in those counts. You can turn this off.',
            'You can see, edit and delete everything Juskoe remembers, and delete all your data from Settings > Privacy.',
        ],
    },
    {
        id: 'voice',
        title: 'Your voice when you dictate',
        paragraphs: [
            'When you hold the listening shortcut (or lock it with a double-tap), Juskoe records from your microphone. When you release or stop, the recording is sent over an encrypted connection to the Juskoe server, which passes it to an AI model that turns it into clean text. The result is pasted where your cursor is.',
            'The audio is held in memory while it is recorded and sent. Juskoe does not save dictation audio to disk and does not keep it on its servers. The AI provider processes it under its own terms.',
            'Along with your speech, Juskoe sends the information the AI needs to write well: the name of the app you are typing in and the first part of its window title (to match tone, for example email or chat), any text you selected for a rewrite, your dictionary words, your snippets, your writing style, your own instructions, the date and time, and, when relevant, a few things Juskoe remembers about you. Window titles can contain private words, such as an email subject. You can stop Juskoe sharing the window title in Settings > Privacy; it then uses only the app name.',
            'If the voice is too unclear, Juskoe tells you instead of pasting a guess.',
        ],
    },
    {
        id: 'meetings',
        title: 'Meetings and notes',
        paragraphs: [
            'Meetings only record after you start one and confirm the notice. In an online meeting Juskoe records your microphone and the sound your computer plays. It does not join the call, does not appear as a participant, and does not read anyone else\'s account.',
            'You are responsible for telling the other people that you are recording and for following the rules where you live. Juskoe shows a clear indicator for as long as it records.',
            'Meeting audio is written to a temporary folder on your computer and cut into pieces. Each piece is sent for transcription like dictation. When the transcript is complete, the temporary audio is deleted. If something fails, the audio stays until it can be retried, then is cleaned up automatically.',
            'The transcript, summary, decisions and action items are stored on your computer. Speaker names appear only when someone said their own name in the meeting or when you typed it. Juskoe does not identify people by their voice.',
            'Notes you speak or type are stored on your computer. The words as first saved are kept unchanged. When you edit a note, the earlier version is kept in its history.',
        ],
    },
    {
        id: 'memory',
        title: 'Memory and Ask Juskoe',
        paragraphs: [
            'To answer questions like "what did I decide last Tuesday?", Juskoe keeps short summaries and facts taken from your notes and meetings, next to the originals. They are built automatically, with no setup, and stored on your computer. In AI mode (when you ask Juskoe to write or answer something) they, and short summaries of your recent requests, meetings and notes, are sent along so the answer fits you. Dictation and grammar fixes do not use them.',
            'When you ask a question, Juskoe sends your question and a few relevant excerpts to the AI so it can answer. It is told to answer only from those excerpts. If the answer is not in your records, it says so.',
            'If you delete a note or a meeting, the summaries and facts that came only from it are deleted too. Things you told Juskoe to remember on purpose stay until you delete them.',
        ],
    },
    {
        id: 'account',
        title: 'Your account and payments',
        paragraphs: [
            'To sign in we store your email address, your name and picture if you use Google sign-in, your plan, and basic usage counters (for example how many AI uses you had today). Accounts are managed with Supabase.',
            'Payments are handled by Razorpay. Juskoe never sees your card or UPI details. We keep the subscription status and payment references needed to give you Pro.',
        ],
    },
    {
        id: 'sync',
        title: 'Cloud Sync (Pro, off by default)',
        paragraphs: [
            'If you are on Pro and switch on Cloud Sync, Juskoe uploads your notes, finished meetings (transcript, summary, decisions, action items, speaker names) and memories to your account so they appear on your other devices. Dictionary words and snippets sync too. Audio is never uploaded. Chats are not synced.',
            'Your synced data is stored with Supabase, protected by access rules so that only your signed-in account can read it, and encrypted while stored. It is not end-to-end encrypted, which means Juskoe\'s servers can technically read it. We do not look at it.',
            'When you delete something on one device it is deleted on your others. Turning Cloud Sync off stops uploads. Delete all your data (Settings > Privacy) to also remove what was uploaded.',
        ],
    },
    {
        id: 'stats',
        title: 'Usage statistics (on by default, you can turn them off)',
        paragraphs: [
            'Juskoe sends simple counts so we can see whether the app works and is used: that the app opened, that you signed in, which mode you used, how many words, how long it took, whether the result passed Juskoe\'s quality check and a short reason if not, an estimate of AI usage, meeting length, and error codes. Each count is tied to a random device number and, when you are signed in, to your account.',
            'These counts never contain what you said, wrote, transcribed, selected, or any file name, window title, or name of a person. The server rejects anything that is not on a fixed list.',
            'Turn this off in Settings > Privacy and Juskoe stops collecting and sending them.',
        ],
    },
    {
        id: 'ai',
        title: 'Who processes your data',
        bullets: [
            'Supabase (database, sign-in, and the Juskoe server functions), in the Singapore region.',
            'Google (Vertex AI / Gemini) turns speech into text and writes the results. If it is unavailable, text-only requests may go to OpenRouter or Google AI Studio. Audio is only sent to Google.',
            'Razorpay processes payments.',
            'Each provider handles data under its own terms. Juskoe does not sell your data and does not show ads.',
        ],
    },
    {
        id: 'local',
        title: 'What stays on your computer',
        paragraphs: [
            'Your library (notes, meetings, memories, chats, history) is a database in Juskoe\'s folder in your user profile, separate for each account. Juskoe makes safety backups of it in the same folder. Uninstalling the app does not always remove that folder; delete all your data first if you want it gone.',
        ],
    },
    {
        id: 'control',
        title: 'Your choices',
        bullets: [
            'Remove what was learned from something: delete that note or meeting (Notes page). Things you told Juskoe to remember on purpose are removed by Delete all my data.',
            'Edit or delete any note or meeting: Notes page.',
            'Turn usage statistics off, or stop sharing window titles: Settings > Privacy.',
            'Delete all your data on this device (and in the cloud if you synced): Settings > Privacy > Delete all my data.',
            "Delete your account or ask a question about your data: write to support@juskoe.com.",
        ],
    },
    {
        id: 'children',
        title: 'Children',
        paragraphs: ['Juskoe is not for children under 13, or under the age of digital consent where you live. If you think a child has an account, write to us and we will remove it.'],
    },
    {
        id: 'changes',
        title: 'Changes and contact',
        paragraphs: [
            'If this policy changes in a way that matters, Juskoe will show you the new version in the app before it applies.',
            "Questions, requests, complaints: support@juskoe.com.",
        ],
    },
];

const Privacy = () => {
  return (
    <>
      <Helmet>
        <title>Privacy Policy | Juskoe</title>
        <meta name="description" content="What Juskoe does with your voice, your text and your data, in plain words: dictation, meetings, memory, Pro cloud sync, usage counts and deletion." />
        <meta name="robots" content="index, follow" />
        <meta property="og:title" content="Privacy Policy | Juskoe" />
        <meta property="og:description" content="What Juskoe does with your voice, your text and your data." />
        <meta property="og:url" content="https://juskoe.com/privacy" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Juskoe" />
        <meta property="og:image" content="https://juskoe.com/juskoe-logo.png" />
        <meta name="twitter:card" content="summary_large_image" />
        <link rel="canonical" href="https://juskoe.com/privacy" />
      </Helmet>

      <PageShell eyebrow="Legal" title={["Privacy policy"]} lead={`Last updated ${UPDATED}. This explains what Juskoe does with your voice, your text and your data. It is written to be read.`}>
        <div className="mx-auto max-w-3xl px-5 py-16 md:py-24">
          {POLICY.map((section, i) => (
            <LegalSection key={section.id} id={section.id} title={section.title} paragraphs={section.paragraphs} bullets={section.bullets} index={i} />
          ))}
          <p className="mt-16 text-sm text-[#4b4760]">Contact: support@juskoe.com</p>
        </div>
      </PageShell>
    </>
  );
};

export default Privacy;
