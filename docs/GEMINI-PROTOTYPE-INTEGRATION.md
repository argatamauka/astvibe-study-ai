# Gemini Prototype Integration Map

Target branch: `feat/gemini-design-backend-integration`
Base: `feat/supabase-gemini-server-backend`

## Integration rule

Use the Gemini HTML prototype as the UI/interaction source. Keep Next.js App Router, Supabase Auth, server-side Gemini calls, private-schema RPCs, RLS boundaries, and the existing AI quota reservation/finalization flow. Browser storage may be used for non-critical presentation preferences only; it must not become the source of truth for account data, mission progress, or AI usage.

## Existing backend capabilities

| Prototype area | Existing server capability | Integration |
|---|---|---|
| Authentication | `/login`, `/api/client-config`, Supabase Auth | Replace preview account/session logic with Supabase session |
| Mission list and groups | `GET /api/missions` | Load cloud missions and groups at startup |
| Create mission | `POST /api/generate-mission` | Real Gemini generation + atomic database write |
| Append lessons | `POST /api/generate-lessons` | Real Gemini generation; server enforces completion and outline order |
| Lesson quiz | `POST /api/submit-quiz` | Server-side grading and progress persistence |
| Group create/delete | `POST/DELETE /api/groups` | Persist groups in Supabase |
| Mission group assignment | `POST /api/mission-group` | Persist group assignment |
| Mission delete | `DELETE /api/missions/:missionId` | Delete cloud mission |

## Prototype-only behavior that must not ship as real functionality

- Local demo login, preview quick-login, and locally stored accounts/sessions.
- Local mission and lesson generators.
- Locally simulated quiz results or AI quota consumption.
- Fake Gemini model labels and hard-coded daily quota counters.

Demo content may remain only when it is clearly labelled as sample data and cannot be confused with a user's saved mission.

## Additional backend work identified

1. Mission title/description/goals editing needs an authenticated update endpoint and ownership-checked database RPC.
2. Personal lesson notes need account-scoped persistence.
3. The standalone Quiz Arena needs a real Gemini endpoint, server-side validation, and quota reservation/finalization. The current quota service accepts the `other` operation for this type of request.
4. The AI usage page needs a server-backed usage summary; browser counters are not authoritative.
5. XP, streak, and flashcard mastery need a deliberate persistence decision. Presentation preferences can remain device-local; account progress should be user-scoped and stored remotely if it is presented as durable progress.

## Existing data-contract differences

The current mission mapper returns `quiz`, `is_locked`, `last_score`, and `last_answers`; the prototype expects `quizzes`, `is_unlocked`, `quiz_score`, and `quiz_answers`. The current mapper uses zero-based lesson order and `practical_example.code_or_steps/takeaway`; the prototype expects one-based display order and `practical_example.code/note`. Add a single explicit adapter at the UI boundary rather than changing database contracts.

## Safety and rollout

- Keep all work on this branch.
- Do not merge to `main` or deploy to Production during integration.
- Do not expose Gemini secrets or Supabase service-role credentials to browser code.
- Any new SQL migration must be reviewed and tested before applying it to the live Supabase project.
- A Preview build is not proof of end-to-end behavior; verify sign-in, cloud sync, mission generation, lesson generation, quiz submission, and ownership boundaries separately.
