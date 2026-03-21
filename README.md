# Signal Notes

Mobile-first note capture for:

- manual note entry
- live browser audio capture
- uploaded audio recordings
- optional AI improvement that keeps the original note intact

## Stack

- Next.js App Router + TypeScript
- Tailwind CSS
- Supabase auth, database, and storage
- Gemini or OpenAI transcription + note refinement

## Quick start

1. Copy `.env.example` to `.env.local`.
2. Fill in your Supabase values and the API key for your chosen AI provider.
3. Run `supabase/schema.sql` in your Supabase SQL editor.
4. Install dependencies with `npm.cmd install`.
5. Start the app with `npm.cmd run dev`.

Never store real secrets in `.env.example`. Keep them in `.env.local`, which is already ignored.

## Environment variables

- `NEXT_PUBLIC_APP_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY` as an alias for the Supabase key above
- `AI_PROVIDER` set to `openai` or `gemini`
- `GEMINI_API_KEY`
- `GEMINI_MODEL`
- `GEMINI_TRANSCRIPTION_MODEL`
- `OPENAI_API_KEY`
- `OPENAI_NOTE_MODEL`
- `OPENAI_TRANSCRIPTION_MODEL`

The app now surfaces setup state early and lists any missing required environment values on the setup screen. Only the key for the selected AI provider is required.

## Core flows

- `POST /api/notes`: create manual notes or empty audio sessions
- `PATCH /api/notes/:id`: edit the original note source after save
- `POST /api/notes/:id/audio`: upload recorded or selected audio
- `POST /api/notes/:id/transcribe`: create a raw transcript from stored audio
- `POST /api/notes/:id/improve`: create a suggested improved note
- `PATCH /api/notes/:id/accept-version`: switch between original and improved

## Future meeting adapters

The note schema already stores:

- `source_type`
- `source_provider`
- `source_metadata`

That keeps the capture and review pipeline ready for future Zoom, Google Meet, or Teams ingestion without changing the note UI model.
