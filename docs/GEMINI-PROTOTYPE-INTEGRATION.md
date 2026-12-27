# ASTvibe Study AI — Gemini Prototype Integration

Target branch: `feat/supabase-gemini-server-backend`  
Preview environment: Vercel Preview for this branch  
Product source of truth: Gemini handoff document + latest `ASTvibe Study AI — Interactive Preview.html`

## Integration principles

1. Preserve the Gemini prototype's visual language, page structure, interactions, and feature set.
2. Keep the existing Next.js App Router, Supabase Auth, server-side Gemini calls, private-schema persistence, RLS, and AI quota reservation/finalization architecture.
3. Browser storage is limited to presentation preferences and non-authoritative session UI metadata. Mission content, lesson progress, quiz grading, notes, flashcard mastery, EXP, streak, and AI usage remain server-authoritative.
4. Do not merge this branch into `main` or deploy Production without explicit approval.
5. Do not expose Gemini API keys or Supabase service-role credentials in browser code.

## Product feature mapping

| Gemini prototype feature | Current implementation |
|---|---|
| Public landing page | `public/landing.html`, rendered through `renderBeranda`; root route redirects here |
| Signed-in landing redirect | Landing controller checks the Supabase session and redirects signed-in users to `/app.html` |
| Google + email login | `app/login/login-form.tsx`; Google OAuth uses Supabase Auth, email sign-in/sign-up remains secondary |
| Dashboard | EXP/level/rank band, four KPI cards, latest Mission shortcuts, and recent EXP activity |
| Mission management | Cloud Mission list, progress statistics, real-time title/topic search, group filters, quick actions, edit and delete |
| Mission groups | Existing Supabase group endpoints and ownership-checked RPCs |
| Mission generation | `POST /api/generate-mission`; 12–15 title outline + exactly 3 initial lessons, each with 3 required quiz questions |
| Lesson generation | `POST /api/generate-lessons`; append exactly 2 lessons, respecting outline order and completion gating |
| Lesson workspace | Lesson map, locked states, next-outline preview, reading progress, text-size controls, practical-example copy, group selector, progress pill |
| Required lesson quiz | `POST /api/submit-quiz`; 3 questions, pass at 2/3, unlimited retries, answer explanation after passing |
| Quick Notes | `/api/notes`; autosaved to the signed-in user's account |
| Flashcards | 3D flip cards generated from unlocked lesson key terms; shuffle, unmastered filter, and persisted mastery |
| Cheat Sheet | Terms + personal notes from unlocked lessons; copy text and browser print / Save as PDF |
| Quiz Sulit | `POST /api/generate-quiz-batch` and `POST /api/submit-hard-quiz`; 3 HOTS questions per batch, up to 4 batches per session |
| Limit AI | `GET /api/ai-usage`; total 20/day, Mission 3/day, +2 Lesson 8/day, Quiz Sulit 9/day, Asia/Makassar reset countdown and usage history |
| EXP and streak | Server-side event log, level formula, rank thresholds, and daily streak updates |

## EXP rules

- Lesson quiz pass: +40 EXP for 2/3, +60 EXP for 3/3; one award per lesson.
- Quiz Sulit: +25 EXP per correct answer and +20 EXP bonus for 3/3 in a batch.
- Generate Mission: +25 EXP.
- Generate +2 Lesson: +15 EXP.
- Personal note: +10 EXP once per lesson when trimmed content is at least 12 characters.
- Flashcard mastered: +5 EXP once per card.
- EXP required for the next level: `100 + (level - 1) * 50`.
- Rank thresholds from the prototype: Lv.1 Pemula Curi Start; Lv.2 Pembelajar Aktif; Lv.3 Penakluk Silabus; Lv.5 Strategis Kuliah; Lv.7 Master Curi Start; Lv.10 Grandmaster Akademik.

## Existing database mapping

The live project already has a hardened private-schema architecture. Avoid creating duplicate tables merely to match the prototype's public table names.

