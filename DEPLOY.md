# Panduan Deploy ASTvibe Study AI

## 1. Deploy Versi Statis (Preview / Demo)

Versi dalam folder ini siap langsung tayang di **Vercel**, **Netlify**, atau **GitHub Pages** tanpa proses build.

### Opsi A — Vercel (Paling Cepat)
1. Push isi folder `astvibe-study-ai` ke repository GitHub baru (pastikan `index.html` berada di root repo).
2. Buka dashboard Vercel -> **Add New Project** -> pilih repo tersebut.
3. Pada **Framework Preset**, pilih **Other** (biarkan Build Command dan Output Directory kosong).
4. Klik **Deploy** — Vercel akan membaca `vercel.json` dan menerbitkan situs ke subdomain `.vercel.app`.

### Opsi B — Netlify Drop
1. Buka Netlify Drop.
2. Tarik (drag & drop) folder `astvibe-study-ai` hasil ekstrak.
3. Tunggu beberapa detik hingga URL publik aktif.

## 2. Keamanan Gemini API Key

- Biarkan `GEMINI_API_KEY: ''` tetap kosong di `assets/js/config.js` untuk deployment publik.
- Pengunjung tetap bisa mencoba seluruh alur lewat **Coba Contoh Demo** (12 lesson, contoh nyata, dan kuis wajib).
- Untuk mengaktifkan fitur **Generate Mission** AI bagi pengguna umum, pindahkan logika di `assets/js/gemini-api.js` ke backend server (misalnya Route Handler Next.js App Router: `/api/generate-mission`, `/api/generate-lessons`, `/api/lessons/[lessonId]/submit-quiz`) dan simpan key di Environment Variables **tanpa** awalan `NEXT_PUBLIC_`.

## 3. Langkah Lanjut ke Versi Produksi (Rp 0)

1. Jalankan skema 4 tabel (`mission_groups`, `missions`, `lessons`, `lesson_quizzes`) + trigger `completed_lessons` + kebijakan **RLS** di SQL Editor Supabase.
2. Siapkan project Next.js App Router + Tailwind CSS + Supabase SSR + endpoint Gemini server.
3. Daftarkan URL `.vercel.app` ke **Site URL** dan **Redirect URLs** pada pengaturan Auth Supabase.
4. Aktifkan rate limit di endpoint AI dan siapkan halaman ringkas Privacy Policy & Terms of Service.
5. Ingat: proyek Supabase Free Tier otomatis pause jika tidak ada aktivitas selama 7 hari berturut-turut.
