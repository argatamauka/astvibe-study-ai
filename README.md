# ASTvibe Study AI (Modular Static Build)

Versi modular **ASTvibe Study AI** yang sudah dipisahkan dari satu file HTML tunggal menjadi struktur HTML, CSS, JavaScript, dan dokumentasi terpisah agar mudah dirawat, diedit, dan di-deploy.

## Struktur Folder

```text
astvibe-study-ai/
├── index.html                    # Markup utama & app shell (sidebar, modal, preloader)
├── assets/
│   ├── css/
│   │   └── styles.css            # Token CSS, tema Terang/Gelap, tombol pill, highlight, prose
│   └── js/
│       ├── tailwind-config.js    # Konfigurasi Tailwind CDN sesuai DESIGN.md
│       ├── config.js             # Konstanta aplikasi & konfigurasi Gemini (key kosong)
│       ├── demo-data.js          # Bank Contoh Demo: Pengantar Struktur Data (12 lesson)
│       ├── utils.js              # Escape HTML, Markdown + ==sorotan==, toast, statistik
│       ├── animations.js         # Preloader 4s, Lenis, GSAP Word/Text Reveal, PTR, Back to Top
│       ├── motion-engine.js      # ESM module motion@11.11.13 (card enter & pointer hover)
│       ├── gemini-api.js         # Wrapper Gemini Structured JSON Output
│       ├── views.js              # Template 8 bagian Beranda, Daftar Mission, Workspace & Kuis
│       └── app.js                # State, localStorage, sidebar, modal, dan logika kuis
├── docs/
│   ├── DEPLOY.md                 # Panduan deploy statis & migrasi aman ke Next.js + Supabase
│   └── DESIGN.md                 # Ringkasan token warna, tipografi, dan komponen UI
├── vercel.json                   # Konfigurasi static hosting untuk Vercel
└── README.md
```

## Fitur Utama

- **Sidebar Responsif:** Desktop dapat diciutkan (collapse) dan mobile menggunakan slide-over drawer, hanya berisi 2 menu utama (**Beranda** dan **Mission**).
- **Halaman Beranda (8 Bagian):** Hero asimetris, `#cara-kerja` (kolom kiri statis, tidak ikut scroll), perbandingan Chat AI vs ASTvibe Study AI, anatomi 1 lesson, blok kontras Navy (`3 -> +2`), skenario mahasiswa, FAQ interaktif, dan footer ringkas khusus Beranda tanpa link navigasi teks.
- **Ruang Belajar & Kuis Wajib:** Sorotan istilah penting (`==...==`), glosarium **Istilah Kunci**, kartu **Contoh Penerapan Nyata**, dan 3 soal pilihan ganda wajib (minimal 2/3 benar untuk membuka lesson berikutnya).
- **Contoh Demo Penuh (Tanpa API Key):** Klik **Coba Contoh Demo** untuk menjajal *Pengantar Struktur Data & Algoritma* lengkap 12 lesson (3 lesson awal + klik `+ Generate 2 Lesson Lagi` hingga 12/12).
- **Animasi & UX:** Preloader 4 detik, Lenis smooth scroll, GSAP + ScrollTrigger (*word reveal* & *text reveal* berulang), Motion v11 (`{ animate, inView }`), Pull-to-Refresh + Skeleton Loading, Back to Top, dan Mode Terang/Gelap.

## Cara Menjalankan Lokal

Sangat disarankan menjalankan lewat HTTP server lokal (bukan klik dua kali `file://`) agar modul ESM `motion-engine.js` dimuat penuh:

```bash
# Opsi 1: Python
python -m http.server 3000

# Opsi 2: Node.js
npx serve .
```

Lalu buka `http://localhost:3000` di browser. (Atau gunakan ekstensi **Live Server** di VS Code.)

## Catatan Keamanan Penting

Jangan mengisi `GEMINI_API_KEY` asli di `assets/js/config.js` saat situs tayang publik. Semua pengunjung bisa membaca kode frontend. Lihat `docs/DEPLOY.md` untuk langkah deploy yang aman.
