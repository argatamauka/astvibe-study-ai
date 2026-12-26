# Panduan Deploy ASTvibe Study AI

## Status arsitektur

ASTvibe Study AI berjalan melalui Next.js App Router. UI yang sudah ada dipertahankan di `public/app.html`, sedangkan autentikasi dan operasi data memakai Route Handlers server.

## 1. Persyaratan

- Node.js 22.x
- Project Supabase aktif
- Project Vercel yang terhubung ke repository GitHub
- Gemini API key untuk fitur Generate Mission dan Generate Lessons

## 2. Environment variables

Set hanya pada environment yang memang dipakai. Untuk Preview branch:
- `SUPABASE_URL`: URL project Supabase
- `SUPABASE_PUBLISHABLE_KEY`: publishable key Supabase
- `GEMINI_MODEL`: model Gemini, default `gemini-3-flash-preview`
- `GEMINI_API_KEY`: API key Gemini (server-only, sensitive)

Jangan membuat `NEXT_PUBLIC_GEMINI_API_KEY`. Jangan menambahkan Supabase secret/service-role key ke Vercel. Supabase Edge Function memakai secret key internal yang disediakan platform.

## 3. Supabase

Edge Function:
- Nama: `astvibe-ai-quota`
- JWT verification: aktif
- Source: `supabase/functions/astvibe-ai-quota/index.ts`

Fungsi ini memverifikasi access token pengguna, lalu menjalankan RPC kuota menggunakan Supabase secret key internal.

Tambahkan URL `https://<preview-domain>/auth/callback` ke Authentication → URL Configuration → Redirect URLs. Jangan mengubah Site URL Production sampai alamat production final sudah disetujui.

Database:
- Migration backend menambahkan tabel di schema `private`.
- RPC memvalidasi ownership melalui `auth.uid()`.
- Direct table access ditutup dengan privilege revocation dan RLS deny policies.
- Kuis hanya mengembalikan answer key setelah pengguna lulus.

## 4. Preview Vercel

1. Push ke branch `feat/supabase-gemini-server-backend`.
2. Pastikan project framework adalah Next.js dan Node Version 22.x.
3. Masukkan environment variables Preview saja.
4. Periksa build log dan buka Preview URL.
5. Uji login, callback email, sinkronisasi mission, group, quiz, dan Gemini.
6. Jangan merge ke `main` atau deploy Production sebelum seluruh tes disetujui.

## 5. Menjalankan lokal

```bash
npm install
cp .env.example .env.local
npm run dev
```

## 6. Batasan yang masih perlu diselesaikan

- Pemilik project harus menyediakan `GEMINI_API_KEY` sebelum generation AI dapat diuji.
- Redirect URL Preview harus diizinkan di Supabase Auth.
- Production domain, Site URL, dan production environment variables belum diubah.
