/* ==========================================================================
   Renderer Tampilan: Beranda (8 Bagian + Footer Ringkas Khusus Beranda),
   Halaman Mission & Grup, Ruang Belajar Lesson + Kuis Wajib, Skeleton Loading
   ========================================================================== */
window.AST_VIEWS = (function () {
  const { escapeHtml, renderLessonMarkdown, getMissionStats, isLessonUnlocked } = window.AST_UTILS;

  function renderSkeletonView(type = 'mission') {
    if (type === 'beranda') {
      return `
        <section class="max-w-[1200px] mx-auto w-full px-5 sm:px-8 lg:px-12 py-14 space-y-10">
          <div class="grid lg:grid-cols-12 gap-8 items-center">
            <div class="lg:col-span-7 space-y-4">
              <div class="skeleton-box h-7 w-48 rounded-full"></div>
              <div class="skeleton-box h-12 w-full rounded-2xl"></div>
              <div class="skeleton-box h-12 w-4/5 rounded-2xl"></div>
              <div class="skeleton-box h-5 w-full rounded-xl"></div>
              <div class="flex gap-3 pt-2">
                <div class="skeleton-box h-14 w-52 rounded-full"></div>
                <div class="skeleton-box h-14 w-40 rounded-full"></div>
              </div>
            </div>
            <div class="lg:col-span-5">
              <div class="skeleton-box h-72 w-full rounded-[24px]"></div>
            </div>
          </div>
          <div class="grid md:grid-cols-3 gap-5">
            <div class="skeleton-box h-44 rounded-[24px]"></div>
            <div class="skeleton-box h-44 rounded-[24px]"></div>
            <div class="skeleton-box h-44 rounded-[24px]"></div>
          </div>
        </section>
      `;
    }
    return `
      <section class="max-w-[1200px] mx-auto w-full px-5 sm:px-8 lg:px-12 py-10 space-y-6">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div class="space-y-2">
            <div class="skeleton-box h-9 w-56 rounded-xl"></div>
            <div class="skeleton-box h-4 w-72 rounded-lg"></div>
          </div>
          <div class="skeleton-box h-11 w-44 rounded-full"></div>
        </div>
        <div class="flex gap-2">
          <div class="skeleton-box h-10 w-32 rounded-full"></div>
          <div class="skeleton-box h-10 w-28 rounded-full"></div>
          <div class="skeleton-box h-10 w-28 rounded-full"></div>
        </div>
        <div class="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          <div class="skeleton-box h-56 rounded-[24px]"></div>
          <div class="skeleton-box h-56 rounded-[24px]"></div>
          <div class="skeleton-box h-56 rounded-[24px]"></div>
        </div>
      </section>
    `;
  }

  function renderBeranda(state) {
    const missionCount = state.missions.length;

    return `
      <!-- 1. HERO ASIMETRIS -->
      <section class="hero-warm-gradient border-b border-hairline dark:border-darkborder">
        <div class="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-12 py-14 sm:py-20 lg:py-24">
          <div class="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div class="lg:col-span-7">
              <span class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FFF8E0] dark:bg-darkraised border border-[#F5D670] dark:border-darkborder text-[#9A7400] dark:text-[#FFD666] text-xs font-bold uppercase tracking-[0.06em]">
                <span class="w-2 h-2 rounded-full bg-brand"></span>
                Curi Start Mata Kuliah
              </span>

              <h1
                data-gsap-words
                class="mt-5 font-display font-bold text-[38px] sm:text-[50px] lg:text-[56px] leading-[1.1] tracking-[-0.025em] text-ink dark:text-darktext"
              >
                Pahami Mata Kuliah Lebih Dulu, <span class="font-accent text-brand text-[46px] sm:text-[58px] lg:text-[66px] font-bold tracking-normal">Tanpa Bingung</span> Mulai Dari Mana
              </h1>

              <p
                data-gsap-text
                class="mt-5 text-[16px] leading-[1.68] text-ink-body dark:text-darkbody max-w-xl"
              >
                Ubah topik atau RPS menjadi <strong>Mission</strong> terstruktur berisi peta 12 sampai 15 lesson berurutan, sorotan istilah penting, contoh penerapan nyata, dan 3 kuis wajib per tahap.
              </p>

              <div class="mt-8 flex flex-wrap items-center gap-3.5">
                <button type="button" data-action="go-to-login" class="btn-primary-lg">
                  <span>Masuk untuk Mulai</span>
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </button>
              </div>

              <div class="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-ink-muted dark:text-darkmuted">
                <span class="inline-flex items-center gap-1.5">
                  <svg class="w-4 h-4 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>
                  Generate bertahap 3 → +2 lesson
                </span>
                <span class="inline-flex items-center gap-1.5">
                  <svg class="w-4 h-4 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>
                  Kunci 3 kuis wajib per lesson
                </span>
                ${
                  missionCount > 0
                    ? `<button type="button" data-nav="mission" class="font-semibold text-brand-dark dark:text-brand underline underline-offset-4">Lihat ${missionCount} Mission aktifmu</button>`
                    : ''
                }
              </div>
            </div>

            <!-- Kartu Pratinjau Interaktif Mission -->
            <div class="lg:col-span-5">
              <div data-motion-card data-motion-hover class="ast-card p-6 sm:p-7 relative">
                <div class="flex items-center justify-between gap-2 mb-4">
                  <span class="px-3 py-1 rounded-full bg-brand-wash dark:bg-darkraised text-brand-dark dark:text-brand text-xs font-semibold">
                    Pratinjau Mission
                  </span>
                  <span class="text-xs font-semibold text-ink-muted dark:text-darkmuted">
                    3 / 12 dibuat
                  </span>
                </div>

                <h2 class="font-display font-bold text-xl text-ink dark:text-darktext leading-snug">
                  Pengantar Struktur Data & Algoritma
                </h2>
                <p class="text-xs text-ink-muted dark:text-darkmuted mt-1">
                  Target: Paham dasar array, Big-O, & linked list sebelum minggu ke-3.
                </p>

                <div class="mt-4">
                  <div class="flex items-center justify-between text-xs font-semibold mb-1.5">
                    <span class="text-ink-body dark:text-darkmuted">Progres Kesiapan</span>
                    <span class="text-brand">17% (2/12)</span>
                  </div>
                  <div class="w-full h-2.5 rounded-full bg-[#E5E7EB] dark:bg-darkraised overflow-hidden">
                    <div class="h-full rounded-full bg-brand" style="width: 17%;"></div>
                  </div>
                </div>

                <div class="mt-5 space-y-2.5">
                  <div class="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-900 flex items-center justify-between gap-3">
                    <div class="min-w-0">
                      <p class="text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-300">Lesson 1 • Lulus Kuis 3/3</p>
                      <p class="text-sm font-semibold text-ink dark:text-darktext truncate">Apa Itu Struktur Data?</p>
                    </div>
                    <span class="w-6 h-6 shrink-0 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold">✓</span>
                  </div>

                  <div class="p-3 rounded-2xl bg-brand-wash dark:bg-darkraised border border-brand/40">
                    <p class="text-[11px] font-bold uppercase text-brand-dark dark:text-brand">Lesson 2 • Sedang Dipelajari</p>
                    <p class="text-sm font-semibold text-ink dark:text-darktext">Memori, Alamat & Konsep Array</p>
                    <p class="text-xs text-ink-body dark:text-darkmuted mt-1 leading-relaxed">
                      Elemen duduk berdampingan di <mark class="term-highlight">Memori Kontigu</mark> agar akses tetap O(1).
                    </p>
                  </div>

                  <div class="p-3 rounded-2xl bg-[#F7F7F7] dark:bg-[#1B140F] border border-hairline dark:border-darkborder flex items-center justify-between gap-3 opacity-85">
                    <div class="min-w-0">
                      <p class="text-[11px] font-bold uppercase text-ink-muted dark:text-darkmuted">Lesson 3 • Terkunci</p>
                      <p class="text-sm font-medium text-ink-body dark:text-darkmuted truncate">Big-O Notation Dasar</p>
                    </div>
                    <svg class="w-4 h-4 shrink-0 text-ink-muted" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 2. BLOK #cara-kerja (Kolom kiri WAJIB STATIC / tidak sticky saat scroll) -->
      <section id="cara-kerja" class="max-w-[1200px] mx-auto w-full px-5 sm:px-8 lg:px-12 py-16 sm:py-20">
        <div class="grid lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <!-- Sengaja tanpa sticky/fixed sesuai aturan proyek -->
          <div class="lg:col-span-5">
            <p class="font-accent text-2xl sm:text-3xl font-bold text-brand">Alur Sederhana</p>
            <h2
              data-gsap-words
              class="mt-1 font-display-tight text-[32px] sm:text-[38px] text-ink dark:text-darktext"
            >
              Empat Tahap Curi Start yang Terarah
            </h2>
            <p data-gsap-text class="mt-4 text-[15.5px] leading-[1.7] text-ink-body dark:text-darkbody">
              Bukan sekadar kolom chat kosong. ASTvibe Study AI memandu proses belajarmu dari menentukan target sampai tuntas 100% tanpa bingung harus mulai dari bab mana.
            </p>
            <button type="button" data-action="scroll-to-anatomy" class="btn-outline mt-6">
              Lihat Isi 1 Lesson
            </button>
          </div>

          <div class="lg:col-span-7 grid sm:grid-cols-2 gap-5">
            ${[
              {
                num: '01',
                title: 'Tentukan Target & Grup',
                desc: 'Masukkan judul mata kuliah, topik RPS, dan goals opsional. Kelompokkan rapi berdasarkan semester atau ujian.',
              },
              {
                num: '02',
                title: 'Peta 12–15 Lesson Otomatis',
                desc: 'AI merancang urutan master outline sejak awal serta langsung membuka 3 lesson pertama yang siap dibaca.',
              },
              {
                num: '03',
                title: 'Baca Istilah & Contoh Nyata',
                desc: 'Pahami inti materi lebih cepat berkat sorotan istilah kunci berwarna dan kartu Contoh Penerapan Nyata.',
              },
              {
                num: '04',
                title: 'Kunci 3 Kuis Wajib & Lanjut',
                desc: 'Jawab benar minimal 2 dari 3 soal pilihan ganda untuk membuka gembok lesson berikutnya sampai tuntas 100%.',
              },
            ]
              .map(
                (step) => `
              <article data-motion-card data-motion-hover class="ast-card p-6">
                <span class="inline-flex items-center justify-center w-10 h-10 rounded-full bg-brand-wash dark:bg-darkraised text-brand-dark dark:text-brand font-display font-bold text-sm">
                  ${step.num}
                </span>
                <h3 class="mt-4 font-display font-bold text-xl text-ink dark:text-darktext leading-snug">
                  ${step.title}
                </h3>
                <p class="mt-2 text-sm leading-relaxed text-ink-body dark:text-darkmuted">
                  ${step.desc}
                </p>
              </article>
            `
              )
              .join('')}
          </div>
        </div>
      </section>

      <!-- 3. PERBANDINGAN: CHAT AI BIASA vs ASTVIBE STUDY AI -->
      <section class="bg-[#F7F7F7] dark:bg-[#1C140F] border-y border-hairline dark:border-darkborder">
        <div class="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-12 py-16 sm:py-20">
          <div class="max-w-2xl">
            <p class="text-xs font-bold uppercase tracking-[0.08em] text-brand">Kenapa Tidak Chat Biasa Saja?</p>
            <h2 data-gsap-words class="mt-2 font-display-tight text-[30px] sm:text-[36px] text-ink dark:text-darktext">
              Perbandingan Belajar di Kolom Chat Kosong vs ASTvibe Study AI
            </h2>
          </div>

          <div class="mt-10 grid md:grid-cols-2 gap-6">
            <article data-motion-card class="ast-card p-6 sm:p-8 bg-white dark:bg-darksurface">
              <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ECEEF2] dark:bg-darkraised text-ink-muted dark:text-darkmuted text-xs font-bold uppercase">
                Chat AI Biasa
              </div>
              <ul class="mt-5 space-y-3.5 text-[15px] text-ink-body dark:text-darkmuted">
                ${[
                  'Bingung harus mengetik prompt apa saat baru dapat judul mata kuliah.',
                  'Penjelasan meloncat tanpa urutan konsep prasyarat yang jelas.',
                  'Riwayat materi tenggelam di satu thread panjang yang susah dicari.',
                  'Tidak ada indikator progres maupun kuis pengunci untuk menguji pemahaman.',
                ]
                  .map(
                    (item) => `
                  <li class="flex items-start gap-3">
                    <span class="mt-0.5 w-5 h-5 shrink-0 rounded-full bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-300 flex items-center justify-center text-xs font-bold">✕</span>
                    <span>${item}</span>
                  </li>
                `
                  )
                  .join('')}
              </ul>
            </article>

            <article data-motion-card data-motion-hover class="ast-card p-6 sm:p-8 border-2 border-brand/60">
              <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-wash dark:bg-darkraised text-brand-dark dark:text-brand text-xs font-bold uppercase">
                ASTvibe Study AI
              </div>
              <ul class="mt-5 space-y-3.5 text-[15px] text-ink dark:text-darktext">
                ${[
                  'Cukup isi judul & topik sekali — master outline 12–15 lesson langsung tersusun.',
                  'Setiap istilah penting disorot mencolok agar gampang dipindai saat belajar cepat.',
                  'Dilengkapi kartu Contoh Penerapan Nyata supaya paham konteks pemakaiannya.',
                  'Progres dihitung akurat sejak hari pertama dan dikunci oleh 3 kuis wajib per lesson.',
                ]
                  .map(
                    (item) => `
                  <li class="flex items-start gap-3">
                    <span class="mt-0.5 w-5 h-5 shrink-0 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center text-xs font-bold">✓</span>
                    <span>${item}</span>
                  </li>
                `
                  )
                  .join('')}
              </ul>
            </article>
          </div>
        </div>
      </section>

      <!-- 4. ANATOMI 1 LESSON -->
      <section id="anatomi-lesson" class="max-w-[1200px] mx-auto w-full px-5 sm:px-8 lg:px-12 py-16 sm:py-20">
        <div class="max-w-2xl">
          <p class="font-accent text-2xl sm:text-3xl font-bold text-brand">Struktur Micro-Lesson</p>
          <h2 data-gsap-words class="mt-1 font-display-tight text-[30px] sm:text-[36px] text-ink dark:text-darktext">
            Anatomi Lengkap di Dalam Setiap Lesson
          </h2>
          <p data-gsap-text class="mt-3 text-[15.5px] leading-relaxed text-ink-body dark:text-darkbody">
            Setiap lesson dirancang agar selesai dibaca dalam 6–8 menit namun tetap langsung menancap lewat praktik dan uji pemahaman singkat.
          </p>
        </div>

        <div class="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          ${[
            {
              tag: 'Glosarium',
              title: 'Daftar Istilah Kunci',
              desc: '3 istilah inti beserta definisi singkat ditampilkan tepat di atas materi sebelum kamu membaca lebih jauh.',
              sample: '<span class="inline-block px-2.5 py-1 rounded-full bg-brand-wash dark:bg-darkraised text-brand-dark dark:text-brand text-xs font-semibold">Big-O • Array • Pointer</span>',
            },
            {
              tag: 'Fokus Baca',
              title: 'Sorotan Istilah Penting',
              desc: 'Bagian konseptual penting otomatis disorot dengan penanda berwarna agar enak di-review ulang menjelang kuis.',
              sample: '<p class="text-xs text-ink-body dark:text-darkmuted">Gunakan <mark class="term-highlight">Memori Kontigu</mark> saat butuh akses cepat.</p>',
            },
            {
              tag: 'Aplikatif',
              title: 'Contoh Penerapan Nyata',
              desc: 'Bukan hanya teori. Setiap lesson punya skenario kampus, potongan kode atau langkah kerja, serta intisari.',
              sample: '<div class="rounded-xl bg-[#1A1A2E] text-[#F8FAFC] px-3 py-2 text-[11px] font-mono">alamat = 1000 + (3 * 4)</div>',
            },
            {
              tag: 'Quiz Gating',
              title: '3 Kuis Wajib & Pembahasan',
              desc: 'Lulus minimal 2 dari 3 benar dengan ulangan tanpa batas serta penjelasan instan pada setiap jawaban.',
              sample: '<span class="inline-block px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">Minimal 2/3 Benar</span>',
            },
          ]
            .map(
              (item) => `
            <article data-motion-card data-motion-hover class="ast-card p-6 flex flex-col">
              <span class="text-[11px] font-bold uppercase tracking-[0.08em] text-brand">${item.tag}</span>
              <h3 class="mt-2 font-display font-bold text-lg text-ink dark:text-darktext leading-snug">${item.title}</h3>
              <p class="mt-2 text-sm leading-relaxed text-ink-body dark:text-darkmuted flex-1">${item.desc}</p>
              <div class="mt-4 pt-3 border-t border-hairline dark:border-darkborder">${item.sample}</div>
            </article>
          `
            )
            .join('')}
        </div>
      </section>

      <!-- 5. BLOK KONTRAS NAVY: KENAPA GENERATE BERTAHAP -->
      <section class="max-w-[1200px] mx-auto w-full px-5 sm:px-8 lg:px-12 pb-16 sm:pb-20">
        <div data-motion-card class="navy-band-gradient rounded-[28px] p-7 sm:p-10 lg:p-14 text-white">
          <div class="grid lg:grid-cols-12 gap-8 items-center">
            <div class="lg:col-span-7">
              <span class="inline-flex items-center px-3.5 py-1 rounded-full bg-white/15 border border-white/20 text-xs font-bold uppercase tracking-[0.08em] text-[#C7C9F0]">
                Strategi Generate Bertahap
              </span>
              <h2 data-gsap-words class="mt-4 font-display-tight text-[30px] sm:text-[38px] text-white">
                Mulai 3 Lesson Awal, Tambah +2 Saat Kamu Siap
              </h2>
              <p data-gsap-text class="mt-4 text-[15.5px] leading-[1.7] text-[#E2E4F8]">
                Saat kamu klik Generate Mission, sistem langsung mengunci <strong>Master Outline</strong> 12–15 judul lalu hanya menulis penuh Lesson 1–3. Hasilnya lebih cepat selesai, hemat kuota AI, dan angka persentase progres langsung akurat sejak hari pertama (misalnya 1/12 = 8%).
              </p>
            </div>

            <div class="lg:col-span-5 grid grid-cols-3 gap-3 text-center">
              <div class="rounded-2xl bg-white/10 border border-white/15 p-4">
                <p class="font-display font-bold text-2xl sm:text-3xl text-[#FFC700]">12–15</p>
                <p class="mt-1 text-xs text-[#D6D8F2]">Judul terurut di outline</p>
              </div>
              <div class="rounded-2xl bg-white/10 border border-white/15 p-4">
                <p class="font-display font-bold text-2xl sm:text-3xl text-brand">3→+2</p>
                <p class="mt-1 text-xs text-[#D6D8F2]">Alur generate bertahap</p>
              </div>
              <div class="rounded-2xl bg-white/10 border border-white/15 p-4">
                <p class="font-display font-bold text-2xl sm:text-3xl text-[#1CB0F6]">2/3</p>
                <p class="mt-1 text-xs text-[#D6D8F2]">Batas lulus kuis wajib</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 6. SKENARIO MAHASISWA -->
      <section class="max-w-[1200px] mx-auto w-full px-5 sm:px-8 lg:px-12 pb-16 sm:pb-20">
        <div class="max-w-2xl">
          <p class="text-xs font-bold uppercase tracking-[0.08em] text-brand">Cocok Untuk Siapa?</p>
          <h2 data-gsap-words class="mt-2 font-display-tight text-[30px] sm:text-[36px] text-ink dark:text-darktext">
            Tiga Skenario Belajar Mahasiswa
          </h2>
        </div>

        <div class="mt-8 grid md:grid-cols-3 gap-5">
          ${[
            {
              badge: 'Mahasiswa Baru',
              title: 'Curi Start Sebelum Semester 1',
              desc: 'Kenali istilah asing seperti Big-O, jurnal debit-kredit, atau anatomi dasar jauh sebelum dosen menjelaskan di minggu pertama.',
            },
            {
              badge: 'Semester Tengah',
              title: 'Kejar Konsep Prasyarat',
              desc: 'Kelompokkan mata kuliah berat ke Grup khusus agar kamu bisa menambal bab dasar yang sempat terlewat dari semester lalu.',
            },
            {
              badge: 'Persiapan Ujian',
              title: 'Review Cepat Sebelum UTS & Praktikum',
              desc: 'Gunakan sorotan istilah kunci dan 3 kuis tiap lesson untuk menguji hafalan dan logika secara aktif, bukan sekadar membaca ulang.',
            },
          ]
            .map(
              (s) => `
            <article data-motion-card data-motion-hover class="ast-card p-6 sm:p-7">
              <span class="inline-flex px-3 py-1 rounded-full bg-[#E8F7FF] dark:bg-darkraised text-[#0B77AB] dark:text-[#7AD4FF] text-xs font-semibold">
                ${s.badge}
              </span>
              <h3 class="mt-4 font-display font-bold text-xl text-ink dark:text-darktext leading-snug">
                ${s.title}
              </h3>
              <p class="mt-2 text-sm leading-relaxed text-ink-body dark:text-darkmuted">
                ${s.desc}
              </p>
            </article>
          `
            )
            .join('')}
        </div>
      </section>

      <!-- 7. FAQ INTERAKTIF -->
      <section class="max-w-[900px] mx-auto w-full px-5 sm:px-8 lg:px-12 pb-20">
        <div class="text-center mb-10">
          <p class="font-accent text-2xl sm:text-3xl font-bold text-brand">Tanya Jawab</p>
          <h2 data-gsap-words class="mt-1 font-display-tight text-[30px] sm:text-[36px] text-ink dark:text-darktext">
            Pertanyaan yang Sering Diajukan
          </h2>
        </div>

        <div class="space-y-3.5">
          ${[
            {
              q: 'Apakah saya harus punya API key Gemini untuk mencoba preview ini?',
              a: 'Tidak perlu memasang API key di browser. Semua permintaan AI diproses melalui server ASTvibe Study AI.',
            },
            {
              q: 'Kenapa API key Gemini tidak langsung dipasang di file HTML/JS frontend?',
              a: 'Karena kode browser bisa dibuka dan dilihat oleh siapa pun. Saat siap produksi, pemanggilan Gemini API harus dipindahkan ke backend (seperti Route Handler Next.js) dan key disimpan di environment variable server.',
            },
            {
              q: 'Bagaimana aturan membuka gembok lesson berikutnya?',
              a: 'Kamu wajib menjawab benar minimal 2 dari 3 soal kuis di lesson aktif. Jika belum lolos, kamu bisa langsung melihat pembahasan dan mengulang kuis tanpa batas sampai lulus.',
            },
            {
              q: 'Apakah data Mission dan progres saya tersimpan?',
              a: 'Mission, lesson, catatan, dan progres belajarmu tersimpan di akun Supabase sehingga dapat dilanjutkan dari perangkat lain.',
            },
          ]
            .map(
              (f) => `
            <details class="faq-item ast-card overflow-hidden">
              <summary class="px-6 py-5 flex items-center justify-between gap-4 font-display font-bold text-[17px] text-ink dark:text-darktext">
                <span>${f.q}</span>
                <svg class="faq-chevron w-5 h-5 shrink-0 text-brand transition-transform duration-200" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </summary>
              <div class="px-6 pb-5 pt-0 text-sm sm:text-[15px] leading-relaxed text-ink-body dark:text-darkmuted border-t border-hairline/60 dark:border-darkborder/60">
                <p class="pt-4">${f.a}</p>
              </div>
            </details>
          `
            )
            .join('')}
        </div>
      </section>

      <!-- 8. FOOTER RINGKAS KHUSUS BERANDA (Tanpa link navigasi Beranda / Mission) -->
      <footer class="mt-auto border-t border-dashed border-[#C9D6E3] dark:border-darkborder bg-[#F6FAFE] dark:bg-[#1B140F]">
        <div class="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-12 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p class="font-display font-bold text-xl tracking-[-0.03em] text-ink dark:text-darktext">
              ASTvibe <span class="text-brand">Study AI</span>
            </p>
            <p class="mt-1 text-sm text-ink-muted dark:text-darkmuted max-w-md">
              Platform belajar terstruktur untuk membantu mahasiswa curi start mata kuliah dengan peta 12 sampai 15 lesson dan kuis wajib per tahap.
            </p>
          </div>
          <p class="text-xs text-ink-muted dark:text-darkmuted shrink-0">
            © 2026 ASTvibe Study AI
          </p>
        </div>
      </footer>
    `;
  }

  function renderMissionList(state) {
    const groups = Array.isArray(state.groups) ? state.groups : [];
    const missions = Array.isArray(state.missions) ? state.missions : [];
    const selectedGroupId = state.selectedGroupId || 'all';
    const search = String(state.missionSearch || '').trim().toLocaleLowerCase('id');
    const filteredMissions = missions.filter((mission) => {
      const matchesGroup = selectedGroupId === 'all'
        ? true
        : selectedGroupId === 'none'
          ? !mission.group_id
          : mission.group_id === selectedGroupId;
      const matchesSearch = !search || (String(mission.title || '') + ' ' + String(mission.description || '')).toLocaleLowerCase('id').includes(search);
      return matchesGroup && matchesSearch;
    });
    const ungroupedCount = missions.filter((mission) => !mission.group_id).length;
    const missionStats = missions.map(getMissionStats);
    const totalLessonsDone = missionStats.reduce((sum, item) => sum + item.completed, 0);
    const averageProgress = missionStats.length
      ? Math.round(missionStats.reduce((sum, item) => sum + item.percent, 0) / missionStats.length)
      : 0;
    const streak = Number(state.dashboard?.streak?.current_streak ?? state.dashboard?.streak_count ?? 0);

    const filterPills = `
      <div class="flex flex-wrap items-center gap-2.5">
        <button type="button" data-filter-group="all" class="min-h-[42px] px-4 rounded-full text-sm font-semibold border transition-colors ${selectedGroupId === 'all' ? 'bg-brand text-white border-brand shadow-[0_3px_0_0_rgb(196,82,0)]' : 'bg-white dark:bg-darksurface text-ink-body dark:text-darkmuted border-hairline dark:border-darkborder hover:border-brand'}">Semua Mission (${missions.length})</button>
        ${ungroupedCount > 0 || groups.length > 0 ? `<button type="button" data-filter-group="none" class="min-h-[42px] px-4 rounded-full text-sm font-semibold border transition-colors ${selectedGroupId === 'none' ? 'bg-brand text-white border-brand shadow-[0_3px_0_0_rgb(196,82,0)]' : 'bg-white dark:bg-darksurface text-ink-body dark:text-darkmuted border-hairline dark:border-darkborder hover:border-brand'}">Tanpa Grup (${ungroupedCount})</button>` : ''}
        ${groups.map((group) => {
          const count = missions.filter((mission) => mission.group_id === group.id).length;
          const active = selectedGroupId === group.id;
          return `<div class="inline-flex items-center rounded-full border ${active ? 'bg-brand text-white border-brand shadow-[0_3px_0_0_rgb(196,82,0)]' : 'bg-white dark:bg-darksurface text-ink-body dark:text-darkmuted border-hairline dark:border-darkborder'}"><button type="button" data-filter-group="${escapeHtml(group.id)}" class="min-h-[42px] pl-4 pr-2 text-sm font-semibold">${escapeHtml(group.name)} (${count})</button><button type="button" data-action="rename-group" data-group-id="${escapeHtml(group.id)}" aria-label="Ubah nama grup ${escapeHtml(group.name)}" class="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/10">✎</button><button type="button" data-action="delete-group" data-group-id="${escapeHtml(group.id)}" aria-label="Hapus grup ${escapeHtml(group.name)}" class="w-8 h-8 mr-1 rounded-full flex items-center justify-center hover:bg-black/10">×</button></div>`;
        }).join('')}
        <button type="button" data-action="open-create-group" class="min-h-[42px] px-4 rounded-full text-sm font-semibold border border-dashed border-brand/60 text-brand-dark dark:text-brand hover:bg-brand-wash dark:hover:bg-darkraised">+ Buat Grup</button>
      </div>
    `;

    let gridHtml = '';
    if (!filteredMissions.length) {
      const emptyTitle = !missions.length ? 'Belum Ada Mission Belajar' : search ? 'Mission Tidak Ditemukan' : 'Belum Ada Mission di Grup Ini';
      const emptyText = !missions.length
        ? 'Mulai buat peta belajar pertamamu. Mission tersimpan di akun dan dapat dilanjutkan dari perangkat lain.'
        : search
          ? 'Coba kata kunci lain atau hapus pencarian untuk melihat semua Mission.'
          : 'Belum ada Mission di grup ini. Pilih grup lain atau buat Mission baru.';
      gridHtml = `<div class="ast-card p-8 sm:p-12 text-center max-w-2xl mx-auto mt-4"><div class="w-16 h-16 mx-auto rounded-2xl bg-brand-wash dark:bg-darkraised flex items-center justify-center text-brand text-3xl">📚</div><h2 class="mt-5 font-display-tight text-2xl text-ink dark:text-darktext">${emptyTitle}</h2><p class="mt-2 text-sm leading-relaxed text-ink-body dark:text-darkmuted max-w-md mx-auto">${emptyText}</p>${!missions.length ? '<button type="button" data-action="open-generate-modal" class="btn-primary-sm mt-6">+ Generate Mission Baru</button>' : ''}</div>`;
    } else {
      gridHtml = `
        <div class="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          ${filteredMissions.map((mission) => {
            const stats = getMissionStats(mission);
            const group = groups.find((item) => item.id === mission.group_id);
            return `
              <article data-motion-card data-motion-hover class="ast-card p-5 sm:p-6 flex flex-col">
                <div class="flex items-start justify-between gap-2">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <span class="px-2.5 py-1 rounded-full bg-brand-wash dark:bg-darkraised text-brand-dark dark:text-brand text-[11px] font-semibold">${group ? escapeHtml(group.name) : 'Tanpa Grup'}</span>
                    ${stats.percent === 100 ? '<span class="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">★ Tuntas</span>' : ''}
                  </div>
                  <button type="button" data-action="delete-mission" data-mission-id="${escapeHtml(mission.id)}" aria-label="Hapus mission ${escapeHtml(mission.title)}" class="w-9 h-9 shrink-0 rounded-full flex items-center justify-center text-ink-muted hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40">×</button>
                </div>
                <h3 class="mt-3 font-display font-bold text-xl text-ink dark:text-darktext leading-snug">${escapeHtml(mission.title)}</h3>
                <p class="mt-2 text-sm text-ink-body dark:text-darkmuted line-clamp-2 flex-1">${escapeHtml(mission.description)}</p>
                <div class="mt-5">
                  <div class="flex items-center justify-between text-xs font-semibold mb-1.5"><span class="text-ink-muted dark:text-darkmuted">Lesson ${stats.completed}/${stats.total} tuntas</span><span class="text-brand">${stats.percent}%</span></div>
                  <div class="w-full h-2.5 rounded-full bg-[#E5E7EB] dark:bg-darkraised overflow-hidden"><div class="h-full rounded-full bg-brand transition-all duration-300" style="width:${stats.percent}%"></div></div>
                </div>
                <div class="mt-4 flex flex-wrap gap-1.5">
                  <button type="button" data-action="open-flashcards" data-mission-id="${escapeHtml(mission.id)}" class="btn-outline min-h-[36px] px-2.5 text-[11px]">🃏 Flashcard</button>
                  <button type="button" data-action="open-cheat-sheet" data-mission-id="${escapeHtml(mission.id)}" class="btn-outline min-h-[36px] px-2.5 text-[11px]">📄 Ringkasan</button>
                  <button type="button" data-action="start-quiz-for-mission" data-mission-id="${escapeHtml(mission.id)}" class="btn-outline min-h-[36px] px-2.5 text-[11px]">🧠 Quiz</button>
                  <button type="button" data-action="edit-mission" data-mission-id="${escapeHtml(mission.id)}" class="btn-outline min-h-[36px] px-2.5 text-[11px]">✎ Edit</button>
                </div>
                <button type="button" data-action="open-mission" data-mission-id="${escapeHtml(mission.id)}" class="btn-primary-sm w-full mt-4">${stats.completed === stats.total ? 'Tinjau Ulang Mission' : stats.completed > 0 ? 'Lanjutkan Belajar' : 'Mulai Belajar'}</button>
              </article>
            `;
          }).join('')}
        </div>
      `;
    }

    return `
      <section class="max-w-[1200px] mx-auto w-full px-5 sm:px-8 lg:px-12 py-8 sm:py-10 space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div><h1 class="font-display-tight text-[32px] sm:text-[38px] text-ink dark:text-darktext">Daftar Mission</h1><p class="mt-1 text-sm sm:text-[15px] text-ink-muted dark:text-darkmuted">Kelompokkan mata kuliah ke dalam grup dan lanjutkan progres curi start belajarmu.</p></div>
          <button type="button" data-action="open-generate-modal" class="btn-primary-sm">+ Generate Mission</button>
        </div>
        <div class="grid grid-cols-2 xl:grid-cols-4 gap-3">
          <div class="ast-card p-4"><p class="text-xs text-ink-muted dark:text-darkmuted">Total Mission</p><p class="mt-1 font-display-tight text-2xl text-ink dark:text-darktext">${missions.length}</p></div>
          <div class="ast-card p-4"><p class="text-xs text-ink-muted dark:text-darkmuted">Lesson Tuntas</p><p class="mt-1 font-display-tight text-2xl text-ink dark:text-darktext">${totalLessonsDone}</p></div>
          <div class="ast-card p-4"><p class="text-xs text-ink-muted dark:text-darkmuted">Rata-rata Progres</p><p class="mt-1 font-display-tight text-2xl text-ink dark:text-darktext">${averageProgress}%</p></div>
          <div class="ast-card p-4"><p class="text-xs text-ink-muted dark:text-darkmuted">Streak Belajar</p><p class="mt-1 font-display-tight text-2xl text-ink dark:text-darktext">🔥 ${streak} hari</p></div>
        </div>
        <div class="relative"><input id="mission-search" class="ast-input pl-11" type="search" placeholder="Cari judul atau topik Mission..." value="${escapeHtml(state.missionSearch || '')}" /><span class="absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted">⌕</span></div>
        ${filterPills}
        ${gridHtml}
      </section>
    `;
  }

  function renderLessonListItems(mission, activeIdx) {
    const outline = mission.outline_titles;
    const generatedCount = mission.lessons.length;
    const allGenerated = generatedCount >= outline.length;

    const items = outline
      .map((title, idx) => {
        const lesson = mission.lessons[idx];
        if (!lesson) {
          return `
            <div class="px-3.5 py-3 rounded-2xl border border-dashed border-hairline dark:border-darkborder opacity-70 flex items-center gap-3">
              <span class="w-7 h-7 shrink-0 rounded-full bg-[#ECEEF2] dark:bg-darkraised text-ink-muted text-xs font-bold flex items-center justify-center">
                ${idx + 1}
              </span>
              <div class="min-w-0">
                <p class="text-xs font-medium text-ink-muted dark:text-darkmuted truncate">${escapeHtml(title)}</p>
                <p class="text-[11px] text-ink-faint dark:text-darkmuted/80">Belum dibuat</p>
              </div>
            </div>
          `;
        }

        const unlocked = isLessonUnlocked(mission, idx);
        const isActive = idx === activeIdx;
        const completed = Boolean(lesson.is_completed);

        return `
          <button
            type="button"
            data-action="select-lesson"
            data-lesson-index="${idx}"
            ${unlocked ? '' : 'disabled'}
            class="w-full text-left px-3.5 py-3 rounded-2xl border transition-colors flex items-center gap-3 ${
              isActive
                ? 'bg-brand-wash dark:bg-darkraised border-brand text-ink dark:text-darktext'
                : unlocked
                ? 'bg-white dark:bg-darksurface border-hairline dark:border-darkborder hover:border-brand/60 text-ink dark:text-darktext'
                : 'bg-[#F7F7F7] dark:bg-[#1B140F] border-hairline dark:border-darkborder text-ink-muted'
            }"
          >
            <span class="w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-xs font-bold ${
              completed
                ? 'bg-emerald-600 text-white'
                : isActive
                ? 'bg-brand text-white'
                : unlocked
                ? 'bg-brand-wash dark:bg-darkraised text-brand-dark dark:text-brand'
                : 'bg-[#E5E7EB] dark:bg-darkraised text-ink-muted'
            }">
              ${completed ? '✓' : unlocked ? idx + 1 : '🔒'}
            </span>
            <div class="min-w-0 flex-1">
              <p class="text-[11px] font-bold uppercase ${
                completed
                  ? 'text-emerald-700 dark:text-emerald-300'
                  : isActive
                  ? 'text-brand-dark dark:text-brand'
                  : 'text-ink-muted dark:text-darkmuted'
              }">
                Lesson ${idx + 1} ${completed ? '• Lulus' : !unlocked ? '• Terkunci' : ''}
              </p>
              <p class="text-xs sm:text-[13px] font-semibold leading-snug line-clamp-2">${escapeHtml(lesson.title)}</p>
            </div>
          </button>
        `;
      })
      .join('');

    const bottomAction = allGenerated
      ? `
        <div class="mt-3 p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-900 text-center">
          <p class="text-xs font-bold text-emerald-700 dark:text-emerald-300">Semua Lesson Sudah Lengkap (${outline.length}/${outline.length})</p>
        </div>
      `
      : `
        <button
          type="button"
          data-action="generate-more-lessons"
          ${window.AST_APP_REF && window.AST_APP_REF.isGeneratingMore() ? 'disabled' : ''}
          class="btn-primary-sm w-full mt-3"
        >
          ${
            window.AST_APP_REF && window.AST_APP_REF.isGeneratingMore()
              ? 'Menyiapkan 2 lesson...'
              : `+ Generate 2 Lesson Lagi (${outline.length - generatedCount} tersisa)`
          }
        </button>
      `;

    return `${items}${bottomAction}`;
  }

  function renderMissionWorkspace(state, pendingSelections) {
    const mission = state.missions.find((m) => m.id === state.activeMissionId);
    if (!mission) {
      return renderMissionList(state);
    }

    const stats = getMissionStats(mission);
    const activeIdx = Math.min(Math.max(state.activeLessonIndex, 0), mission.lessons.length - 1);
    const lesson = mission.lessons[activeIdx];
    const nextUnlocked = activeIdx + 1 < mission.lessons.length && isLessonUnlocked(mission, activeIdx + 1);
    const canGenerateMore = mission.lessons.length < mission.outline_titles.length;
    const isLastGenerated = activeIdx === mission.lessons.length - 1;
    const nextOutlinePreview = (mission.outline_titles || []).slice(mission.lessons.length, mission.lessons.length + 3);
    const outlinePreviewHtml = nextOutlinePreview.length
      ? '<div class="mt-5 pt-4 border-t border-hairline dark:border-darkborder"><p class="text-[11px] font-bold uppercase tracking-wide text-ink-muted dark:text-darkmuted mb-2">Preview Lesson Berikutnya</p><ol class="space-y-2">' + nextOutlinePreview.map((title, index) => '<li class="flex items-start gap-2 text-xs text-ink-muted dark:text-darkmuted"><span class="font-bold text-brand">' + (mission.lessons.length + index + 1) + '.</span><span>' + escapeHtml(title) + '</span></li>').join('') + '</ol></div>'
      : '<div class="mt-5 pt-4 border-t border-hairline dark:border-darkborder text-xs font-semibold text-emerald-700 dark:text-emerald-300">Semua Lesson Sudah Lengkap</div>';


    const currentQuizKey = `${mission.id}:${lesson.id}`;
    const selectedAnswers = pendingSelections[currentQuizKey] || lesson.last_answers || {};
    const passScore = (window.AST_CONFIG && window.AST_CONFIG.QUIZ_PASS_SCORE) || 2;
    const lessonNote = state.notesByLesson?.[lesson.id] || '';
    const readingSize = state.readingFontSize || 'md';

    const keyTermsHtml = Array.isArray(lesson.key_terms) && lesson.key_terms.length > 0
      ? `
        <div class="rounded-2xl bg-brand-wash/75 dark:bg-darkraised border border-brand/25 p-5 mb-7">
          <div class="flex items-center gap-2 mb-3">
            <svg class="w-4 h-4 text-brand" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"/></svg>
            <h3 class="text-xs font-bold uppercase tracking-[0.08em] text-brand-dark dark:text-brand">Istilah Kunci Lesson Ini</h3>
          </div>
          <div class="grid sm:grid-cols-3 gap-3">
            ${lesson.key_terms
              .map(
                (kt) => `
              <div class="rounded-xl bg-white dark:bg-darksurface border border-hairline dark:border-darkborder p-3">
                <p class="text-xs font-bold text-brand-dark dark:text-brand">${escapeHtml(kt.term)}</p>
                <p class="text-xs text-ink-body dark:text-darkmuted mt-1 leading-relaxed">${escapeHtml(kt.definition)}</p>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      `
      : '';

    const exampleHtml = lesson.practical_example
      ? `
        <section class="mt-8 rounded-[22px] bg-[#F6FAFE] dark:bg-[#1E1A1F] border-2 border-[#A5A8F5]/60 dark:border-[#A5A8F5]/35 p-5 sm:p-6">
          <div class="flex flex-wrap items-center gap-2 mb-2">
            <span class="px-3 py-1 rounded-full bg-[#1B1D4D] text-white text-[11px] font-bold uppercase tracking-[0.06em]">
              Contoh Penerapan Nyata
            </span>
          </div>
          <h3 class="font-display font-bold text-xl text-ink dark:text-darktext">
            ${escapeHtml(lesson.practical_example.title)}
          </h3>
          <p class="mt-1.5 text-sm leading-relaxed text-ink-body dark:text-darkbody">
            ${escapeHtml(lesson.practical_example.scenario)}
          </p>
          <div class="relative mt-4"><pre id="lesson-example-code" class="lesson-code-block whitespace-pre-wrap">${escapeHtml(lesson.practical_example.code_or_steps)}</pre><button type="button" data-action="copy-example-code" class="absolute top-2 right-2 px-3 py-1.5 rounded-full bg-white/15 text-white text-[11px] font-bold">Salin</button></div>
          <p class="mt-3.5 text-sm font-medium text-[#1B1D4D] dark:text-[#C7C9F0] flex items-start gap-2">
            <svg class="w-4 h-4 mt-0.5 shrink-0 text-brand" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
            <span><strong>Intisari:</strong> ${escapeHtml(lesson.practical_example.takeaway)}</span>
          </p>
        </section>
      `
      : '';

    const quizHtml = `
      <section class="mt-8 ast-card p-5 sm:p-7">
        <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <span class="text-[11px] font-bold uppercase tracking-[0.08em] text-brand">Kuis Wajib • Syarat Buka Lesson</span>
            <h3 class="font-display font-bold text-2xl text-ink dark:text-darktext mt-0.5">
              Cek Pemahaman (3 Soal)
            </h3>
          </div>
          <span class="px-3.5 py-1.5 rounded-full text-xs font-bold ${
            lesson.is_completed
              ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
              : 'bg-brand-wash dark:bg-darkraised text-brand-dark dark:text-brand'
          }">
            ${
              lesson.is_completed
                ? `Lulus (${lesson.last_score ?? passScore}/3)`
                : `Minimal ${passScore}/3 Benar`
            }
          </span>
        </div>

        ${
          lesson.quiz_submitted && !lesson.is_completed
            ? `<div class="rounded-2xl border border-amber-300/70 bg-amber-50 dark:bg-amber-950/25 dark:border-amber-800 px-4 py-3 text-sm leading-relaxed text-amber-900 dark:text-amber-200">
                Skor terakhir: <strong>${Number(lesson.last_score ?? 0)}/${lesson.quiz.length}</strong>.
                Minimal 2/3 benar untuk lulus. Kunci dan pembahasan tetap disembunyikan sampai kamu berhasil.
              </div>`
            : ''
        }

        <div class="space-y-5">
          ${lesson.quiz
            .map((q, qIdx) => {
              const chosen = selectedAnswers[qIdx];
              const submitted = Boolean(lesson.quiz_submitted);
              const answerKeyAvailable = lesson.is_completed && Number.isInteger(q.correct_index);
              const isCorrect = submitted && answerKeyAvailable && Number(chosen) === Number(q.correct_index);

              return `
                <div class="rounded-2xl border border-hairline dark:border-darkborder p-4 sm:p-5 bg-[#FAFAFC] dark:bg-[#1B140F]">
                  <p class="text-sm sm:text-[15px] font-semibold text-ink dark:text-darktext">
                    ${qIdx + 1}. ${escapeHtml(q.question)}
                  </p>
                  <div class="mt-3 space-y-2">
                    ${q.options
                      .map((opt, optIdx) => {
                        const isPicked = Number(chosen) === optIdx;
                        let optStyle =
                          'border-hairline dark:border-darkborder bg-white dark:bg-darksurface text-ink-body dark:text-darkbody hover:border-brand';
                        if (submitted && answerKeyAvailable) {
                          if (optIdx === Number(q.correct_index)) {
                            optStyle =
                              'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/45 text-emerald-900 dark:text-emerald-200 font-semibold';
                          } else if (isPicked) {
                            optStyle =
                              'border-red-400 bg-red-50 dark:bg-red-950/45 text-red-800 dark:text-red-200';
                          }
                        } else if (isPicked) {
                          optStyle =
                            'border-brand bg-brand-wash dark:bg-darkraised text-ink dark:text-darktext font-semibold';
                        }

                        return `
                          <button
                            type="button"
                            data-action="pick-quiz-option"
                            data-q-index="${qIdx}"
                            data-opt-index="${optIdx}"
                            ${lesson.is_completed ? 'disabled' : ''}
                            class="w-full text-left min-h-[44px] px-4 py-2.5 rounded-xl border text-sm transition-colors flex items-start gap-2.5 ${optStyle}"
                          >
                            <span class="font-bold shrink-0">${String.fromCharCode(65 + optIdx)}.</span>
                            <span>${escapeHtml(opt)}</span>
                          </button>
                        `;
                      })
                      .join('')}
                  </div>
                  ${
                    submitted && answerKeyAvailable
                      ? `<p class="mt-3 text-xs sm:text-sm leading-relaxed ${
                          isCorrect
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-red-700 dark:text-red-300'
                        }">
                          <strong>${isCorrect ? 'Benar!' : 'Belum tepat.'}</strong> ${escapeHtml(q.explanation || '')}
                        </p>`
                      : ''
                  }
                </div>
              `;
            })
            .join('')}
        </div>

        <div class="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-3">
            <button type="button" data-action="submit-quiz" class="btn-primary-sm" ${lesson.is_completed ? 'disabled' : ''}>
              ${lesson.is_completed ? 'Lulus' : lesson.quiz_submitted ? 'Coba Lagi' : 'Cek Jawaban'}
            </button>
            ${
              lesson.quiz_submitted && !lesson.is_completed
                ? `<button type="button" data-action="reset-quiz" class="btn-outline">Ulang Kuis</button>`
                : ''
            }
          </div>

          ${
            nextUnlocked
              ? `<button type="button" data-action="select-lesson" data-lesson-index="${activeIdx + 1}" class="btn-primary-sm">
                  Lanjut ke Lesson ${activeIdx + 2} →
                </button>`
              : isLastGenerated && lesson.is_completed && canGenerateMore
              ? `<button type="button" data-action="generate-more-lessons" class="btn-primary-sm">
                  + Generate 2 Lesson Lagi
                </button>`
              : ''
          }
        </div>
      </section>
    `;

    return `
      <section class="max-w-[1280px] mx-auto w-full px-4 sm:px-8 py-6 sm:py-8">
        <div class="fixed top-0 left-0 right-0 z-40 h-1 bg-brand/10"><div id="reading-progress-fill" class="h-full bg-brand" style="width:0%"></div></div>
        ${stats.percent === 100 ? '<div class="mb-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300/60 p-4 text-emerald-800 dark:text-emerald-200 font-semibold">🎉 Mission selesai! Kamu sudah menuntaskan seluruh lesson. Pertahankan konsistensimu!</div>' : ''}
        <!-- Header Workspace -->
        <div class="ast-card p-5 sm:p-6 mb-6">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <button type="button" data-nav="mission" class="btn-outline min-h-[40px] px-4 text-xs sm:text-sm">
              ← Kembali ke Daftar Mission
            </button>
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" data-action="open-flashcards" class="btn-outline min-h-[40px] px-3 text-xs">🃏 Flashcard</button>
              <button type="button" data-action="open-cheat-sheet" class="btn-outline min-h-[40px] px-3 text-xs">📄 Ringkasan PDF</button>
              <button type="button" data-action="scroll-to-note" class="btn-outline min-h-[40px] px-3 text-xs">📝 Catatan</button>
              <button type="button" data-action="edit-mission" data-mission-id="${escapeHtml(mission.id)}" class="btn-outline min-h-[40px] px-3 text-xs">✎ Edit</button>
              <label for="workspace-group-select" class="text-xs font-semibold text-ink-muted dark:text-darkmuted">Grup:</label>
              <select id="workspace-group-select" data-mission-id="${escapeHtml(mission.id)}" class="ast-input min-h-[40px] py-1.5 text-xs sm:text-sm w-auto">
                <option value="" ${!mission.group_id ? 'selected' : ''}>Tanpa Grup</option>
                ${state.groups
                  .map(
                    (g) =>
                      `<option value="${escapeHtml(g.id)}" ${
                        mission.group_id === g.id ? 'selected' : ''
                      }>${escapeHtml(g.name)}</option>`
                  )
                  .join('')}
              </select>
              <span class="px-3 py-2 rounded-full bg-brand-wash dark:bg-darkraised text-brand-dark dark:text-brand text-[11px] font-bold">${stats.generated}/${stats.total} Lesson · ${stats.percent}%</span>
            </div>
          </div>

          <div class="mt-4 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div class="max-w-3xl">
              <div class="flex flex-wrap items-center gap-2 mb-1">
                <span class="text-xs font-semibold text-ink-muted dark:text-darkmuted">
                  ${stats.generated}/${stats.total} lesson dibuat
                </span>
              </div>
              <h1 class="font-display-tight text-2xl sm:text-3xl text-ink dark:text-darktext">
                ${escapeHtml(mission.title)}
              </h1>
              ${
                mission.goals
                  ? `<p class="mt-1 text-sm text-ink-muted dark:text-darkmuted"><strong>Goal:</strong> ${escapeHtml(mission.goals)}</p>`
                  : ''
              }
            </div>
            <div class="w-full lg:w-64 shrink-0">
              <div class="flex items-center justify-between text-xs font-semibold mb-1.5">
                <span class="text-ink-muted dark:text-darkmuted">Progres (${stats.completed}/${stats.total})</span>
                <span class="text-brand">${stats.percent}%</span>
              </div>
              <div class="w-full h-3 rounded-full bg-[#E5E7EB] dark:bg-darkraised overflow-hidden">
                <div class="h-full rounded-full bg-brand transition-all duration-300" style="width: ${stats.percent}%;"></div>
              </div>
            </div>
          </div>
        </div>

        <!-- Mobile Toggle Daftar Lesson -->
        <div class="lg:hidden mb-4">
          <button
            type="button"
            data-action="toggle-mobile-lesson-list"
            class="btn-outline w-full justify-between"
          >
            <span>Daftar Lesson (${activeIdx + 1}/${stats.total})</span>
            <span>${state.mobileLessonListOpen ? 'Tutup ▲' : 'Buka ▼'}</span>
          </button>
          ${
            state.mobileLessonListOpen
              ? `<div class="mt-3 space-y-2 ast-card p-4">${renderLessonListItems(mission, activeIdx)}</div>`
              : ''
          }
        </div>

        <div class="grid lg:grid-cols-12 gap-6 items-start">
          <!-- Kolom Kiri: Daftar Lesson (Desktop) -->
          <aside class="hidden lg:block lg:col-span-4 xl:col-span-3 sticky top-6">
            <div class="ast-card p-4 max-h-[calc(100vh-48px)] overflow-y-auto" data-lenis-prevent>
              <p class="px-1 pb-3 text-xs font-bold uppercase tracking-[0.08em] text-ink-muted dark:text-darkmuted">
                Peta Lesson (${stats.total})
              </p>
              <div class="space-y-2">
                ${renderLessonListItems(mission, activeIdx)}
              </div>
              ${outlinePreviewHtml}
            </div>
          </aside>

          <!-- Kolom Kanan: Materi Lesson + Contoh Penerapan + Kuis -->
          <article class="lg:col-span-8 xl:col-span-9 min-w-0">
            <div class="ast-card p-6 sm:p-8 lg:p-9">
              <div class="flex flex-wrap items-center gap-2.5 text-xs font-bold uppercase tracking-[0.06em] mb-2">
                <span class="px-3 py-1 rounded-full bg-brand-wash dark:bg-darkraised text-brand-dark dark:text-brand">
                  Lesson ${activeIdx + 1} dari ${stats.total}
                </span>
                ${
                  lesson.read_time
                    ? `<span class="text-ink-muted dark:text-darkmuted">Estimasi baca ${escapeHtml(lesson.read_time)}</span>`
                    : ''
                }
              </div>

              <h2 class="font-display-tight text-2xl sm:text-[32px] text-ink dark:text-darktext mb-6">
                ${escapeHtml(lesson.title)}
              </h2>

              ${keyTermsHtml}

              <div class="flex items-center justify-end gap-1 mb-4">
                <span class="text-[11px] text-ink-muted dark:text-darkmuted mr-2">Ukuran teks</span>
                <button type="button" data-action="set-reading-size" data-size="sm" class="btn-outline min-h-[34px] px-3 text-xs ${readingSize === 'sm' ? 'border-brand text-brand' : ''}">A−</button>
                <button type="button" data-action="set-reading-size" data-size="md" class="btn-outline min-h-[34px] px-3 text-xs ${readingSize === 'md' ? 'border-brand text-brand' : ''}">A</button>
                <button type="button" data-action="set-reading-size" data-size="lg" class="btn-outline min-h-[34px] px-3 text-xs ${readingSize === 'lg' ? 'border-brand text-brand' : ''}">A+</button>
              </div>
              <div class="lesson-prose reading-size-${readingSize}">
                ${renderLessonMarkdown(lesson.content_markdown)}
              </div>

              ${exampleHtml}
              <section id="lesson-quick-note" class="mt-8 rounded-[22px] border border-hairline dark:border-darkborder p-5 sm:p-6">
                <div class="flex items-center justify-between gap-3"><div><span class="font-accent text-xl font-bold text-brand">Quick Notes</span><h3 class="font-display-tight text-xl text-ink dark:text-darktext">Catatan Pribadi</h3></div><span id="lesson-note-status" class="text-xs text-ink-muted dark:text-darkmuted">Auto-save</span></div>
                <p class="mt-1 text-xs text-ink-muted dark:text-darkmuted">Tulis pemahaman atau hal penting dari lesson ini. Catatan tersimpan di akunmu.</p>
                <textarea id="lesson-quick-note-input" data-lesson-id="${escapeHtml(lesson.id)}" rows="4" maxlength="10000" class="ast-input mt-3 resize-y" placeholder="Tulis catatan pribadimu di sini...">${escapeHtml(lessonNote)}</textarea>
                <p class="mt-2 text-[11px] text-ink-muted dark:text-darkmuted">Bonus +10 EXP satu kali per lesson jika catatan mencapai 12 karakter.</p>
              </section>
            </div>

            ${quizHtml}
          </article>
        </div>
      </section>
    `;
  }


  function getLevelSummary(xpValue) {
    let xp = Math.max(0, Number(xpValue) || 0);
    let level = 1;
    let required = 100;
    while (xp >= required) {
      xp -= required;
      level += 1;
      required = 100 + (level - 1) * 50;
    }
    const ranks = [
      [1, "Pemula Curi Start"],
      [2, "Pembelajar Aktif"],
      [3, "Penakluk Silabus"],
      [5, "Strategis Kuliah"],
      [7, "Master Curi Start"],
      [10, "Grandmaster Akademik"],
    ];
    let rank = ranks[0][1];
    for (const [minLevel, label] of ranks) if (level >= minLevel) rank = label;
    return { level, rank, currentXp: xp, requiredXp: required, progress: Math.round((xp / required) * 100), remaining: required - xp };
  }

  function renderDashboard(state) {
    const summary = state.dashboard || {};
    const profile = summary.profile || {};
    const xp = getLevelSummary(summary.xp_total || 0);
    const missions = Array.isArray(state.missions) ? state.missions : [];
    const totalLessons = missions.reduce((sum, mission) => sum + (mission.lessons?.length || 0), 0);
    const completedLessons = missions.reduce((sum, mission) => sum + (mission.lessons || []).filter((lesson) => lesson.is_completed).length, 0);
    const averageProgress = missions.length
      ? Math.round(missions.reduce((sum, mission) => sum + ((mission.lessons || []).filter((lesson) => lesson.is_completed).length / Math.max(1, mission.total_lessons || mission.outline_titles?.length || 12)) * 100, 0) / missions.length)
      : 0;
    const streak = Number(summary.streak?.current_streak || 0);
    const latest = missions[0] || null;
    const latestDone = latest ? (latest.lessons || []).filter((lesson) => lesson.is_completed).length : 0;
    const latestTotal = latest ? (latest.total_lessons || latest.outline_titles?.length || 12) : 0;
    const latestPct = latestTotal ? Math.round(latestDone / latestTotal * 100) : 0;
    const recent = Array.isArray(summary.xp_events) ? summary.xp_events : [];
    const greetingName = (profile.full_name || profile.email || "Mahasiswa").split(" ")[0];
    const avatar = profile.avatar_url
      ? '<img src="' + escapeHtml(profile.avatar_url) + '" alt="" class="w-10 h-10 rounded-full object-cover">'
      : '<span class="w-10 h-10 rounded-full bg-brand-wash text-brand-dark dark:bg-darkraised dark:text-brand flex items-center justify-center font-bold">' + escapeHtml((greetingName[0] || "A").toUpperCase()) + '</span>';
    const recentHtml = recent.length ? recent.map((event) => {
      const reasonLabels = {
        quiz_passed: "Lulus kuis wajib lesson",
        hard_quiz_correct: "Jawaban benar Quiz Sulit",
        hard_quiz_perfect: "Bonus Quiz Sulit sempurna",
        mission_generated: "Generate Mission baru",
        lesson_generated: "Generate +2 Lesson",
        note_written: "Menulis catatan pribadi",
        flashcard_mastered: "Menguasai flashcard",
      };
      const reason = reasonLabels[event.event_type] || String(event.event_type || "Aktivitas belajar").replaceAll("_", " ");
      const date = event.created_at ? new Date(event.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short" }) : "";
      return '<div class="flex items-center justify-between gap-3 py-3 border-b border-hairline dark:border-darkborder last:border-0"><div class="min-w-0"><p class="text-sm font-semibold text-ink dark:text-darktext capitalize">' + escapeHtml(reason) + '</p><p class="text-xs text-ink-muted dark:text-darkmuted">' + escapeHtml(date) + '</p></div><span class="text-sm font-bold text-emerald-600 dark:text-emerald-400">+' + Math.max(0, Number(event.points) || 0) + ' EXP</span></div>';
    }).join("") : '<p class="py-6 text-sm text-ink-muted dark:text-darkmuted text-center">Belum ada aktivitas EXP. Selesaikan lesson dan kuis untuk mulai mengumpulkannya.</p>';

    return `
      <section class="max-w-[1200px] mx-auto w-full px-5 sm:px-8 lg:px-10 py-8 sm:py-10 space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span class="font-accent text-2xl font-bold text-brand">Selamat belajar!</span>
            <h1 class="font-display-tight text-3xl sm:text-4xl text-ink dark:text-darktext">Halo, ${escapeHtml(greetingName)} 👋</h1>
            <p class="mt-1 text-sm text-ink-body dark:text-darkmuted">Satu langkah kecil hari ini membawa kamu lebih siap di kelas.</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button type="button" data-action="open-generate-modal" class="btn-primary-sm">＋ Generate Mission</button>
            <button type="button" data-nav="quiz" class="btn-outline">🧠 Latihan Quiz Sulit</button>
          </div>
        </div>

        <section class="rounded-[24px] p-6 sm:p-8 text-white bg-gradient-to-br from-[#3A3D8A] via-[#1B1D4D] to-[#0F1030] shadow-xl overflow-hidden relative">
          <div class="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div class="space-y-2">
              <div class="flex items-center gap-2"><span class="px-3 py-1 rounded-full bg-white/15 text-xs font-bold">LEVEL ${xp.level}</span><span class="font-accent text-lg text-[#FFC7A0]">${escapeHtml(xp.rank)}</span></div>
              <p class="text-sm text-white/75">Total EXP</p>
              <p class="font-display-tight text-4xl sm:text-5xl font-bold">${Number(summary.xp_total || 0).toLocaleString("id-ID")} <span class="text-lg text-white/70">EXP</span></p>
            </div>
            <div class="w-full sm:max-w-[360px] space-y-2">
              <div class="flex justify-between text-xs text-white/75"><span>Progres ke Level ${xp.level + 1}</span><span>${xp.progress}%</span></div>
              <div class="h-3 rounded-full bg-white/15 overflow-hidden"><div class="h-full rounded-full bg-[#FFC700]" style="width:${xp.progress}%"></div></div>
              <p class="text-xs text-white/70">Butuh ${xp.remaining} EXP lagi untuk naik level.</p>
            </div>
          </div>
        </section>

        <div class="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
          <article class="ast-card p-4 sm:p-5"><p class="text-xs text-ink-muted dark:text-darkmuted">Total Mission</p><p class="mt-2 text-2xl font-display-tight font-bold text-ink dark:text-darktext">${missions.length}</p><p class="text-xs text-ink-muted dark:text-darkmuted">Rata-rata progres ${averageProgress}%</p></article>
          <article class="ast-card p-4 sm:p-5"><p class="text-xs text-ink-muted dark:text-darkmuted">Lesson Tuntas</p><p class="mt-2 text-2xl font-display-tight font-bold text-ink dark:text-darktext">${completedLessons}</p><p class="text-xs text-ink-muted dark:text-darkmuted">Dari ${totalLessons} lesson tersedia</p></article>
          <article class="ast-card p-4 sm:p-5"><p class="text-xs text-ink-muted dark:text-darkmuted">Streak Belajar</p><p class="mt-2 text-2xl font-display-tight font-bold text-ink dark:text-darktext">🔥 ${streak} hari</p><p class="text-xs text-ink-muted dark:text-darkmuted">Konsisten sedikit demi sedikit</p></article>
          <button type="button" data-nav="limit" class="ast-card p-4 sm:p-5 text-left hover:border-brand transition"><p class="text-xs text-ink-muted dark:text-darkmuted">Kuota AI</p><p class="mt-2 text-2xl font-display-tight font-bold text-ink dark:text-darktext">${state.aiQuota?.total_remaining ?? "—"}</p><p class="text-xs text-ink-muted dark:text-darkmuted">Sisa permintaan hari ini · Lihat detail</p></button>
        </div>

        <div class="grid lg:grid-cols-5 gap-4">
          <section class="lg:col-span-3 ast-card p-5 sm:p-6">
            <div class="flex items-center justify-between gap-3 mb-4"><h2 class="font-display-tight text-xl text-ink dark:text-darktext">Lanjutkan Curi Start</h2><button type="button" data-nav="mission" class="text-xs font-bold text-brand">Semua Mission →</button></div>
            ${latest ? `
              <div class="rounded-2xl bg-brand-wash/60 dark:bg-darkraised p-5">
                <div class="flex items-start justify-between gap-3"><div><p class="text-xs font-bold uppercase tracking-wide text-brand-dark dark:text-brand">Mission Terbaru</p><h3 class="mt-1 font-display-tight text-xl text-ink dark:text-darktext">${escapeHtml(latest.title)}</h3><p class="mt-1 text-xs text-ink-muted dark:text-darkmuted">${latestDone}/${latestTotal} lesson tuntas</p></div><span class="text-sm font-bold text-brand">${latestPct}%</span></div>
                <div class="mt-4 h-2 rounded-full bg-white dark:bg-black/20 overflow-hidden"><div class="h-full bg-brand rounded-full" style="width:${latestPct}%"></div></div>
                <div class="mt-4 flex flex-wrap gap-2"><button type="button" data-action="open-mission" data-mission-id="${escapeHtml(latest.id)}" class="btn-primary-sm">Lanjut Belajar</button><button type="button" data-action="start-quiz-for-mission" data-mission-id="${escapeHtml(latest.id)}" class="btn-outline">Quiz Sulit</button><button type="button" data-action="open-flashcards" data-mission-id="${escapeHtml(latest.id)}" class="btn-outline">🃏 Flashcard</button></div>
              </div>
            ` : '<div class="py-8 text-center"><p class="text-sm text-ink-muted dark:text-darkmuted">Belum ada Mission. Mulai dengan membuat Mission pertamamu.</p><button type="button" data-action="open-generate-modal" class="btn-primary-sm mt-4">＋ Generate Mission</button></div>'}
          </section>
          <section class="lg:col-span-2 ast-card p-5 sm:p-6"><div class="flex items-center justify-between gap-3"><h2 class="font-display-tight text-xl text-ink dark:text-darktext">Aktivitas EXP Terbaru</h2><span class="text-xs text-ink-muted dark:text-darkmuted">Riwayat akun</span></div>${recentHtml}</section>
        </div>
        <div class="flex items-center gap-3 text-xs text-ink-muted dark:text-darkmuted">${avatar}<div class="min-w-0"><p class="font-semibold text-ink dark:text-darktext truncate">${escapeHtml(profile.full_name || "Akun ASTvibe")}</p><p class="truncate">${escapeHtml(profile.email || "")}</p></div></div>
      </section>
    `;
  }


  function renderQuizArena(state) {
    const missions = Array.isArray(state.missions) ? state.missions : [];
    const quiz = state.quizArena || { selectedMissionId: null, batches: [], batchesGenerated: 0 };
    const batches = Array.isArray(quiz.batches) ? quiz.batches : [];
    const selectedId = quiz.selectedMissionId || missions[0]?.id || "";
    const selectedMission = missions.find((mission) => mission.id === selectedId) || null;
    const lastBatch = batches[batches.length - 1] || null;
    const canGenerate = batches.length === 0 || Boolean(lastBatch?.submitted);
    const options = missions.map((mission) => '<option value="' + escapeHtml(mission.id) + '"' + (mission.id === selectedId ? ' selected' : '') + '>' + escapeHtml(mission.title) + '</option>').join("");

    const batchHtml = batches.map((batch, batchIndex) => {
      const questions = Array.isArray(batch.questions) ? batch.questions : [];
      const questionHtml = questions.map((question, index) => {
        const selected = batch.answers?.[index];
        const chosen = Number(selected);
        const feedbackClass = batch.submitted
          ? (question.is_correct ? 'border-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/20' : 'border-red-300 bg-red-50/70 dark:bg-red-950/20')
          : 'border-hairline dark:border-darkborder';
        const answerButtons = (question.options || []).map((option, optionIndex) => {
          const isChosen = Number.isInteger(chosen) && chosen === optionIndex;
          const isCorrectOption = batch.submitted && Number(question.correct_index) === optionIndex;
          const isWrongChosen = batch.submitted && isChosen && !question.is_correct;
          const optionClass = isCorrectOption
            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200'
            : isWrongChosen
              ? 'border-rose-400 bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200'
              : isChosen ? 'border-brand bg-brand-wash dark:bg-darkraised' : 'border-hairline dark:border-darkborder';
          return '<button type="button" data-action="hard-quiz-answer" data-batch-index="' + batchIndex + '" data-question-index="' + index + '" data-option-index="' + optionIndex + '" ' + (batch.submitted ? 'disabled' : '') + ' class="w-full text-left p-3 rounded-xl border ' + optionClass + ' disabled:cursor-default"><span class="inline-flex w-6 h-6 mr-2 rounded-full border border-current items-center justify-center text-[11px] font-bold">' + String.fromCharCode(65 + optionIndex) + '</span>' + escapeHtml(option) + '</button>';
        }).join("");
        const feedback = batch.submitted
          ? '<div class="rounded-xl bg-light-surface dark:bg-darkraised p-4 text-sm"><p class="font-semibold ' + (question.is_correct ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300') + '">' + (question.is_correct ? '✓ Jawaban benar (+25 EXP)' : '✕ Kurang tepat · Kunci: ' + String.fromCharCode(65 + Number(question.correct_index || 0)) + '. ' + escapeHtml(question.correct_answer || '')) + '</p><p class="mt-2 leading-relaxed text-ink-body dark:text-darkmuted">' + escapeHtml(question.explanation || '') + '</p></div>'
          : '';
        return '<article class="ast-card p-5 sm:p-6 space-y-3 ' + feedbackClass + '"><div class="flex items-center justify-between gap-3"><span class="text-xs font-bold text-brand">SOAL ' + (index + 1) + '</span><span class="text-[11px] text-ink-muted dark:text-darkmuted">HOTS · Analisis</span></div><h3 class="font-semibold text-ink dark:text-darktext leading-relaxed">' + escapeHtml(question.question) + '</h3><div class="grid gap-2">' + answerButtons + '</div>' + feedback + '</article>';
      }).join("");
      const result = batch.result || null;
      const resultHtml = result
        ? '<div class="rounded-2xl p-4 bg-brand-wash dark:bg-darkraised border border-brand/20"><p class="text-xs font-bold uppercase tracking-wide text-brand-dark dark:text-brand">Hasil Batch ' + batch.batchNumber + '</p><p class="mt-1 font-display-tight text-2xl text-ink dark:text-darktext">' + Number(result.correct_answers || 0) + '/3 benar</p><p class="text-sm text-ink-body dark:text-darkmuted">+' + Number(result.xp_awarded || 0) + ' EXP diperoleh' + (Number(result.correct_answers || 0) === 3 ? ' · termasuk bonus sempurna +20 EXP' : '') + '</p></div>'
        : '';
      const submitHtml = !batch.submitted
        ? '<div class="flex justify-end"><button type="button" data-action="submit-hard-quiz" data-batch-index="' + batchIndex + '" class="btn-primary-sm" ' + (batch.submitting ? 'disabled' : '') + '>' + (batch.submitting ? 'Memeriksa...' : 'Periksa Jawaban Batch Ini') + '</button></div>'
        : '';
      return '<section class="space-y-4"><div class="flex items-center justify-between gap-3"><h2 class="font-display-tight text-xl text-ink dark:text-darktext">Batch ' + batch.batchNumber + ' dari 4</h2><span class="text-xs text-ink-muted dark:text-darkmuted">' + (batch.submitted ? 'Selesai diperiksa' : 'Menunggu jawaban') + '</span></div>' + resultHtml + questionHtml + submitHtml + '</section>';
    }).join("");

    return `
      <section class="max-w-[1100px] mx-auto w-full px-5 sm:px-8 lg:px-10 py-8 sm:py-10 space-y-6">
        <div><span class="font-accent text-2xl font-bold text-brand">Mode Latihan Mendalam</span><h1 class="font-display-tight text-3xl sm:text-4xl text-ink dark:text-darktext">Quiz Latihan Sulit</h1><p class="mt-2 text-sm text-ink-body dark:text-darkmuted">Latih kemampuan analisis melalui soal HOTS, studi kasus, edge case, dan evaluasi konsep.</p></div>
        <div class="ast-card p-5 sm:p-6 space-y-4"><label for="hard-quiz-mission-select" class="block text-sm font-semibold text-ink dark:text-darktext">Pilih Mission</label><select id="hard-quiz-mission-select" class="ast-input w-full" ${missions.length ? "" : "disabled"}>${options}</select><div class="flex flex-wrap items-center justify-between gap-3"><p class="text-xs text-ink-muted dark:text-darkmuted">3 soal per batch · Maksimal 4 batch (12 soal) per sesi.</p><button type="button" data-action="generate-hard-quiz" class="btn-primary-sm" ${!selectedMission || !canGenerate || quiz.generating || batches.length >= 4 ? "disabled" : ""}>${quiz.generating ? "Menyusun 3 Soal..." : (batches.length ? "＋ Tambah 3 Soal Sulit Lagi" : "＋ Generate 3 Soal Sulit")}</button></div></div>
        ${!selectedMission ? '<div class="ast-card p-8 text-center text-sm text-ink-muted dark:text-darkmuted">Buat Mission terlebih dahulu untuk memulai Quiz Sulit.</div>' : ''}
        ${!batches.length && selectedMission ? '<div class="ast-card p-8 text-center"><p class="text-sm text-ink-muted dark:text-darkmuted">Pilih Mission lalu generate 3 soal analisis tingkat sulit untuk memulai sesi.</p></div>' : ''}
        ${batchHtml}
        ${batches.length === 4 && batches.every((batch) => batch.submitted) ? '<div class="rounded-2xl p-5 text-center bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300/60 text-emerald-800 dark:text-emerald-200 font-semibold">✓ Semua 4 batch sesi ini selesai. Kamu sudah menyelesaikan 12 soal sulit!<div class="mt-3"><button type="button" data-action="start-new-hard-quiz-session" class="btn-primary-sm">Mulai Sesi Baru</button></div></div>' : ''}
      </section>
    `;
  }

  function renderAiLimit(state) {
    const quota = state.aiQuota || {};
    const categories = [
      ["mission", "Generate Mission Baru", 3],
      ["lesson", "Generate +2 Lesson", 8],
      ["quiz", "Generate Quiz Sulit (+3 Soal)", 9],
    ];
    const logs = Array.isArray(quota.logs) ? quota.logs : [];
    const totalLimit = Number(quota.total_limit || 20);
    const used = Number(quota.total_used || 0);
    const remaining = Math.max(0, totalLimit - used);
    const resetText = quota.reset_at ? new Date(quota.reset_at).toLocaleString("id-ID") : "00:00";
    const rows = categories.map(([key, label, fallbackLimit]) => {
      const item = quota.categories?.[key] || {};
      const limit = Number(item.limit ?? fallbackLimit);
      const count = Number(item.used || 0);
      const pct = Math.min(100, Math.round(count / limit * 100));
      return '<div class="ast-card p-5 space-y-3"><div class="flex justify-between gap-3"><h3 class="font-semibold text-ink dark:text-darktext">' + label + '</h3><span class="text-sm font-bold text-brand">' + count + '/' + limit + '</span></div><div class="h-2 rounded-full bg-brand-wash dark:bg-darkraised overflow-hidden"><div class="h-full bg-brand rounded-full" style="width:' + pct + '%"></div></div><p class="text-xs text-ink-muted dark:text-darkmuted">Sisa ' + Math.max(0, limit - count) + ' permintaan</p></div>';
    }).join("");
    const logHtml = logs.length ? logs.map((log) => '<div class="flex flex-wrap items-center justify-between gap-2 py-3 border-b border-hairline dark:border-darkborder last:border-0"><div><p class="text-sm font-semibold text-ink dark:text-darktext">' + escapeHtml(log.detail || log.operation || "Permintaan AI") + '</p><p class="text-xs text-ink-muted dark:text-darkmuted">' + escapeHtml(log.model || "Model AI") + '</p></div><time class="text-xs text-ink-muted dark:text-darkmuted">' + escapeHtml(log.created_at ? new Date(log.created_at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) : "") + '</time></div>').join("") : '<p class="py-6 text-sm text-center text-ink-muted dark:text-darkmuted">Belum ada penggunaan AI hari ini.</p>';
    return `
      <section class="max-w-[1100px] mx-auto w-full px-5 sm:px-8 lg:px-10 py-8 sm:py-10 space-y-6">
        <div><span class="font-accent text-2xl font-bold text-brand">Transparansi Penggunaan</span><h1 class="font-display-tight text-3xl sm:text-4xl text-ink dark:text-darktext">Limit AI</h1><p class="mt-2 text-sm text-ink-body dark:text-darkmuted">Pantau penggunaan Gemini agar permintaan AI tetap terkontrol.</p></div>
        <section class="rounded-[24px] p-6 sm:p-8 text-white bg-gradient-to-br from-[#3A3D8A] via-[#1B1D4D] to-[#0F1030]"><p class="text-sm text-white/70">Sisa kuota harian</p><p class="mt-1 font-display-tight text-5xl font-bold">${quota.total_remaining === undefined ? remaining : Number(quota.total_remaining)}<span class="text-xl text-white/70">/${totalLimit}</span></p><div class="mt-4 h-2 rounded-full bg-white/15 overflow-hidden"><div class="h-full bg-[#FFC700] rounded-full" style="width:${Math.min(100, Math.round(used / totalLimit * 100))}%"></div></div><p class="mt-3 text-xs text-white/70">Reset kuota: ${escapeHtml(resetText)} · <span id="quota-reset-countdown" class="font-semibold text-white">Menghitung...</span></p></section>
        <div class="grid md:grid-cols-3 gap-3">${rows}</div>
        <section class="ast-card p-5 sm:p-6"><div class="flex items-center justify-between gap-3"><h2 class="font-display-tight text-xl text-ink dark:text-darktext">Riwayat Penggunaan AI Hari Ini</h2><span class="text-xs text-ink-muted dark:text-darkmuted">Log server</span></div>${logHtml}</section>
      </section>
    `;
  }

  return {
    renderSkeletonView,
    renderBeranda,
    renderDashboard,
    renderQuizArena,
    renderAiLimit,
    renderMissionList,
    renderMissionWorkspace,
  };
})();
