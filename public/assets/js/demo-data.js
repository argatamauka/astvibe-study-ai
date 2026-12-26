/* ==========================================================================
   Data Contoh Demo: Pengantar Struktur Data & Algoritma (12 Outline Titles)
   Berisi 3 lesson awal lengkap + bank lesson 4 s.d. 12 agar tombol
   "Generate 2 Lesson Lagi" bisa diuji penuh tanpa API key.
   ========================================================================== */
window.AST_DEMO_DATA = (function () {
  const OUTLINE_TITLES = [
    'Apa Itu Struktur Data & Mengapa Penting?',
    'Memori Komputer, Alamat, dan Konsep Array',
    'Kompleksitas Waktu (Big-O Notation) Dasar',
    'Singly Linked List: Menyimpan Data Berantai',
    'Stack (LIFO): Prinsip Tumpukan dalam Komputasi',
    'Queue (FIFO): Antrean Proses dan Penjadwalan',
    'Recursion: Fungsi yang Memanggil Dirinya Sendiri',
    'Hash Table: Pencarian Super Cepat dengan Key-Value',
    'Sorting Dasar: Bubble Sort vs Insertion Sort',
    'Binary Search: Membagi Masalah Menjadi Setengah',
    'Tree & Binary Search Tree (BST) Dasar',
    'Memilih Struktur Data yang Tepat untuk Kasus Nyata',
  ];

  const LESSON_BANK = [
    {
      title: OUTLINE_TITLES[0],
      read_time: '6 menit',
      key_terms: [
        { term: 'Struktur Data', definition: 'Cara sistematis mengorganisasi, menyimpan, dan mengelola data agar efisien diakses maupun diubah.' },
        { term: 'Algoritma', definition: 'Urutan langkah logis dan terbatas untuk menyelesaikan suatu masalah menggunakan data.' },
        { term: 'Trade-off', definition: 'Pertimbangan untung-rugi antara kecepatan waktu proses dan pemakaian memori.' },
      ],
      content_markdown: `### Gambaran Besar Sebelum Masuk Kelas
Bayangkan mencari satu nama mahasiswa dari 2.000 lembar kertas yang ditumpuk acak di lantai dibanding mencari di lemari arsip yang sudah urut abjad. Di dunia pemrograman, ==Struktur Data== adalah lemari arsipnya, sedangkan ==Algoritma== adalah langkah-langkah yang kamu lakukan untuk mencari atau merapikan isinya.

- **Mengapa dosen selalu menekankan bab ini?** Karena kode yang "sekadar jalan" untuk 10 data bisa langsung macet ketika melayani 100.000 pengguna kampus.
- **Prinsip utama:** Tidak ada satu struktur data terbaik untuk semua kondisi; selalu ada ==Trade-off== antara kecepatan akses, kemudahan sisip data, dan penggunaan RAM.
- **Mental model awal:** Sebelum memilih sintaks bahasa pemrograman (C++, Python, atau Java), tentukan dulu operasi apa yang paling sering dilakukan aplikasi: **baca**, **tambah**, **hapus**, atau **cari**.

### Hubungan dengan Mata Kuliah Lain
Konsep ini menjadi fondasi untuk Basis Data (indeks tabel), Sistem Operasi (penjadwalan proses), hingga AI/Machine Learning (pengolahan matriks dan graf).`,
      practical_example: {
        title: 'Mengelola Riwayat KRS Mahasiswa',
        scenario: 'Kamu membuat fitur cek apakah seorang mahasiswa sudah mengambil mata kuliah prasyarat dari daftar 50 mata kuliah.',
        code_or_steps: `// Cara acak (list biasa): cek satu per satu
sudahAmbil = ["Algoritma", "Kalkulus", "Basis Data", ...]
apakahAda("Algoritma") -> cek dari indeks 0 sampai ketemu

// Cara terstruktur (Set / Hash): lompat langsung ke kunci
sudahAmbilSet = { "Algoritma", "Kalkulus", "Basis Data" }
sudahAmbilSet.has("Algoritma") -> langsung ketemu`,
        takeaway: 'Memilih wadah data yang cocok sejak awal langsung memotong waktu pencarian tanpa perlu menambah spesifikasi server.',
      },
      quiz: [
        {
          question: 'Analogi paling tepat untuk membedakan Struktur Data dan Algoritma adalah...',
          options: [
            'Struktur Data adalah cara menyusun bahan di rak, Algoritma adalah resep langkah memasaknya',
            'Struktur Data hanya dipakai di website, Algoritma hanya dipakai di database',
            'Keduanya adalah nama lain dari bahasa pemrograman',
            'Algoritma menyimpan data di RAM, Struktur Data menampilkan UI',
          ],
          correct_index: 0,
          explanation: 'Struktur Data mengatur cara data disusun dan disimpan, sedangkan Algoritma adalah langkah logis yang memproses data tersebut.',
        },
        {
          question: 'Apa yang dimaksud dengan trade-off dalam pemilihan struktur data?',
          options: [
            'Menghapus seluruh data lama agar RAM kosong',
            'Kompromi antara efisiensi waktu proses dan pemakaian memori/kemudahan operasi',
            'Mengganti bahasa pemrograman setiap minggu',
            'Menjalankan dua server sekaligus tanpa biaya',
          ],
          correct_index: 1,
          explanation: 'Setiap struktur data unggul di operasi tertentu (misalnya baca cepat) namun punya biaya di sisi lain (misalnya memori lebih besar atau sisip data lebih lambat).',
        },
        {
          question: 'Pertanyaan pertama yang tepat sebelum memilih struktur data adalah...',
          options: [
            'Warna tema apa yang dipakai aplikasi?',
            'Operasi apa yang paling sering dilakukan terhadap data tersebut?',
            'Berapa harga domain website?',
            'Framework CSS mana yang sedang populer?',
          ],
          correct_index: 1,
          explanation: 'Mengetahui apakah aplikasi lebih sering mencari, membaca acak, atau menyisip data di tengah akan langsung mengarahkan ke struktur data yang paling efisien.',
        },
      ],
    },
    {
      title: OUTLINE_TITLES[1],
      read_time: '7 menit',
      key_terms: [
        { term: 'Memori Kontigu', definition: 'Blok alamat RAM yang tersusun berdampingan tanpa celah.' },
        { term: 'Array', definition: 'Kumpulan elemen bertipe sama yang disimpan berurutan di memori dengan indeks mulai dari 0.' },
        { term: 'Random Access', definition: 'Kemampuan mengakses elemen ke-n secara langsung tanpa menelusuri elemen sebelumnya.' },
      ],
      content_markdown: `### Bagaimana Array Duduk di RAM
Anggap RAM komputer seperti deretan loker kampus yang bernomor urut. ==Array== memesan beberapa loker yang letaknya tepat berdampingan — kondisi ini disebut ==Memori Kontigu==.

- **Kenapa indeks dimulai dari 0?** Karena indeks menyatakan *jarak lompatan* (offset) dari alamat awal. Elemen pertama berjarak 0 langkah dari alamat awal!
- **Kekuatan utama:** ==Random Access==. Komputer cukup menghitung rumus \`alamat_awal + (indeks × ukuran_tipe_data)\` untuk langsung mendarat di nilai yang dicari.
- **Kelemahan klasik:** Menambah elemen di tengah array memaksa semua elemen di belakangnya **digeser ke kanan** satu per satu.

### Kapan Array Jadi Pilihan Terbaik?
Gunakan array saat jumlah data cenderung stabil dan kamu sangat sering membaca elemen berdasarkan posisi (indeks), misalnya tabel nilai mingguan atau koordinat piksel gambar.`,
      practical_example: {
        title: 'Menghitung Alamat & Menyisip Nilai Mahasiswa',
        scenario: 'Daftar nilai kuis 5 mahasiswa tersimpan dalam array mulai dari alamat memori 1000 (tiap angka memakan 4 byte).',
        code_or_steps: `nilai = [78, 84, 91, 75, 88]
// Akses indeks 3 (75) secara instan:
alamat = 1000 + (3 * 4) = 1012  // langsung ketemu!

// Menyisip nilai 90 di indeks 1:
// 88 geser ke [5], 75 -> [4], 91 -> [3], 84 -> [2]
nilai = [78, 90, 84, 91, 75, 88]`,
        takeaway: 'Baca lewat indeks sangat cepat (1 langkah hitungan), tetapi menyisip di awal atau tengah membutuhkan proses geser.',
      },
      quiz: [
        {
          question: 'Mengapa array mendukung Random Access yang sangat cepat?',
          options: [
            'Karena setiap elemen disimpan teracak di harddisk',
            'Karena elemen tersimpan berdampingan (kontigu) sehingga alamat indeks bisa dihitung langsung',
            'Karena array hanya boleh menyimpan maksimal 10 angka',
            'Karena array otomatis mengurutkan data setiap kali dibuka',
          ],
          correct_index: 1,
          explanation: 'Dengan alamat awal tetap dan ukuran tiap elemen sama, komputer cukup menghitung offset untuk langsung melompat ke indeks tujuan.',
        },
        {
          question: 'Jika alamat awal array integer (4 byte per elemen) adalah 2000, di alamat mana indeks ke-2 berada?',
          options: ['2002', '2004', '2008', '2012'],
          correct_index: 2,
          explanation: 'Rumusnya: 2000 + (2 × 4) = 2008.',
        },
        {
          question: 'Apa konsekuensi menyisip elemen baru tepat di indeks ke-0 pada array berisi 1.000 data?',
          options: [
            'Tidak ada elemen lain yang perlu dipindahkan',
            'Seluruh 1.000 elemen lama harus digeser satu posisi ke kanan',
            'Hanya elemen terakhir yang dihapus',
            'Array otomatis berubah menjadi pohon biner',
          ],
          correct_index: 1,
          explanation: 'Karena array wajib menempati memori berurutan, membuka ruang di depan memaksa seluruh elemen sesudahnya bergeser.',
        },
      ],
    },
    {
      title: OUTLINE_TITLES[2],
      read_time: '8 menit',
      key_terms: [
        { term: 'Big-O Notation', definition: 'Notasi matematis untuk menggambarkan laju pertumbuhan waktu atau memori algoritma saat ukuran input membesar.' },
        { term: 'O(1)', definition: 'Waktu konstan: jumlah langkah tetap sama berapa pun besarnya data.' },
        { term: 'O(n)', definition: 'Waktu linear: jumlah langkah bertambah sebanding lurus dengan banyaknya data.' },
      ],
      content_markdown: `### Mengukur Kecepatan Tanpa Terpengaruh Spesifikasi Laptop
Dua mahasiswa bisa menjalankan kode yang sama di laptop berbeda dan mendapat angka milidetik yang berbeda. Karena itu ilmu komputer memakai ==Big-O Notation==: kita menghitung **pertumbuhan jumlah langkah** terhadap jumlah data \`n\`, bukan detik stopwatch.

- ==O(1)== **(Konstan):** Akses \`array[5]\`. Mau datanya 10 atau 10 juta, tetap cukup 1 langkah hitungan.
- ==O(n)== **(Linear):** Mencari nama di absen yang tidak urut. Jika data jadi 10× lebih banyak, waktu terburuk juga jadi 10× lebih lama.
- **O(n²) (Kuadratik):** Dua perulangan (*nested loop*) yang saling membandingkan semua pasangan data. Untuk 1.000 data, langkahnya mencapai 1.000.000!

### Fokus ke Skenario Terburuk (Worst Case)
Di kuliah, analisis Big-O umumnya melihat **kasus terburuk** agar kita tahu batas aman performa program saat data pengguna membesar.`,
      practical_example: {
        title: 'Deteksi NIM Duplikat pada Panitia Seminar',
        scenario: 'Kamu punya daftar 5.000 NIM pendaftar dan ingin memeriksa apakah ada NIM yang terdaftar dua kali.',
        code_or_steps: `// Pendekatan O(n²): nested loop (~25 juta perbandingan!)
for (i = 0; i < n; i++)
  for (j = i + 1; j < n; j++)
    if (nim[i] == nim[j]) ketemu = true;

// Pendekatan O(n): catat ke Set sambil berjalan (5.000 langkah!)
sudahAda = new Set();
for (x of nim) {
  if (sudahAda.has(x)) ketemu = true;
  sudahAda.add(x);
}`,
        takeaway: 'Mengubah pola dari O(n²) ke O(n) sering membuat proses yang tadinya macet beberapa detik selesai dalam sekejap.',
      },
      quiz: [
        {
          question: 'Mengapa Big-O lebih dipilih daripada sekadar mengukur waktu eksekusi dalam milidetik?',
          options: [
            'Karena milidetik tidak bisa diukur di komputer modern',
            'Karena Big-O menunjukkan pertumbuhan langkah terlepas dari perbedaan kecepatan hardware',
            'Karena Big-O selalu bernilai lebih kecil dari 1',
            'Karena Big-O hanya dipakai saat ujian tertulis',
          ],
          correct_index: 1,
          explanation: 'Big-O berfokus pada skalabilitas algoritma saat jumlah input n bertambah besar, bebas dari bias prosesor atau RAM.',
        },
        {
          question: 'Operasi membaca nilai pada indeks tertentu di dalam array memiliki kompleksitas waktu...',
          options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
          correct_index: 0,
          explanation: 'Alamat memori dihitung langsung dari indeks sehingga jumlah langkahnya konstan O(1).',
        },
        {
          question: 'Dua perulangan for bersarang (nested loop) yang masing-masing menelusuri n elemen umumnya menghasilkan...',
          options: ['O(1)', 'O(n)', 'O(n²)', 'O(n log n)'],
          correct_index: 2,
          explanation: 'Untuk setiap n langkah di loop luar, loop dalam berjalan n kali sehingga total operasi proporsional dengan n × n = O(n²).',
        },
      ],
    },
    {
      title: OUTLINE_TITLES[3],
      read_time: '7 menit',
      key_terms: [
        { term: 'Node', definition: 'Unit terkecil pada linked list yang berisi data dan penunjuk (pointer) ke node berikutnya.' },
        { term: 'Pointer / Next', definition: 'Referensi alamat memori yang menghubungkan satu node ke node selanjutnya.' },
        { term: 'Head', definition: 'Penunjuk ke node paling awal sebagai pintu masuk seluruh linked list.' },
      ],
      content_markdown: `### Seperti Permainan Berburu Petunjuk
Berbeda dari array yang wajib duduk berdampingan, elemen di **Singly Linked List** boleh tersebar di mana saja di RAM. Setiap elemen dibungkus dalam ==Node== yang menyimpan nilai sekaligus ==Pointer / Next== menuju lokasi elemen berikutnya.

- **Titik masuk tunggal:** Semua penelusuran dimulai dari ==Head==. Jika pointer \`head\` hilang, seluruh rantai tidak bisa diakses.
- **Kelebihan:** Menyisip atau menghapus di bagian depan cukup memindahkan 1–2 pointer — **O(1)** tanpa menggeser data lain!
- **Kekurangan:** Tidak bisa lompat langsung ke elemen ke-5. Kamu wajib menelusuri rantai dari node 1 → 2 → 3 → 4 → 5 (**O(n)**).`,
      practical_example: {
        title: 'Playlist Lagu Sederhana (Lanjut ke Berikutnya)',
        scenario: 'Kamu membuat fitur tambah lagu baru di awal antrean tanpa menggeser ratusan lagu lain.',
        code_or_steps: `// Tambah lagu baru di awal (head):
nodeBaru = { judul: "Lagu Baru", next: head };
head = nodeBaru;
// Selesai dalam 2 baris, tetap O(1)!`,
        takeaway: 'Linked list bersinar ketika aplikasi sering menyisip/menghapus data di awal atau tengah lewat referensi node.',
      },
      quiz: [
        {
          question: 'Dua komponen utama yang tersimpan di dalam satu node Singly Linked List adalah...',
          options: [
            'Indeks angka dan nama file',
            'Data (nilai) dan pointer/referensi ke node berikutnya',
            'Dua pointer: ke depan dan ke atas',
            'Kunci enkripsi dan tanggal dibuat',
          ],
          correct_index: 1,
          explanation: 'Setiap node menyimpan nilai datanya sendiri plus referensi (next) menuju node selanjutnya.',
        },
        {
          question: 'Berapa kompleksitas waktu menyisip node baru di bagian paling depan (Head) linked list?',
          options: ['O(1)', 'O(n)', 'O(n²)', 'O(log n)'],
          correct_index: 0,
          explanation: 'Cukup arahkan next node baru ke head lama lalu pindahkan head — tidak ada elemen lain yang digeser.',
        },
        {
          question: 'Kelemahan utama Singly Linked List dibanding Array saat mencari elemen ke-k adalah...',
          options: [
            'Linked list tidak bisa menyimpan angka',
            'Tidak mendukung Random Access sehingga harus ditelusuri dari head satu per satu',
            'Ukuran linked list tidak boleh lebih dari 5 node',
            'Linked list selalu lebih boros waktu saat insert di depan',
          ],
          correct_index: 1,
          explanation: 'Karena lokasinya tidak berdampingan di RAM, posisi elemen ke-k tidak dapat dihitung dengan rumus offset.',
        },
      ],
    },
    {
      title: OUTLINE_TITLES[4],
      read_time: '6 menit',
      key_terms: [
        { term: 'LIFO', definition: 'Last In, First Out — elemen terakhir yang masuk menjadi yang pertama kali keluar.' },
        { term: 'Push & Pop', definition: 'Push menambah elemen ke puncak tumpukan; Pop mengambil dan menghapus elemen puncak.' },
        { term: 'Call Stack', definition: 'Tumpukan internal memori yang mencatat pemanggilan fungsi aktif dalam program.' },
      ],
      content_markdown: `### Analogi Tumpukan Piring di Kantin
Struktur data **Stack** mengikuti prinsip ketat ==LIFO== (*Last In, First Out*). Piring yang paling terakhir kamu taruh di paling atas akan menjadi piring pertama yang diambil.

- **Operasi inti:** ==Push & Pop== sama-sama bekerja di satu ujung saja (disebut *top*), sehingga keduanya berjalan sangat cepat: **O(1)**.
- **Peek / Top:** Melihat elemen paling atas tanpa mengeluarkannya.
- **Peran tersembunyi di balik layar:** ==Call Stack== menjaga urutan kembalinya program ketika fungsi A memanggil fungsi B lalu fungsi C.`,
      practical_example: {
        title: 'Fitur Undo (Ctrl+Z) & Cek Kurung Seimbang',
        scenario: 'Editor teks mencatat setiap ketikan terbaru agar tombol Undo selalu membatalkan aksi terakhir.',
        code_or_steps: `aksiStack = []
aksiStack.push("Ketik 'Halo'")
aksiStack.push("Bold teks")
aksiStack.push("Hapus paragraf")

// Saat pengguna menekan Ctrl+Z:
terakhir = aksiStack.pop() // "Hapus paragraf" dibatalkan!`,
        takeaway: 'Setiap kali sebuah fitur membutuhkan pola "balik ke kondisi paling akhir", Stack adalah solusi paling natural.',
      },
      quiz: [
        {
          question: 'Prinsip kerja utama pada struktur data Stack adalah...',
          options: ['FIFO (First In, First Out)', 'LIFO (Last In, First Out)', 'Acak sesuai abjad', 'Prioritas nilai terbesar'],
          correct_index: 1,
          explanation: 'Elemen yang terakhir dimasukkan (push) selalu dikeluarkan paling dulu (pop).',
        },
        {
          question: 'Jika berurutan dilakukan push(10), push(20), push(30), lalu pop(), nilai berapa yang keluar?',
          options: ['10', '20', '30', 'Tidak ada'],
          correct_index: 2,
          explanation: '30 adalah elemen terakhir yang masuk sehingga berada di puncak stack dan keluar pertama kali.',
        },
        {
          question: 'Manakah contoh penggunaan Stack paling tepat di dunia nyata?',
          options: [
            'Antrean loket bank',
            'Tombol Undo pada editor dokumen',
            'Daftar menu restoran statis',
            'Jadwal print dokumen berurutan',
          ],
          correct_index: 1,
          explanation: 'Tombol Undo selalu membatalkan perubahan paling terakhir yang dilakukan pengguna.',
        },
      ],
    },
    {
      title: OUTLINE_TITLES[5],
      read_time: '6 menit',
      key_terms: [
        { term: 'FIFO', definition: 'First In, First Out — elemen yang masuk paling awal dilayani terlebih dahulu.' },
        { term: 'Enqueue', definition: 'Operasi menambahkan elemen baru ke bagian belakang antrean (rear).' },
        { term: 'Dequeue', definition: 'Operasi mengeluarkan elemen paling depan antrean (front).' },
      ],
      content_markdown: `### Keadilan Urutan Layanan
Jika Stack adalah tumpukan piring, **Queue** adalah antrean pembelian tiket kereta. Prinsipnya adalah ==FIFO==: siapa yang datang paling dulu, dia yang dilayani paling awal.

- **Dua ujung aktif:** ==Enqueue== selalu masuk lewat ujung belakang (*rear*), sementara ==Dequeue== selalu keluar lewat ujung depan (*front*).
- **Penggunaan di sistem nyata:** Printer kampus, antrean pesan WhatsApp, buffering video, hingga **Breadth-First Search (BFS)** pada graf.`,
      practical_example: {
        title: 'Antrean Cetak Tugas di Lab Komputer',
        scenario: 'Tiga mahasiswa mengirim file PDF hampir bersamaan ke satu printer jaringan.',
        code_or_steps: `queue = []
queue.push("Tugas_Andi.pdf")   // enqueue
queue.push("Tugas_Budi.pdf")
queue.push("Tugas_Citra.pdf")

printerCetak = queue.shift()   // dequeue -> "Tugas_Andi.pdf" dicetak duluan`,
        takeaway: 'Queue menjaga urutan tetap adil dan mencegah permintaan awal tertahan tanpa batas oleh permintaan baru.',
      },
      quiz: [
        {
          question: 'Operasi memasukkan data baru ke bagian belakang Queue disebut...',
          options: ['Pop', 'Push', 'Enqueue', 'Dequeue'],
          correct_index: 2,
          explanation: 'Enqueue menambahkan elemen ke ujung belakang (rear), sedangkan Dequeue mengeluarkan dari ujung depan (front).',
        },
        {
          question: 'Skenario mana yang paling sesuai menggunakan Queue?',
          options: [
            'Riwayat tombol Back browser',
            'Antrean request pengiriman email massal',
            'Pengecekan kurung buka-tutup',
            'Rekaman langkah Undo di Photoshop',
          ],
          correct_index: 1,
          explanation: 'Request yang masuk lebih awal sebaiknya diproses lebih awal mengikuti prinsip FIFO.',
        },
        {
          question: 'Urutan keluar jika kita melakukan enqueue(A), enqueue(B), dequeue(), enqueue(C), dequeue() adalah...',
          options: ['B lalu C', 'A lalu C', 'A lalu B', 'C lalu A'],
          correct_index: 2,
          explanation: 'Dequeue pertama mengeluarkan A, kemudian C masuk di belakang B, lalu dequeue kedua mengeluarkan B.',
        },
      ],
    },
    {
      title: OUTLINE_TITLES[6],
      read_time: '7 menit',
      key_terms: [
        { term: 'Base Case', definition: 'Kondisi berhenti pada fungsi rekursif agar tidak memanggil diri sendiri selamanya.' },
        { term: 'Recursive Case', definition: 'Langkah pemecahan masalah menjadi sub-masalah lebih kecil lalu memanggil kembali fungsi yang sama.' },
        { term: 'Stack Overflow', definition: 'Error akibat Call Stack penuh karena rekursi terlalu dalam atau tidak memiliki base case.' },
      ],
      content_markdown: `### Memecah Masalah Besar Menjadi Versi Mini
**Recursion** terjadi saat sebuah fungsi menyelesaikan masalah dengan cara memanggil dirinya sendiri untuk input yang lebih kecil.

- **Syarat wajib #1 —** ==Base Case==: rem pengaman yang menentukan kapan pemanggilan berhenti.
- **Syarat wajib #2 —** ==Recursive Case==: setiap pemanggilan wajib makin mendekati *base case*.
- **Waspadai** ==Stack Overflow==: jika lupa base case atau input terlalu dalam, tumpukan Call Stack akan penuh dan program crash.`,
      practical_example: {
        title: 'Menghitung Faktorial & Menelusuri Folder Bertingkat',
        scenario: 'Kamu ingin menjumlahkan ukuran seluruh file di dalam folder utama beserta semua subfoldernya.',
        code_or_steps: `function hitungFaktorial(n) {
  if (n <= 1) return 1;        // Base case
  return n * hitungFaktorial(n - 1); // Recursive case
}
// hitungFaktorial(4) = 4 * 3 * 2 * 1 = 24`,
        takeaway: 'Rekursi sangat rapi untuk data bersarang seperti folder komputer, menu dropdown bertingkat, dan pohon (Tree).',
      },
      quiz: [
        {
          question: 'Apa yang terjadi jika fungsi rekursif tidak memiliki base case yang valid?',
          options: [
            'Fungsi otomatis mengembalikan 0',
            'Terjadi pemanggilan tak berujung hingga error Stack Overflow',
            'Kecepatan program menjadi dua kali lipat',
            'Data diubah menjadi array',
          ],
          correct_index: 1,
          explanation: 'Tanpa kondisi berhenti, setiap panggilan terus menumpuk di Call Stack sampai batas memori habis.',
        },
        {
          question: 'Bagian rekursi yang memastikan ukuran masalah terus mengecil menuju kondisi berhenti disebut...',
          options: ['Global Variable', 'Recursive Case', 'Loop Counter', 'Pointer'],
          correct_index: 1,
          explanation: 'Recursive case memanggil fungsi kembali dengan argumen lebih sederhana yang mendekat ke base case.',
        },
        {
          question: 'Struktur mana yang secara alami sangat cocok ditelusuri memakai rekursi?',
          options: ['Satu angka integer', 'Hierarki folder & subfolder komputer', 'Satu string tetap', 'Boolean true/false'],
          correct_index: 1,
          explanation: 'Setiap subfolder memiliki struktur yang identik dengan folder induknya sehingga cocok dipecah secara rekursif.',
        },
      ],
    },
    {
      title: OUTLINE_TITLES[7],
      read_time: '7 menit',
      key_terms: [
        { term: 'Hash Function', definition: 'Fungsi matematis yang mengubah key menjadi indeks angka di dalam array internal.' },
        { term: 'Collision', definition: 'Kondisi ketika dua key berbeda menghasilkan indeks hash yang sama.' },
        { term: 'Key-Value Pair', definition: 'Pasangan kunci unik dan nilai data yang tersimpan untuk pencarian instan.' },
      ],
      content_markdown: `### Rahasia Pencarian O(1) Rata-Rata
Pernah heran bagaimana aplikasi bisa langsung menampilkan profil mahasiswa begitu kamu mengetik NIM? Rahasianya adalah **Hash Table** yang menyimpan ==Key-Value Pair==.

- ==Hash Function== mengubah string NIM (misal \`"F55123001"\`) menjadi nomor slot array secara cepat.
- **Potensi** ==Collision==: dua kunci berbeda bisa saja mendarat di slot yang sama. Solusinya antara lain *chaining* (menyimpan linked list di slot tersebut) atau *open addressing*.`,
      practical_example: {
        title: 'Menghitung Frekuensi Kata dalam Esai',
        scenario: 'Kamu ingin mengetahui berapa kali setiap istilah muncul di sebuah paragraf panjang.',
        code_or_steps: `const kata = ["ai", "data", "ai", "kuliah", "ai", "data"];
const hitung = {};
for (const k of kata) {
  hitung[k] = (hitung[k] || 0) + 1;
}
// Hasil: { ai: 3, data: 2, kuliah: 1 }`,
        takeaway: 'Hash Table (Object/Map/Dictionary) mengubah tugas pencarian berulang yang lambat menjadi hitungan instan.',
      },
      quiz: [
        {
          question: 'Peran utama Hash Function pada Hash Table adalah...',
          options: [
            'Mengurutkan nilai dari terkecil ke terbesar',
            'Memetakan key menjadi indeks array untuk akses cepat',
            'Menghapus data yang duplikat otomatis',
            'Memperbesar ukuran font tampilan',
          ],
          correct_index: 1,
          explanation: 'Hash Function menghitung posisi slot penyimpanan secara langsung dari key yang diberikan.',
        },
        {
          question: 'Situasi dua key berbeda menghasilkan nilai hash/indeks yang sama disebut...',
          options: ['Overflow', 'Collision', 'Recursion', 'Indexing'],
          correct_index: 1,
          explanation: 'Collision wajar terjadi pada tabel terbatas dan ditangani lewat teknik seperti chaining atau open addressing.',
        },
        {
          question: 'Berapa kompleksitas waktu pencarian rata-rata di Hash Table yang dirancang baik?',
          options: ['O(1)', 'O(n)', 'O(n²)', 'O(2^n)'],
          correct_index: 0,
          explanation: 'Akses lewat hasil hash function mengarah langsung ke slot yang bersangkutan.',
        },
      ],
    },
    {
      title: OUTLINE_TITLES[8],
      read_time: '7 menit',
      key_terms: [
        { term: 'Bubble Sort', definition: 'Pengurutan yang berulang kali menukar dua elemen bersebelahan jika salah urut.' },
        { term: 'Insertion Sort', definition: 'Pengurutan seperti menyusun kartu remi di tangan: ambil satu lalu sisipkan di posisi tepat.' },
        { term: 'Stable Sort', definition: 'Algoritma urut yang mempertahankan urutan asli elemen bernilai sama.' },
      ],
      content_markdown: `### Dua Cara Klasik Memahami Pengurutan
Sebelum belajar algoritma cepat seperti Merge Sort atau Quick Sort, dosen hampir pasti memperkenalkan dua dasar ini:

- ==Bubble Sort==: membandingkan elemen bersebelahan lalu menukarnya terus-menerus hingga angka terbesar "menggelembung" ke kanan. Mudah dibaca, namun sangat lambat (**O(n²)**).
- ==Insertion Sort==: menyisipkan elemen satu per satu ke sisi kiri yang sudah rapi. Meski kasus terburuknya O(n²), ia sangat gesit (**O(n)**) untuk data yang **hampir terurut**.
- Keduanya bersifat ==Stable Sort== sehingga aman dipakai saat mengurutkan dua kolom (misalnya urut nama lalu nilai).`,
      practical_example: {
        title: 'Membandingkan Langkah Kerja pada [5, 2, 4, 1]',
        scenario: 'Melihat bagaimana Insertion Sort langsung menempatkan elemen di bagian yang sudah rapi.',
        code_or_steps: `Awal: [5 | 2, 4, 1]
Ambil 2 -> geser 5 -> [2, 5 | 4, 1]
Ambil 4 -> geser 5 -> [2, 4, 5 | 1]
Ambil 1 -> geser 5,4,2 -> [1, 2, 4, 5]`,
        takeaway: 'Insertion Sort tetap dipakai di dunia nyata sebagai sub-algoritma untuk potongan data kecil (seperti pada Timsort).',
      },
      quiz: [
        {
          question: 'Algoritma pengurutan mana yang analoginya paling mirip menyusun kartu di tangan?',
          options: ['Bubble Sort', 'Insertion Sort', 'Binary Search', 'Hash Table'],
          correct_index: 1,
          explanation: 'Insertion Sort mengambil satu elemen baru lalu menyisipkannya ke posisi yang tepat di bagian yang sudah urut.',
        },
        {
          question: 'Kapan Insertion Sort bisa mencapai performa mendekati O(n)?',
          options: [
            'Saat data tersusun acak total',
            'Saat data sudah terurut atau hampir terurut',
            'Saat data berisi ribuan nilai yang sama terbalik',
            'Tidak pernah',
          ],
          correct_index: 1,
          explanation: 'Jika elemen baru sudah lebih besar dari elemen sebelumnya, hampir tidak ada pergeseran yang diperlukan.',
        },
        {
          question: 'Apa arti dari Stable Sort?',
          options: [
            'Tidak pernah memakan RAM',
            'Urutan relatif elemen dengan kunci bernilai sama tetap terjaga seperti semula',
            'Selalu berjalan dalam O(1)',
            'Hanya bisa mengurutkan angka positif',
          ],
          correct_index: 1,
          explanation: 'Stabilitas sangat penting ketika melakukan pengurutan bertingkat (misal urut NIM lalu urut nilai).',
        },
      ],
    },
    {
      title: OUTLINE_TITLES[9],
      read_time: '7 menit',
      key_terms: [
        { term: 'Binary Search', definition: 'Pencarian cepat pada data terurut dengan memotong ruang cari menjadi setengah tiap langkah.' },
        { term: 'O(log n)', definition: 'Pertumbuhan logaritmik: data 1 juta cukup dicari dalam sekitar 20 langkah.' },
        { term: 'Prasyarat Terurut', definition: 'Data wajib sudah terurut sebelum Binary Search dapat bekerja dengan benar.' },
      ],
      content_markdown: `### Tebak Angka 1 Sampai 1.000
Bagaimana cara menebak angka rahasia 1–1.000 dalam maksimal 10 tebakan? Selalu tebak tepat di tengah (500), lalu buang separuh yang tidak mungkin! Itulah inti ==Binary Search==.

- **Wajib memenuhi** ==Prasyarat Terurut==: jika data masih acak, membuang separuh bagian justru bisa membuang jawaban yang dicari.
- **Kekuatan** ==O(log n)==: ketika jumlah data membengkak dari 1.000 menjadi 1.000.000, langkah maksimalnya hanya naik dari **10** menjadi **20** tebakan!`,
      practical_example: {
        title: 'Mencari Angka 37 di Daftar Terurut',
        scenario: 'Daftar berisi [10, 15, 22, 30, 37, 45, 58, 63, 72].',
        code_or_steps: `low = 0, high = 8 -> mid = 4 (nilai = 37)
Langsung ketemu di langkah pertama!

// Jika mencari 63:
// mid=4 (37 < 63) -> buang kiri, low=5
// mid=6 (58 < 63) -> buang kiri, low=7
// mid=7 (63 == 63) -> ketemu dalam 3 langkah!`,
        takeaway: 'Melakukan sorting sekali lalu berkali-kali Binary Search jauh lebih hemat dibanding Linear Search berulang.',
      },
      quiz: [
        {
          question: 'Syarat mutlak sebelum menjalankan Binary Search pada sebuah array adalah...',
          options: [
            'Panjang array wajib genap',
            'Data di dalam array harus sudah terurut',
            'Semua elemen harus bertipe string',
            'Array harus diubah menjadi Stack',
          ],
          correct_index: 1,
          explanation: 'Keputusan membuang sisi kiri atau kanan hanya valid jika urutan elemen dapat dipercaya.',
        },
        {
          question: 'Kira-kira berapa langkah maksimum Binary Search pada 1.024 elemen terurut?',
          options: ['10 langkah', '100 langkah', '512 langkah', '1.024 langkah'],
          correct_index: 0,
          explanation: '2¹⁰ = 1.024, sehingga ruang pencarian terbelah habis paling banyak dalam 10–11 pemeriksaan.',
        },
        {
          question: 'Kompleksitas waktu Binary Search pada kasus terburuk adalah...',
          options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
          correct_index: 1,
          explanation: 'Setiap iterasi memangkas setengah jumlah kandidat yang tersisa sehingga tumbuh secara logaritmik.',
        },
      ],
    },
    {
      title: OUTLINE_TITLES[10],
      read_time: '8 menit',
      key_terms: [
        { term: 'Root & Leaf', definition: 'Root adalah simpul paling atas; Leaf adalah simpul paling bawah yang tidak punya anak.' },
        { term: 'Binary Search Tree', definition: 'Pohon biner dengan aturan: anak kiri selalu lebih kecil, anak kanan selalu lebih besar.' },
        { term: 'Traversal', definition: 'Cara mengunjungi seluruh node pohon (Inorder, Preorder, Postorder).' },
      ],
      content_markdown: `### Struktur Data Bercabang Seperti Silsilah
Saat data bersifat hierarkis (seperti struktur organisasi kampus atau indeks buku), list lurus tidak lagi cukup. **Tree** memodelkan hubungan induk dan anak mulai dari ==Root & Leaf==.

- Aturan emas ==Binary Search Tree== **(BST):** untuk setiap node, nilai di sub-pohon **kiri < node < kanan**.
- **Bonus ajaib** ==Traversal== **Inorder:** mengunjungi kiri → root → kanan pada BST akan otomatis menghasilkan seluruh data dalam keadaan **terurut rapi**!`,
      practical_example: {
        title: 'Mencari Nilai 60 pada BST',
        scenario: 'BST berakar di 50, kiri 30, kanan 70 (anak kiri 70 adalah 60).',
        code_or_steps: `Mulai dari Root (50): 60 > 50 -> belok kanan ke 70
Di node (70): 60 < 70 -> belok kiri ke 60
Ketemu dalam 2 langkah perbandingan!`,
        takeaway: 'BST menggabungkan pencarian cepat ala Binary Search dengan kemudahan sisip/hapus dinamis.',
      },
      quiz: [
        {
          question: 'Pada Binary Search Tree (BST), di mana nilai yang lebih kecil dari node induk selalu diletakkan?',
          options: ['Di sub-pohon kiri', 'Di sub-pohon kanan', 'Selalu di root', 'Dihapus otomatis'],
          correct_index: 0,
          explanation: 'Aturan standar BST menempatkan nilai lebih kecil di kiri dan nilai lebih besar di kanan.',
        },
        {
          question: 'Traversal BST mana yang menghasilkan data berurutan dari terkecil ke terbesar?',
          options: ['Preorder', 'Inorder (Kiri -> Root -> Kanan)', 'Postorder', 'Acak'],
          correct_index: 1,
          explanation: 'Karena seluruh subtree kiri lebih kecil dari root dan subtree kanan lebih besar, Inorder membaca data terurut.',
        },
        {
          question: 'Node di dalam Tree yang tidak memiliki anak (child) disebut...',
          options: ['Root', 'Leaf', 'Pointer', 'Stack'],
          correct_index: 1,
          explanation: 'Leaf (daun) berada di ujung cabang tanpa simpul turunan.',
        },
      ],
    },
    {
      title: OUTLINE_TITLES[11],
      read_time: '7 menit',
      key_terms: [
        { term: 'Access Pattern', definition: 'Pola utama bagaimana data dibaca, dicari, ditambah, atau dihapus oleh sistem.' },
        { term: 'Skalabilitas', definition: 'Kemampuan struktur & algoritma tetap cepat saat volume pengguna tumbuh berlipat.' },
        { term: 'Checklist Pemilihan', definition: 'Kerangka keputusan cepat sebelum menulis implementasi kode.' },
      ],
      content_markdown: `### Merangkum Seluruh Peta Belajar Menjadi Intuisi Insinyur
Selamat! Kamu sampai di lesson terakhir dari peta curi start. Kini kamu tidak lagi menghafal definisi terpisah, melainkan memilih struktur berdasarkan ==Access Pattern== dan ==Skalabilitas== nyata.

- **Akses indeks cepat & ukuran stabil?** → **Array**
- **Sering tambah/hapus di ujung akhir (Undo)?** → **Stack**
- **Layanan urutan adil (antrean print/job)?** → **Queue**
- **Cari instan berdasarkan ID unik (NIM/username)?** → **Hash Table**
- **Data bercabang atau butuh rentang terurut dinamis?** → **BST / Tree**

Gunakan ==Checklist Pemilihan== ini setiap kali menghadapi tugas praktikum atau soal UTS!`,
      practical_example: {
        title: 'Studi Kasus Mini: Merancang Sistem Antrean Klinik Kampus',
        scenario: 'Satu sistem harus menyimpan biodata mahasiswa (cari via NIM), antrean pasien reguler, dan riwayat edit rekam medis untuk Undo.',
        code_or_steps: `1. Cari biodata via NIM       -> Hash Table (O(1))
2. Urutan panggil pasien      -> Queue (FIFO adil)
3. Tombol Undo salah ketik    -> Stack (LIFO terbaru)
4. Arsip kategori diagnosa    -> Tree (hierarki)`,
        takeaway: 'Di aplikasi nyata, beberapa struktur data hampir selalu bekerja bersama — bukan satu struktur untuk segalanya.',
      },
      quiz: [
        {
          question: 'Kombinasi struktur data terbaik untuk fitur cari profil via ID unik sekaligus antrean layanan berurutan adalah...',
          options: [
            'Bubble Sort dan Recursion',
            'Hash Table untuk pencarian ID dan Queue untuk antrean layanan',
            'Hanya satu Stack untuk semua tugas',
            'Array acak tanpa indeks',
          ],
          correct_index: 1,
          explanation: 'Hash Table memberikan lookup ID O(1), sementara Queue menjamin antrean FIFO yang adil.',
        },
        {
          question: 'Apa langkah paling bijak saat merancang struktur data untuk proyek kuliah baru?',
          options: [
            'Langsung memilih struktur paling rumit agar terlihat keren',
            'Menganalisis access pattern utama dan skala jumlah data terlebih dahulu',
            'Menyimpan seluruh data di satu string panjang',
            'Menghindari Hash Table sepenuhnya',
          ],
          correct_index: 1,
          explanation: 'Access pattern (baca, tulis, hapus, cari) menentukan apakah trade-off sebuah struktur data cocok untuk sistemmu.',
        },
        {
          question: 'Struktur data mana yang paling efisien bila fitur hanya membutuhkan operasi ambil dari data paling baru dimasukkan?',
          options: ['Queue', 'Stack', 'Bubble Sort', 'Binary Search'],
          correct_index: 1,
          explanation: 'Stack (LIFO) melayani push/pop pada elemen terbaru dalam waktu konstan O(1).',
        },
      ],
    },
  ];

  function createLessonFromTemplate(idx) {
    const tpl = LESSON_BANK[idx];
    return {
      id: `demo_lesson_${idx + 1}`,
      order_index: idx,
      title: tpl.title,
      read_time: tpl.read_time,
      key_terms: tpl.key_terms,
      content_markdown: tpl.content_markdown,
      practical_example: tpl.practical_example,
      quiz: tpl.quiz.map((q, qIdx) => ({
        id: `demo_q_${idx + 1}_${qIdx + 1}`,
        question: q.question,
        options: q.options,
        correct_index: q.correct_index,
        explanation: q.explanation,
      })),
      is_completed: false,
      last_score: null,
      last_answers: null,
      quiz_submitted: false,
    };
  }

  function buildDemoMission(groupId = '') {
    return {
      id: `mission_demo_${Date.now()}`,
      is_demo: true,
      title: 'Pengantar Struktur Data & Algoritma',
      description:
        'Materi curi start Semester 2–3 untuk memahami array, kompleksitas waktu Big-O, linked list, stack, queue, hash table, sorting, hingga tree sebelum masuk praktikum.',
      goals: 'Paham intuisi dasar dan trade-off struktur data sebelum minggu ke-3 perkuliahan.',
      group_id: groupId || '',
      outline_titles: [...OUTLINE_TITLES],
      lessons: [
        createLessonFromTemplate(0),
        createLessonFromTemplate(1),
        createLessonFromTemplate(2),
      ],
      created_at: new Date().toISOString(),
    };
  }

  function getNextDemoLessons(startIndex, count = 2) {
    const result = [];
    for (let i = startIndex; i < Math.min(startIndex + count, LESSON_BANK.length); i++) {
      result.push(createLessonFromTemplate(i));
    }
    return result;
  }

  return {
    OUTLINE_TITLES,
    buildDemoMission,
    getNextDemoLessons,
  };
})();