| Product concept | Existing Supabase storage |
|---|---|
| Mission groups | `private.mission_groups` |
| Missions and outline | `private.missions` |
| Lessons | `private.lessons` |
| Required lesson quizzes | `private.lesson_quizzes` |
| Quiz attempts | `private.lesson_quiz_attempts` |
| EXP event history | `public.ast_study_ai_xp_events` |
| Daily streak | `public.ast_study_ai_streaks` |
| Personal lesson notes | `public.ast_study_ai_notes` |
| Flashcard mastery | `public.astvibe_flashcard_progress` |
| AI usage and quota ledger | `private.ai_usage_logs` |
| User identity/name/avatar | Supabase Auth user metadata |
| Reading-size preference | Browser preference storage |

## Server/API additions

- `GET /api/dashboard`: profile metadata, EXP total, streak, recent EXP activity.
- `GET /api/ai-usage`: server-side quota summary and usage logs.
- `POST /api/generate-quiz-batch`: real Gemini generation and server persistence.
- `POST /api/submit-hard-quiz`: authoritative grading and EXP awards.
- `GET/POST /api/notes`: retrieve and autosave lesson notes.
- `GET/POST /api/flashcards/progress`: retrieve and update mastery.
- `PATCH /api/missions/:missionId`: edit mission details.
- Existing mission/group/lesson/quiz APIs remain the source of truth.

## Database and quota safeguards

- AI quota is reserved before Gemini is called and finalized after the request.
- Mission, lesson, and hard-quiz persistence RPCs require a matching dispatched AI usage reservation.
- EXP awards validate that their source refers to a real user-owned Mission/AI usage, saved note, or mastered flashcard. Arbitrary client-supplied UUIDs cannot mint EXP.
- Lesson quiz grading, hard-quiz grading, note persistence, and flashcard mastery validate ownership with the authenticated user.
- Private tables retain their RLS isolation. Flashcard progress has explicit owner-only RLS policies.
- Gemini API keys remain server-only.
- The AI quota Edge Function is deployed with reserve, dispatch, finalize, summary, and usage-detail actions.

## Data-contract adaptation

The database/API mapper and the prototype use slightly different field names. Keep the adaptation at the UI boundary; do not rename database columns to match frontend labels. In particular, normalize quiz arrays, lock state, last attempt details, one-based lesson display order, and practical-example fields before rendering.

## Current validation and remaining blockers

- Supabase migrations through `20261227001000_quota_guard_mission_writes` have been applied.
- Supabase security/performance/health checks currently report two warning categories: leaked-password protection is disabled in Auth, and authenticated users can execute ownership-checked SECURITY DEFINER RPCs. The latter functions must continue validating `auth.uid()`, source ownership, and quota reservations; do not blindly revoke them while the app still calls them.
- Google OAuth UI/code is wired, but the Google provider credentials and Supabase redirect allowlist still need verification in Supabase Auth settings. No Google client secret is stored in the repository.
- The latest GitHub changes are on this Preview branch. Vercel's free daily deployment API limit was reached, so a Preview build of the newest commits could not be triggered. The last READY Preview deployment is older than the current branch head and is not proof of the latest integration.
- The `main` branch does not contain the Next.js `package.json`; Production builds from `main` fail with “No Next.js version detected”. Do not merge or deploy until the repository's production branch strategy is deliberately resolved.
- No authenticated end-to-end test has yet verified Google sign-in, Mission generation, lesson gating, EXP, Quiz Sulit, notes, flashcards, and quota UI on the newest Preview build.

## Release checklist

- [ ] Verify Google OAuth provider credentials and allowed redirect URLs in Supabase Auth.
- [ ] Enable Supabase leaked-password protection.
- [ ] Wait for the Vercel daily deployment limit to reset, then build the latest Preview branch.
- [ ] Run the full authenticated end-to-end test matrix.
- [ ] Review remaining Supabase SECURITY DEFINER warnings and confirm each exposed function has strict ownership/source validation.
- [ ] Obtain explicit approval before merging into `main` or deploying Production.
