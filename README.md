# ASTvibe Study AI

ASTvibe Study AI membantu mahasiswa membangun pemahaman mata kuliah secara bertahap melalui mission belajar, lesson, contoh praktik, dan kuis.

## Teknologi

- Next.js 16 App Router, React 19, TypeScript
- Supabase Auth dan PostgreSQL 17
- Supabase Edge Functions untuk operasi kuota AI berprivilege
- Gemini API dengan structured JSON output
- Vercel Preview untuk integrasi branch

## Jalankan lokal

Persyaratan: Node.js 22.x.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Isi environment lokal:
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `GEMINI_API_KEY` (hanya server-side, jangan gunakan awalan `NEXT_PUBLIC_`)
- `GEMINI_MODEL` (default: `gemini-3-flash-preview`)

## Arsitektur backend

Browser menggunakan Supabase publishable key dan access token pengguna. Next.js Route Handlers memverifikasi sesi dengan Supabase Auth lalu menjalankan RPC sebagai pengguna agar RLS dan pemeriksaan ownership tetap berlaku.

Gemini dipanggil hanya dari server. Kunci jawaban kuis dinilai oleh PostgreSQL dan tidak dikirim sebelum pengguna lulus. Payload Gemini memakai properti `quiz`; Route Handler memetakannya menjadi `quizzes` untuk RPC database.

Operasi kuota privileged dijalankan melalui Supabase Edge Function `astvibe-ai-quota`. Fungsi tersebut memverifikasi JWT, lalu menggunakan secret key yang disediakan internal oleh Supabase untuk memanggil RPC service-role. **Jangan menaruh Supabase secret/service-role key di browser, GitHub, atau Vercel.**

## Struktur penting

- `app/api/`: Route Handlers autentikasi, mission, lesson, grup, dan kuis
- `lib/gemini/`: Gemini client dan validasi structured output
- `lib/supabase/`: validasi sesi Supabase
- `lib/ai/`: client Edge Function untuk kuota AI
- `supabase/functions/astvibe-ai-quota/`: Edge Function kuota berprivilege
- `supabase/migrations/`: migration SQL yang sudah dicatat di repository
- `public/app.html`: UI ASTvibe yang berjalan di Next.js

## Deployment

Feature branch pengembangan saat ini: `feat/supabase-gemini-server-backend`.

Preview memerlukan environment variables berikut:
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `GEMINI_MODEL`
- `GEMINI_API_KEY` (harus diisi pemilik project sebelum Generate Mission dapat dipakai)

Tambahkan URL callback Preview `https://<preview-domain>/auth/callback` ke daftar Redirect URLs Supabase Auth. Production deployment dan perubahan Site URL Production menunggu persetujuan eksplisit.

## Keamanan

- Tidak ada Gemini API key di frontend.
- Tidak ada Supabase secret key di Vercel.
- Tabel mission, lesson, kuis, attempt, dan quota disimpan di schema `private`.
- Kuis: 3 pertanyaan, 4 opsi, lulus minimal 2/3, unlimited retries.
- Lesson berikutnya hanya dibuka setelah lesson sebelumnya lulus.
- Kuota AI: 18 request per 24 jam per pengguna, satu request pending, reservasi kedaluwarsa setelah 10 menit.
