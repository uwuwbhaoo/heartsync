// Bank Soal Lengkap HeartSync v2.0: 229 Pertanyaan (9 Babak) + Audit Mental Load + Red Lines + Ranking + Slider 100% + Persepsi Silang
const DECKS_META = [
  {
    "id": 1,
    "title": "Babak 1: Emotional Intelligence, Spill Perasaan & Cara Berantem",
    "subtitle": "Soal 1–25 · Kematangan emosi (EQ), validasi perasaan, dan pola saat konflik",
    "icon": "💬"
  },
  {
    "id": 2,
    "title": "Babak 2: Psikologi Kelekatan (Attachment) & Batas Pertemanan",
    "subtitle": "Soal 26–50 · Overthinking, trauma masa lalu, circle lawan jenis, dan privasi",
    "icon": "🧠"
  },
  {
    "id": 3,
    "title": "Babak 3: Finansial Detail, Cashflow & Sandwich Generation",
    "subtitle": "Soal 51–75 · Rekening gabungan vs pisah, utang/paylater, dan prioritas duit",
    "icon": "💸"
  },
  {
    "id": 4,
    "title": "Babak 4: Before Married, Konsep Lamaran & Konsep Resepsi",
    "subtitle": "Soal 76–100 · Persiapan pranikah, konsep lamaran/seserahan, dan intimate vs resepsi",
    "icon": "💍"
  },
  {
    "id": 5,
    "title": "Babak 5: Plan After Married — Rumah Tangga, Anak & Ibadah",
    "subtitle": "Soal 101–125 · Tinggal misah, pembagian peran, parenting, intimasi, dan spiritual",
    "icon": "🏡"
  },
  {
    "id": 6,
    "title": "Babak 6: Apology Language, Money Scripts & Baterai Sosial",
    "subtitle": "Soal 126–155 · Cara minta maaf yang sah, psikologi risiko uang, dan stamina sosial",
    "icon": "🔋"
  },
  {
    "id": 7,
    "title": "Babak 7: Ketahanan Krisis, Mental Load & Red Lines (Dealbreakers)",
    "subtitle": "Soal 156–188 · Ujian terberat, siapa pegang apa di rumah, dan batas mutlak harga mati",
    "icon": "🚨"
  },
  {
    "id": 8,
    "title": "Babak 8: Dilema Nyata, Ranking Love Language & Simulasi Slider 100%",
    "subtitle": "Soal 189–204 · 12 dilema A vs B, ranking 5 bahasa cinta, ranking pilar hidup & slider gaji/weekend",
    "icon": "🎛️"
  },
  {
    "id": 9,
    "title": "Babak 9: Masa Lalu dalam Hubungan, Mantan & Luka Lama",
    "subtitle": "Soal 205–229 · Keterbukaan riwayat lama, batas interaksi mantan, retroactive jealousy & red lines",
    "icon": "🕰️"
  },
  
    {
    "id": 10,
    "title": "Babak 10: Dinamika Serumah, Keintiman & Proteksi Aset",
    "subtitle": "Soal 230–254 · Keintiman fisik, resolusi deadlock, hukum aset, batas mertua, sleep hygiene & privasi digital",
    "icon": "🏠"
  },
  {
    "id": 0,
    "title": "Mode Marathon: Full 254 Pertanyaan + Tes Persepsi Silang",
    "subtitle": "Soal 1–254 · Paket komplet seluruh 10 dimensi + tes tebak jawaban pasangan",
    "icon": "❤️"
  }
];

const QUESTIONS_DB = [
  {
    "id": 1,
    "deck": 1,
    "category": "Emotional Intelligence & Komunikasi",
    "type": "alignment",
    "question": "Aku cukup sadar sama trigger emosiku sendiri (self-awareness) sebelum perasaan kesal itu meledak ke pasangan."
  },
  {
    "id": 2,
    "deck": 1,
    "category": "Emotional Intelligence & Komunikasi",
    "type": "alignment",
    "question": "Pas pasangan lagi curhat masalah, aku lebih fokus dengerin dan validasi perasaannya dulu daripada buru-buru nyeramahin atau ngasih solusi."
  },
  {
    "id": 3,
    "deck": 1,
    "category": "Emotional Intelligence & Komunikasi",
    "type": "alignment",
    "question": "Kalau lagi ada yang ngeganjel di hati, aku lebih milih langsung ngomong baik-baik saat itu juga daripada dipendem sampai numpuk."
  },
  {
    "id": 4,
    "deck": 1,
    "category": "Emotional Intelligence & Komunikasi",
    "type": "alignment",
    "question": "Aku ngerasa aman buat nunjukin sisi rapuh (vulnerable) atau ketakutan terbesarku di depan pasangan tanpa takut di-judge."
  },
  {
    "id": 5,
    "deck": 1,
    "category": "Emotional Intelligence & Komunikasi",
    "type": "alignment",
    "question": "Pas dapet masukan atau kritik dari pasangan soal sikapku yang kurang pas, aku bisa nerima dengan kepala dingin tanpa langsung defensif."
  },
  {
    "id": 6,
    "deck": 1,
    "category": "Emotional Intelligence & Komunikasi",
    "type": "alignment",
    "question": "Menurutku, pasangan yang peka harusnya bisa nangkep kode atau perubahan mood tanpa harus selalu dijelasin secara verbal."
  },
  {
    "id": 7,
    "deck": 1,
    "category": "Emotional Intelligence & Komunikasi",
    "type": "alignment",
    "question": "Deep talk soal perasaan, kondisi mental, dan arah hidup tuh kebutuhan rutin buatku, bukan cuma pas hubungan lagi ada masalah doang."
  },
  {
    "id": 8,
    "deck": 1,
    "category": "Emotional Intelligence & Komunikasi",
    "type": "alignment",
    "question": "Kalau baterai sosial dan mentalku lagi lowbat banget, aku bisa ngomong terus terang butuh waktu recharge daripada tiba-tiba ngilang atau jutek."
  },
  {
    "id": 9,
    "deck": 1,
    "category": "Emotional Intelligence & Komunikasi",
    "type": "alignment",
    "question": "Aku bisa bedain mana fakta masalah yang sebenernya terjadi dan mana asumsi atau skenario overthinking di kepalaku sendiri."
  },
  {
    "id": 10,
    "deck": 1,
    "category": "Emotional Intelligence & Komunikasi",
    "type": "alignment",
    "question": "Pas lagi stres berat sama kerjaan atau masalah luar, aku bisa ngontrol emosi biar pasangan nggak kena imbas jutekku."
  },
  {
    "id": 11,
    "deck": 1,
    "category": "Emotional Intelligence & Komunikasi",
    "type": "alignment",
    "question": "Aku gampang buat ngomongin kebutuhan dan ekspektasiku secara spesifik ke pasangan tanpa muter-muter."
  },
  {
    "id": 12,
    "deck": 1,
    "category": "Emotional Intelligence & Komunikasi",
    "type": "alignment",
    "question": "Buatku, nada bicara dan ekspresi wajah pas ngobrol sama pentingnya kayak isi kalimat yang diucapin."
  },
  {
    "id": 13,
    "deck": 1,
    "category": "Emotional Intelligence & Komunikasi",
    "type": "alignment",
    "question": "Aku terbiasa ngasih apresiasi dan pujian atas hal-hal kecil yang udah pasangan usahain sehari-hari."
  },
  {
    "id": 14,
    "deck": 1,
    "category": "Manajemen Konflik & Pemulihan Emosi",
    "type": "alignment",
    "question": "Pas berantem udah mulai panas dan emosi, aku lebih milih jeda bentar (cooling down) dulu sebelum lanjut bahas lagi."
  },
  {
    "id": 15,
    "deck": 1,
    "category": "Manajemen Konflik & Pemulihan Emosi",
    "type": "alignment",
    "question": "Aku pegang prinsip kalau masalah hari ini sebisa mungkin kelar sebelum tidur biar nggak kebawa overthinking semalaman."
  },
  {
    "id": 16,
    "deck": 1,
    "category": "Manajemen Konflik & Pemulihan Emosi",
    "type": "trait",
    "traitLabel": "Kecenderungan Silent Treatment pas Konflik",
    "question": "Pas lagi berantem, aku cenderung milih diem seribu bahasa (silent treatment) karena bingung harus bereaksi gimana."
  },
  {
    "id": 17,
    "deck": 1,
    "category": "Manajemen Konflik & Pemulihan Emosi",
    "type": "trait",
    "traitLabel": "Nada Tinggi / Ketus pas Lagi Emosi",
    "question": "Aku cenderung kelepasan ninggiin suara atau ngomong ketus pas lagi ngerasa tertekan banget waktu adu argumen."
  },
  {
    "id": 18,
    "deck": 1,
    "category": "Manajemen Konflik & Pemulihan Emosi",
    "type": "alignment",
    "question": "Nggak gengsi minta maaf duluan dan ngakuin salah (accountability) adalah hal wajar buatku demi ketenangan hubungan."
  },
  {
    "id": 19,
    "deck": 1,
    "category": "Manajemen Konflik & Pemulihan Emosi",
    "type": "alignment",
    "question": "Pas lagi debat, aku bisa tetep fokus ke masalah yang sekarang tanpa ungkit-ungkit kesalahan lama yang udah lewat."
  },
  {
    "id": 20,
    "deck": 1,
    "category": "Manajemen Konflik & Pemulihan Emosi",
    "type": "alignment",
    "question": "Walaupun lagi marah besar, aku tetep bisa jaga batasan buat nggak ngeluarin kata-kata kasar atau merendahkan pasangan."
  },
  {
    "id": 21,
    "deck": 1,
    "category": "Manajemen Konflik & Pemulihan Emosi",
    "type": "alignment",
    "question": "Abis baikan dari berantem, aku butuh pelukan, pegangan tangan, atau gestur hangat biar ngerasa hubungan udah beneran aman lagi."
  },
  {
    "id": 22,
    "deck": 1,
    "category": "Manajemen Konflik & Pemulihan Emosi",
    "type": "alignment",
    "question": "Aku susah fokus kerja atau ngapa-ngapain kalau lagi ada masalah yang belum beres sama pasangan."
  },
  {
    "id": 23,
    "deck": 1,
    "category": "Manajemen Konflik & Pemulihan Emosi",
    "type": "alignment",
    "question": "Buatku, nggak semua beda pendapat harus dibikin sama; beberapa hal cukup diterima aja sebagai beda karakter."
  },
  {
    "id": 24,
    "deck": 1,
    "category": "Manajemen Konflik & Pemulihan Emosi",
    "type": "alignment",
    "question": "Aku butuh waktu lumayan lama buat balikin mood dan rasa percaya diri abis ngalamin berantem yang gede."
  },
  {
    "id": 25,
    "deck": 1,
    "category": "Manajemen Konflik & Pemulihan Emosi",
    "type": "alignment",
    "question": "Setelah konflik reda, aku suka ngajak evaluasi santai biar kita tahu cara ngadepin situasi serupa ke depannya."
  },
  {
    "id": 26,
    "deck": 2,
    "category": "Psikologi Kelekatan (Attachment) & Inner Healing",
    "type": "trait",
    "traitLabel": "Anxious Trigger: Overthinking pas Slowresp",
    "question": "Pas pasangan lama bales chat tanpa kabar, otakku langsung otomatis bikin skenario macem-macem dan overthinking."
  },
  {
    "id": 27,
    "deck": 2,
    "category": "Psikologi Kelekatan (Attachment) & Inner Healing",
    "type": "trait",
    "traitLabel": "Butuh Reassurance / Kepastian Verbal Tinggi",
    "question": "Aku sering butuh diyakinin lewat kata-kata (reassurance) kalau pasangan masih beneran sayang dan milih aku."
  },
  {
    "id": 28,
    "deck": 2,
    "category": "Psikologi Kelekatan (Attachment) & Inner Healing",
    "type": "trait",
    "traitLabel": "Avoidant Trigger: Butuh Jarak pas Terlalu Intens",
    "question": "Kalau hubungan lagi kerasa intens banget secara emosional, kadang aku butuh mundur bentar buat narik napas."
  },
  {
    "id": 29,
    "deck": 2,
    "category": "Psikologi Kelekatan (Attachment) & Inner Healing",
    "type": "trait",
    "traitLabel": "Gampang Nyalahin Diri Sendiri (Self-Blame)",
    "question": "Aku gampang mikir 'jangan-jangan aku salah ya?' tiap kali mood pasangan kelihatan lagi jelek atau bete."
  },
  {
    "id": 30,
    "deck": 2,
    "category": "Psikologi Kelekatan (Attachment) & Inner Healing",
    "type": "trait",
    "traitLabel": "Sensitif sama Trauma / Luka Masa Lalu",
    "question": "Trauma atau luka dari hubungan masa lalu masih sesekali kebawa dan ngaruh ke caraku bereaksi di hubungan sekarang."
  },
  {
    "id": 31,
    "deck": 2,
    "category": "Psikologi Kelekatan (Attachment) & Inner Healing",
    "type": "trait",
    "traitLabel": "Hyper-Independence (Susah Minta Tolong)",
    "question": "Aku susah banget minta tolong orang lain karena udah terbiasa nanggung dan nyelesain beban pikiran sendirian."
  },
  {
    "id": 32,
    "deck": 2,
    "category": "Psikologi Kelekatan (Attachment) & Inner Healing",
    "type": "trait",
    "traitLabel": "Takut Ditinggal / Nahan Perasaan",
    "question": "Rasa takut ditinggalin atau dikecewain kadang bikin aku nahan diri buat nggak jatuh cinta seutuhnya."
  },
  {
    "id": 33,
    "deck": 2,
    "category": "Psikologi Kelekatan (Attachment) & Inner Healing",
    "type": "alignment",
    "question": "Kalau lagi ngerasa insecure, aku lebih milih ngomong jujur apa adanya daripada ngetes kesetiaan pasangan diam-diam."
  },
  {
    "id": 34,
    "deck": 2,
    "category": "Psikologi Kelekatan (Attachment) & Inner Healing",
    "type": "alignment",
    "question": "Bahagia dan tenangnya aku tetep bertumpu pada diriku sendiri, nggak 100% digantungin ke perlakuan pasangan."
  },
  {
    "id": 35,
    "deck": 2,
    "category": "Psikologi Kelekatan (Attachment) & Inner Healing",
    "type": "alignment",
    "question": "Aku sadar kalau pasangan adalah partner bertumbuh bareng, bukan 'terapis' yang wajib nyembuhin semua lukaku sendirian."
  },
  {
    "id": 36,
    "deck": 2,
    "category": "Psikologi Kelekatan (Attachment) & Inner Healing",
    "type": "alignment",
    "question": "Aku ngerasa paling disayang pas pasangan ngeluangin quality time penuh tanpa sibuk main HP atau ngurusin kerjaan."
  },
  {
    "id": 37,
    "deck": 2,
    "category": "Psikologi Kelekatan (Attachment) & Inner Healing",
    "type": "alignment",
    "question": "Aku peka sama love language pasangan dan berusaha nunjukin sayang pake cara yang dia suka, bukan cuma versiku."
  },
  {
    "id": 38,
    "deck": 2,
    "category": "Batas Pertemanan (Boundaries) & Privasi",
    "type": "alignment",
    "question": "Aku santai aja kalau pasangan punya circle temen deket lawan jenis selama batasannya jelas, terbuka, dan nggak ada rahasia."
  },
  {
    "id": 39,
    "deck": 2,
    "category": "Batas Pertemanan (Boundaries) & Privasi",
    "type": "alignment",
    "question": "Menurutku, pergi berduaan aja (one-on-one hangout) sama teman lawan jenis tanpa alasan mendesak sebaiknya dihindari kalau udah punya pasangan."
  },
  {
    "id": 40,
    "deck": 2,
    "category": "Batas Pertemanan (Boundaries) & Privasi",
    "type": "alignment",
    "question": "Masalah pribadi atau pertengkaran di hubungan haram banget di-spill ke bestie atau circle pertemanan tanpa izin pasangan."
  },
  {
    "id": 41,
    "deck": 2,
    "category": "Batas Pertemanan (Boundaries) & Privasi",
    "type": "alignment",
    "question": "Curhat soal masalah hubungan ke teman lawan jenis adalah celah micro-cheating yang menurutku nggak bisa ditolerir."
  },
  {
    "id": 42,
    "deck": 2,
    "category": "Batas Pertemanan (Boundaries) & Privasi",
    "type": "alignment",
    "question": "Masih kontakan atau nyimpen barang kenangan dari mantan adalah red flag dan batasan keras buatku."
  },
  {
    "id": 43,
    "deck": 2,
    "category": "Batas Pertemanan (Boundaries) & Privasi",
    "type": "alignment",
    "question": "Pas pasangan lagi nongkrong sama circle-nya, aku nggak nuntut dia lapor chat tiap menit asal tetap ngabarin pas berangkat dan pulang."
  },
  {
    "id": 44,
    "deck": 2,
    "category": "Batas Pertemanan (Boundaries) & Privasi",
    "type": "alignment",
    "question": "Meskipun udah berpasangan, aku tetep butuh me-time rutin dan ruang hangout sehat bareng circle-ku sendiri."
  },
  {
    "id": 45,
    "deck": 2,
    "category": "Batas Pertemanan (Boundaries) & Privasi",
    "type": "alignment",
    "question": "Aku siap ngenalin pasangan ke circle pertemanan terdekatku dan sebaliknya, biar sama-sama kenal lingkungan pergaulan masing-masing."
  },
  {
    "id": 46,
    "deck": 2,
    "category": "Batas Pertemanan (Boundaries) & Privasi",
    "type": "alignment",
    "question": "Kalau ada teman yang komentar negatif atau nyoba ngatur-ngatur hubunganku, aku berani pasang batas tegas buat lindungin pasangan."
  },
  {
    "id": 47,
    "deck": 2,
    "category": "Batas Pertemanan (Boundaries) & Privasi",
    "type": "alignment",
    "question": "Menurutku, saling tukeran password HP atau sosmed bukanlah bukti kepercayaan yang wajib ada selama sikap sehari-hari transparan."
  },
  {
    "id": 48,
    "deck": 2,
    "category": "Batas Pertemanan (Boundaries) & Privasi",
    "type": "alignment",
    "question": "Share live location lewat aplikasi tuh hal wajar demi rasa aman saat perjalanan, bukan bentuk posesif berlebihan."
  },
  {
    "id": 49,
    "deck": 2,
    "category": "Batas Pertemanan (Boundaries) & Privasi",
    "type": "alignment",
    "question": "Interaksi pasangan di sosmed (like/komen postingan orang lain atau bales DM) harus tetep jaga etika dan perasaan pasangan."
  },
  {
    "id": 50,
    "deck": 2,
    "category": "Batas Pertemanan (Boundaries) & Privasi",
    "type": "alignment",
    "question": "Nge-post momen bareng di sosmed penting buatku sebagai bentuk pengakuan yang jelas soal status hubungan kita."
  },
  {
    "id": 51,
    "deck": 3,
    "category": "Finansial Detail & Manajemen Cashflow",
    "type": "alignment",
    "question": "Sebelum nikah, kita wajib 100% jujur soal jumlah gaji, tabungan, investasi, sampai rincian utang dan cicilan/paylater masing-masing."
  },
  {
    "id": 52,
    "deck": 3,
    "category": "Finansial Detail & Manajemen Cashflow",
    "type": "alignment",
    "question": "Setelah nikah, aku lebih sreg pakai sistem 3 rekening (rekening bersama untuk kebutuhan rumah tangga + rekening pribadi masing-masing) daripada gabung total."
  },
  {
    "id": 53,
    "deck": 3,
    "category": "Finansial Detail & Manajemen Cashflow",
    "type": "alignment",
    "question": "Buat jajan atau self-reward pribadi dalam batas nominal yang disepakati, masing-masing tetep bebas beli tanpa harus izin dulu."
  },
  {
    "id": 54,
    "deck": 3,
    "category": "Finansial Detail & Manajemen Cashflow",
    "type": "alignment",
    "question": "Aku anti banget ngambil utang, cicilan, atau paylater cuma demi barang gaya hidup atau liburan yang sebenernya di luar kemampuan."
  },
  {
    "id": 55,
    "deck": 3,
    "category": "Finansial Detail & Manajemen Cashflow",
    "type": "alignment",
    "question": "Punya dana darurat minimal 6–12 kali pengeluaran bulanan (terpisah dari tabungan nikah/rumah) adalah syarat wajib sebelum nikah."
  },
  {
    "id": 56,
    "deck": 3,
    "category": "Finansial Detail & Manajemen Cashflow",
    "type": "alignment",
    "question": "Kita perlu duduk bareng tiap awal bulan buat bikin budgeting, ngecek cashflow, dan evaluasi target tabungan."
  },
  {
    "id": 57,
    "deck": 3,
    "category": "Finansial Detail & Manajemen Cashflow",
    "type": "alignment",
    "question": "Membantu keuangan orang tua atau adik (sandwich generation) tetep jadi prioritasku, tapi porsinya harus jelas dan disepakati bareng pasangan."
  },
  {
    "id": 58,
    "deck": 3,
    "category": "Finansial Detail & Manajemen Cashflow",
    "type": "alignment",
    "question": "Pas pacaran sekarang, urusan bayar nge-date atau jalan bareng enaknya proporsional sesuai pemasukan atau gantian (nggak dibebanin ke satu orang)."
  },
  {
    "id": 59,
    "deck": 3,
    "category": "Finansial Detail & Manajemen Cashflow",
    "type": "alignment",
    "question": "Setelah nikah nanti, pembagian tanggungan biaya bulanan lebih adil dihitung proporsional sesuai besar gaji masing-masing daripada dipaksa 50:50."
  },
  {
    "id": 60,
    "deck": 3,
    "category": "Finansial Detail & Manajemen Cashflow",
    "type": "alignment",
    "question": "Aku lebih mentingin nabung dan bangun aset (emas, reksa dana, properti) daripada ninggiin lifestyle pas gaji naik (anti lifestyle inflation)."
  },
  {
    "id": 61,
    "deck": 3,
    "category": "Finansial Detail & Manajemen Cashflow",
    "type": "alignment",
    "question": "Beda standar kenyamanan sehari-hari (kayak pilihan tempat makan, hotel, atau kendaraan) gampang bikin aku ngerasa nggak sreg kalau nggak dikompromiin."
  },
  {
    "id": 62,
    "deck": 3,
    "category": "Finansial Detail & Manajemen Cashflow",
    "type": "alignment",
    "question": "Kalau ada teman atau keluarga besar mau pinjam uang dalam jumlah lumayan, keputusan itu wajib dapet persetujuan pasangan dulu."
  },
  {
    "id": 63,
    "deck": 3,
    "category": "Finansial Detail & Manajemen Cashflow",
    "type": "alignment",
    "question": "Pengeluaran buat hobi pribadi (kayak otomotif, fotografi, gaming, skincare, atau koleksi) perlu dikasih batas budget bulanan yang jelas."
  },
  {
    "id": 64,
    "deck": 3,
    "category": "Finansial Detail & Manajemen Cashflow",
    "type": "alignment",
    "question": "Asuransi kesehatan swasta dan proteksi jiwa (terutama buat pencari nafkah utama) adalah pos keuangan penting yang harus disiapin."
  },
  {
    "id": 65,
    "deck": 3,
    "category": "Finansial Detail & Manajemen Cashflow",
    "type": "alignment",
    "question": "Buatku, keberkahan dan kehalalan sumber rezeki jauh lebih utama daripada dapet duit gede tapi dari cara yang abu-abu."
  },
  {
    "id": 66,
    "deck": 3,
    "category": "Finansial Detail & Manajemen Cashflow",
    "type": "alignment",
    "question": "Kewajiban zakat, sedekah, atau bantuan sosial rutin harus langsung dipotong di awal bulan saat gajian."
  },
  {
    "id": 67,
    "deck": 3,
    "category": "Finansial Detail & Manajemen Cashflow",
    "type": "alignment",
    "question": "Keputusan ngambil cicilan aset jangka panjang (kayak KPR rumah atau kredit kendaraan) harus diambil berdasarkan hitungan rasio aman berdua."
  },
  {
    "id": 68,
    "deck": 3,
    "category": "Finansial Detail & Manajemen Cashflow",
    "type": "alignment",
    "question": "Aku lebih milih hidup simpel dan tenang secara finansial daripada maksain gaya hidup mewah tapi kerja sampai burnout."
  },
  {
    "id": 69,
    "deck": 3,
    "category": "Finansial Detail & Manajemen Cashflow",
    "type": "alignment",
    "question": "Kalau salah satu memilih fokus ngurus rumah tangga penuh, penghasilan pasangan yang bekerja adalah uang bersama, bukan 'uangku dan uangmu'."
  },
  {
    "id": 70,
    "deck": 3,
    "category": "Finansial Detail & Manajemen Cashflow",
    "type": "alignment",
    "question": "Kita perlu nyiapin pos tabungan khusus sejak awal nikah untuk biaya lahiran dan dana pendidikan anak di masa depan."
  },
  {
    "id": 71,
    "deck": 3,
    "category": "Finansial Detail & Manajemen Cashflow",
    "type": "alignment",
    "question": "Aku terbiasa nyatet atau nge-track pengeluaran harian/bulanan biar nggak kebobolan di akhir bulan."
  },
  {
    "id": 72,
    "deck": 3,
    "category": "Finansial Detail & Manajemen Cashflow",
    "type": "alignment",
    "question": "Diskusi soal duit sama pasangan bisa aku lakuin dengan santai dan objektif tanpa gampang baper atau ngerasa dihakimi."
  },
  {
    "id": 73,
    "deck": 3,
    "category": "Finansial Detail & Manajemen Cashflow",
    "type": "alignment",
    "question": "Menyiapkan dana pensiun jangka panjang sejak muda sama pentingnya kayak nyiapin kebutuhan jangka pendek."
  },
  {
    "id": 74,
    "deck": 3,
    "category": "Finansial Detail & Manajemen Cashflow",
    "type": "alignment",
    "question": "Jika salah satu punya utang bawaan sebelum nikah, idealnya dilunasi dulu dari penghasilan pribadi sebelum masuk ke komitmen pernikahan."
  },
  {
    "id": 75,
    "deck": 3,
    "category": "Finansial Detail & Manajemen Cashflow",
    "type": "alignment",
    "question": "Punya pos khusus 'dana senang-senang/healing' tiap bulan penting biar kita nggak stres terus-terusan mikirin nabung."
  },
  {
    "id": 76,
    "deck": 4,
    "category": "Persiapan Sebelum Nikah (Before Married)",
    "type": "alignment",
    "question": "Aku udah punya timeline atau rentang waktu yang jelas soal kapan aku siap naik ke jenjang pernikahan."
  },
  {
    "id": 77,
    "deck": 4,
    "category": "Persiapan Sebelum Nikah (Before Married)",
    "type": "alignment",
    "question": "Buatku, kesiapan mental dan kestabilan finansial jauh lebih penting daripada ngejar target umur nikah cuma gara-gara tekanan sekitar."
  },
  {
    "id": 78,
    "deck": 4,
    "category": "Persiapan Sebelum Nikah (Before Married)",
    "type": "alignment",
    "question": "Sebelum hari H, aku setuju kita ikut bimbingan pranikah atau sesi konseling pasangan biar makin matang secara psikologis."
  },
  {
    "id": 79,
    "deck": 4,
    "category": "Persiapan Sebelum Nikah (Before Married)",
    "type": "alignment",
    "question": "Aku siap ikut pre-marital medical checkup (cek darah, kesuburan, penyakit menular/genetik) sebelum nikah demi kebaikan bareng."
  },
  {
    "id": 80,
    "deck": 4,
    "category": "Persiapan Sebelum Nikah (Before Married)",
    "type": "alignment",
    "question": "Sebelum lamaran, kita perlu bahas dan sepakatin visi misi rumah tangga secara detail biar nggak cuma modal cinta doang."
  },
  {
    "id": 81,
    "deck": 4,
    "category": "Persiapan Sebelum Nikah (Before Married)",
    "type": "alignment",
    "question": "Mengenal lebih dekat karakter keluarga inti masing-masing sebelum menikah adalah hal wajib biar tahu dinamika yang akan dihadapi."
  },
  {
    "id": 82,
    "deck": 4,
    "category": "Persiapan Sebelum Nikah (Before Married)",
    "type": "alignment",
    "question": "Aku siap jujur soal riwayat kesehatan fisik maupun kondisi kesehatan mentalku sebelum berkomitmen menikah."
  },
  {
    "id": 83,
    "deck": 4,
    "category": "Persiapan Sebelum Nikah (Before Married)",
    "type": "alignment",
    "question": "Pas lagi ribet nyiapin nikah nanti, aku berkomitmen buat tetep satu tim dan nggak melampiaskan stres persiapan ke pasangan."
  },
  {
    "id": 84,
    "deck": 4,
    "category": "Persiapan Sebelum Nikah (Before Married)",
    "type": "alignment",
    "question": "Menurutku, diskusi soal ekspektasi kehidupan setelah nikah (dari urusan ranjang sampai urusan dapur) wajib kelar sebelum akad."
  },
  {
    "id": 85,
    "deck": 4,
    "category": "Persiapan Sebelum Nikah (Before Married)",
    "type": "alignment",
    "question": "Menyelesaikan tanggungan atau janji pribadi masing-masing sebelum nikah bikin aku ngerasa lebih tenang memulai lembaran baru."
  },
  {
    "id": 86,
    "deck": 4,
    "category": "Konsep Lamaran (Engagement)",
    "type": "alignment",
    "question": "Untuk acara lamaran, aku lebih milih konsep yang intimate dan hangat di rumah/restoran dengan keluarga inti aja daripada acara besar."
  },
  {
    "id": 87,
    "deck": 4,
    "category": "Konsep Lamaran (Engagement)",
    "type": "alignment",
    "question": "Budget cincin tunangan, dekorasi lamaran, dan hantaran harus disesuaikan realistis sama tabungan tanpa perlu ngutang demi gengsi."
  },
  {
    "id": 88,
    "deck": 4,
    "category": "Konsep Lamaran (Engagement)",
    "type": "alignment",
    "question": "Soal isi seserahan, aku lebih milih barang-barang yang fungsional dan beneran kepakai sehari-hari daripada sekadar formalitas adat."
  },
  {
    "id": 89,
    "deck": 4,
    "category": "Konsep Lamaran (Engagement)",
    "type": "alignment",
    "question": "Besaran dan bentuk mahar sebaiknya dibicarakan terbuka berdua sejak awal agar bermakna dan sesuai kemampuan finansial."
  },
  {
    "id": 90,
    "deck": 4,
    "category": "Konsep Lamaran (Engagement)",
    "type": "alignment",
    "question": "Biaya acara lamaran dan seserahan enak dibicarakan dan dibagi porsinya secara terbuka biar nggak memberatkan satu pihak aja."
  },
  {
    "id": 91,
    "deck": 4,
    "category": "Konsep Lamaran (Engagement)",
    "type": "alignment",
    "question": "Jarak waktu dari lamaran ke hari pernikahan idealnya nggak terlalu lama (sekitar 3–8 bulan) biar fokus persiapan tetap terjaga."
  },
  {
    "id": 92,
    "deck": 4,
    "category": "Konsep Lamaran (Engagement)",
    "type": "alignment",
    "question": "Saat pertemuan lamaran dua keluarga, aku dan pasangan harus jadi jembatan komunikasi yang baik biar orang tua kedua belah pihak nyaman."
  },
  {
    "id": 93,
    "deck": 4,
    "category": "Konsep Resepsi Pernikahan",
    "type": "alignment",
    "question": "Aku lebih tertarik konsep intimate wedding (50–150 tamu terdekat) daripada resepsi besar-besaran yang ngundang ratusan orang."
  },
  {
    "id": 94,
    "deck": 4,
    "category": "Konsep Resepsi Pernikahan",
    "type": "alignment",
    "question": "Aku lebih milih acara nikah yang hemat biaya agar sisa tabungannya bisa langsung dialokasiin buat DP rumah atau aset setelah nikah."
  },
  {
    "id": 95,
    "deck": 4,
    "category": "Konsep Resepsi Pernikahan",
    "type": "alignment",
    "question": "Biaya pernikahan idealnya ditanggung mandiri dari tabungan berdua biar kita punya kontrol penuh atas konsep acara tanpa banyak intervensi."
  },
  {
    "id": 96,
    "deck": 4,
    "category": "Konsep Resepsi Pernikahan",
    "type": "alignment",
    "question": "Aku fleksibel memadukan tradisi/adat permintaan keluarga dengan konsep pernikahan modern yang lebih simpel dan praktis."
  },
  {
    "id": 97,
    "deck": 4,
    "category": "Konsep Resepsi Pernikahan",
    "type": "alignment",
    "question": "Pembagian kuota tamu undangan antara keluarga orang tua dan teman-teman kita berdua harus disepakati adil dari awal."
  },
  {
    "id": 98,
    "deck": 4,
    "category": "Konsep Resepsi Pernikahan",
    "type": "alignment",
    "question": "Dalam milih vendor nikah (gedung, katering, dokumentasi, MUA), aku lebih mentingin kualitas dan kecocokan budget daripada merek mahal."
  },
  {
    "id": 99,
    "deck": 4,
    "category": "Konsep Resepsi Pernikahan",
    "type": "alignment",
    "question": "Aku pengen hari pernikahan jadi momen yang beneran bisa kita nikmati bareng tanpa kelelahan ngurusin teknis lapangan sendiri."
  },
  {
    "id": 100,
    "deck": 4,
    "category": "Konsep Resepsi Pernikahan",
    "type": "alignment",
    "question": "Kalau keluarga besar punya keinginan tambahan soal resepsi yang di luar budget kita, kita sepakat untuk komunikasikan batasannya bareng-bareng."
  },
  {
    "id": 101,
    "deck": 5,
    "category": "Plan After Married: Rumah Tangga & Anak",
    "type": "alignment",
    "question": "Abis nikah, aku pengen langsung tinggal misah dari orang tua maupun mertua (walau mulai dari ngontrak/kos) demi kemandirian rumah tangga."
  },
  {
    "id": 102,
    "deck": 5,
    "category": "Plan After Married: Rumah Tangga & Anak",
    "type": "alignment",
    "question": "Dalam rumah tangga, kerjaan domestik (masak, beberes, cuci, belanja) harus dibagi adil tanpa terpaku peran gender kaku."
  },
  {
    "id": 103,
    "deck": 5,
    "category": "Plan After Married: Rumah Tangga & Anak",
    "type": "alignment",
    "question": "Selain kerjaan fisik, pembagian mental load (ngatur tagihan, stok bulanan, jadwal harian) juga harus dipikul bareng biar nggak ada yang burnout."
  },
  {
    "id": 104,
    "deck": 5,
    "category": "Plan After Married: Rumah Tangga & Anak",
    "type": "alignment",
    "question": "Setelah menikah nanti, aku berharap kita berdua tetap sama-sama bekerja dan berkarier (dual-income) selama belum ada kesepakatan lain."
  },
  {
    "id": 105,
    "deck": 5,
    "category": "Plan After Married: Rumah Tangga & Anak",
    "type": "alignment",
    "question": "Di tahun pertama pernikahan, aku pengen nunda momongan dulu (sekitar 1–2 tahun) biar kita bisa puas adaptasi dan quality time berdua."
  },
  {
    "id": 106,
    "deck": 5,
    "category": "Plan After Married: Rumah Tangga & Anak",
    "type": "alignment",
    "question": "Memiliki anak adalah bagian penting dari visi keluarga yang pengen aku bangun di masa depan."
  },
  {
    "id": 107,
    "deck": 5,
    "category": "Plan After Married: Rumah Tangga & Anak",
    "type": "alignment",
    "question": "Aku dan pasangan perlu menyepakati jumlah anak ideal serta jarak usia antar anak sebelum memasuki pernikahan."
  },
  {
    "id": 108,
    "deck": 5,
    "category": "Plan After Married: Rumah Tangga & Anak",
    "type": "alignment",
    "question": "Pas ngedidik anak nanti, aku lebih milih gaya gentle parenting (diskusi & empati) daripada aturan keras yang otoriter."
  },
  {
    "id": 109,
    "deck": 5,
    "category": "Plan After Married: Rumah Tangga & Anak",
    "type": "alignment",
    "question": "Urusan pola asuh dan keputusan utama soal anak harus dipegang penuh oleh kita sebagai orang tua inti tanpa dicampuri keluarga besar."
  },
  {
    "id": 110,
    "deck": 5,
    "category": "Plan After Married: Rumah Tangga & Anak",
    "type": "alignment",
    "question": "Pembagian jadwal lebaran, hari raya, atau mudik ke rumah orang tua kedua belah pihak harus adil dan digilir secara seimbang."
  },
  {
    "id": 111,
    "deck": 5,
    "category": "Plan After Married: Rumah Tangga & Anak",
    "type": "alignment",
    "question": "Meskipun udah nikah dan sibuk, kita wajib tetap punya jadwal date night rutin berdua biar koneksi romantis nggak luntur."
  },
  {
    "id": 112,
    "deck": 5,
    "category": "Plan After Married: Rumah Tangga & Anak",
    "type": "alignment",
    "question": "Aku nggak keberatan kalau di masa depan orang tua salah satu dari kita harus tinggal serumah karena faktor usia lanjut atau kesehatan."
  },
  {
    "id": 113,
    "deck": 5,
    "category": "Plan After Married: Rumah Tangga & Anak",
    "type": "alignment",
    "question": "Upgrade skill, hobi pribadi, dan lingkaran sosial yang sehat tetap harus didukung setelah menikah."
  },
  {
    "id": 114,
    "deck": 5,
    "category": "Plan After Married: Rumah Tangga & Anak",
    "type": "alignment",
    "question": "Komunikasi terbuka soal keintiman fisik, kontrasepsi, dan kesehatan reproduksi adalah kunci keharmonisan setelah menikah."
  },
  {
    "id": 115,
    "deck": 5,
    "category": "Plan After Married: Rumah Tangga & Anak",
    "type": "alignment",
    "question": "Kalau suatu saat menghadapi kendala kesuburan atau perubahan gairah karena stres/pasca-melahirkan, aku siap hadapi bareng tanpa saling menyalahkan."
  },
  {
    "id": 116,
    "deck": 5,
    "category": "Spiritualitas, Ibadah & Ruang Digital",
    "type": "alignment",
    "question": "Kesamaan level ketaatan dalam ngejalanin ibadah sehari-hari adalah kriteria fundamental buatku dalam pernikahan."
  },
  {
    "id": 117,
    "deck": 5,
    "category": "Spiritualitas, Ibadah & Ruang Digital",
    "type": "alignment",
    "question": "Aku berharap kita bisa saling ngingetin soal ibadah dengan cara yang lembut dan adem, bukan terkesan menggurui."
  },
  {
    "id": 118,
    "deck": 5,
    "category": "Spiritualitas, Ibadah & Ruang Digital",
    "type": "alignment",
    "question": "Ngeluangin waktu buat berdoa atau ibadah bareng adalah rutinitas yang pengen aku bangun di rumah tangga nanti."
  },
  {
    "id": 119,
    "deck": 5,
    "category": "Spiritualitas, Ibadah & Ruang Digital",
    "type": "alignment",
    "question": "Kita perlu sepakat dari awal soal metode dan lingkungan pendidikan agama yang akan dikenalkan ke anak-anak nanti."
  },
  {
    "id": 120,
    "deck": 5,
    "category": "Spiritualitas, Ibadah & Ruang Digital",
    "type": "alignment",
    "question": "Aku punya batasan moral yang tegas soal pergaulan, konsumsi, dan hiburan yang nggak bisa ditolerir dalam rumah tangga."
  },
  {
    "id": 121,
    "deck": 5,
    "category": "Spiritualitas, Ibadah & Ruang Digital",
    "type": "alignment",
    "question": "Pas lagi quality time berdua di rumah atau luar, HP sebaiknya ditaruh dulu dan nggak dicek terus kecuali ada hal urgent."
  },
  {
    "id": 122,
    "deck": 5,
    "category": "Spiritualitas, Ibadah & Ruang Digital",
    "type": "alignment",
    "question": "Aku punya batasan jam kerja yang jelas biar urusan kantor nggak kebawa terus pas lagi di rumah bersama pasangan."
  },
  {
    "id": 123,
    "deck": 5,
    "category": "Spiritualitas, Ibadah & Ruang Digital",
    "type": "alignment",
    "question": "Berantem atau keluhan soal pasangan haram banget dijadiin sindiran atau story sosmed, bahkan di second account sekalipun."
  },
  {
    "id": 124,
    "deck": 5,
    "category": "Spiritualitas, Ibadah & Ruang Digital",
    "type": "alignment",
    "question": "Kamar dan ruang tinggal yang rapi dan bersih ngaruh banget ke mood dan ketenanganku sehari-hari setelah pulang kerja."
  },
  {
    "id": 125,
    "deck": 5,
    "category": "Spiritualitas, Ibadah & Ruang Digital",
    "type": "alignment",
    "question": "Selera humor yang satu frekuensi dan bisa ketawain hal receh bareng adalah perekat terpenting di keseharian rumah tangga."
  },
  {
    "id": 126,
    "deck": 6,
    "category": "Bahasa Permintaan Maaf (Apology Language)",
    "type": "apology",
    "apologyStyle": "Pengakuan Salah Tanpa Alasan",
    "question": "Buatku, permintaan maaf baru kerasa tulus kalau pasangan ngakuin salahnya secara jelas tanpa pembelaan diri atau 'tapi kan...'."
  },
  {
    "id": 127,
    "deck": 6,
    "category": "Bahasa Permintaan Maaf (Apology Language)",
    "type": "apology",
    "apologyStyle": "Validasi Luka Emosi",
    "question": "Pas lagi kecewa, aku butuh pasangan beneran paham dan ngerasain sakit hatiku dulu, bukan cuma ngucap kata 'maaf' singkat biar cepet kelar."
  },
  {
    "id": 128,
    "deck": 6,
    "category": "Bahasa Permintaan Maaf (Apology Language)",
    "type": "apology",
    "apologyStyle": "Tindakan Nyata Menebus",
    "question": "Aku jauh lebih menghargai tindakan nyata buat nebus kesalahan (action) daripada seribu kata maaf yang diulang-ulang."
  },
  {
    "id": 129,
    "deck": 6,
    "category": "Bahasa Permintaan Maaf (Apology Language)",
    "type": "apology",
    "apologyStyle": "Komitmen Tidak Mengulangi",
    "question": "Aku baru beneran lega memaafkan kalau ada komitmen konkret dan rencana jelas supaya kesalahan yang sama nggak keulang lagi."
  },
  {
    "id": 130,
    "deck": 6,
    "category": "Bahasa Permintaan Maaf (Apology Language)",
    "type": "apology",
    "apologyStyle": "Ruang Tenang Sebelum Memaafkan",
    "question": "Setelah pasangan minta maaf, aku butuh dikasih ruang dan waktu buat nenangin hati, nggak suka dipaksa langsung bersikap biasa detik itu juga."
  },
  {
    "id": 131,
    "deck": 6,
    "category": "Bahasa Permintaan Maaf (Apology Language)",
    "type": "alignment",
    "question": "Pas suasana berantem lagi kaku, aku gampang luluh sama upaya cairin suasana (repair attempt) kayak candaan ringan atau sentuhan lembut."
  },
  {
    "id": 132,
    "deck": 6,
    "category": "Bahasa Permintaan Maaf (Apology Language)",
    "type": "alignment",
    "question": "Kalau pasangan nanya 'Apa yang bisa aku lakuin biar kamu ngerasa lebih baik sekarang?', itu bikin aku ngerasa sangat dihargai."
  },
  {
    "id": 133,
    "deck": 6,
    "category": "Bahasa Permintaan Maaf (Apology Language)",
    "type": "alignment",
    "question": "Kalau aku yang bikin salah, aku lebih nyaman nunjukin maaf lewat perhatian atau bantuin kerjaan pasangan daripada ngerangkai kata panjang."
  },
  {
    "id": 134,
    "deck": 6,
    "category": "Bahasa Permintaan Maaf (Apology Language)",
    "type": "alignment",
    "question": "Setelah masalah dianggap selesai dan udah saling maafin, aku bisa beneran tutup buku tanpa ngungkit lagi di lain hari."
  },
  {
    "id": 135,
    "deck": 6,
    "category": "Bahasa Permintaan Maaf (Apology Language)",
    "type": "alignment",
    "question": "Menurutku, berani ngakuin titik buta (blindspot) dan minta maaf duluan justru nunjukin kedewasaan, bukan kelemahan."
  },
  {
    "id": 136,
    "deck": 6,
    "category": "Money Scripts & Toleransi Risiko Finansial",
    "type": "money_script",
    "moneyTrait": "Money Avoidance (Cemas Bahas Angka)",
    "question": "Ngebahas rincian angka utang, cicilan, atau kekurangan budget sering bikin aku stres sehingga cenderung aku tunda-tunda."
  },
  {
    "id": 137,
    "deck": 6,
    "category": "Money Scripts & Toleransi Risiko Finansial",
    "type": "money_script",
    "moneyTrait": "Money Vigilance (Waswas Meski Tabungan Aman)",
    "question": "Meskipun saldo tabungan dan dana darurat sebenernya udah aman, aku tetep sering ngerasa waswas dan sayang banget buat belanja kesenangan diri."
  },
  {
    "id": 138,
    "deck": 6,
    "category": "Money Scripts & Toleransi Risiko Finansial",
    "type": "money_script",
    "moneyTrait": "Risk Appetite (Siap Ambil Risiko Terukur)",
    "question": "Aku siap ambil risiko finansial yang terukur (kayak pakai sebagian tabungan buat modal usaha atau aset produktif) demi pertumbuhan jangka panjang."
  },
  {
    "id": 139,
    "deck": 6,
    "category": "Money Scripts & Toleransi Risiko Finansial",
    "type": "alignment",
    "question": "Aku lebih nyaman ngontrak/sewa tempat tinggal dulu sambil ngumpulin dana tunai daripada terikat cicilan KPR jangka panjang 15–20 tahun."
  },
  {
    "id": 140,
    "deck": 6,
    "category": "Money Scripts & Toleransi Risiko Finansial",
    "type": "alignment",
    "question": "Kalau salah satu dari kita pengen resign dari kerjaan tetap buat ngerintis usaha atau pindah karier, aku dukung penuh asal dana cadangan minimal 12 bulan udah aman."
  },
  {
    "id": 141,
    "deck": 6,
    "category": "Money Scripts & Toleransi Risiko Finansial",
    "type": "alignment",
    "question": "Total seluruh cicilan bulanan rumah tangga (termasuk KPR/kendaraan) menurutku wajib dibatasi maksimal 30% dari total penghasilan gabungan."
  },
  {
    "id": 142,
    "deck": 6,
    "category": "Money Scripts & Toleransi Risiko Finansial",
    "type": "alignment",
    "question": "Dalam berinvestasi, aku lebih milih instrumen aman berisiko rendah (kayak emas, deposito, RDPU) daripada instrumen agresif yang naik-turun tajam."
  },
  {
    "id": 143,
    "deck": 6,
    "category": "Money Scripts & Toleransi Risiko Finansial",
    "type": "alignment",
    "question": "Aku nggak keberatan nanggung biaya kebutuhan pokok sementara waktu kalau pemasukan pasangan lagi fluktuatif (misal freelance atau bisnis baru jalan)."
  },
  {
    "id": 144,
    "deck": 6,
    "category": "Money Scripts & Toleransi Risiko Finansial",
    "type": "money_script",
    "moneyTrait": "Money Secrecy (Cenderung Ngecilin Nominal Belanja)",
    "question": "Kadang aku cenderung ngecilin atau nggak nyebutin harga asli barang hobi yang aku beli biar nggak memicu perdebatan sama pasangan."
  },
  {
    "id": 145,
    "deck": 6,
    "category": "Money Scripts & Toleransi Risiko Finansial",
    "type": "alignment",
    "question": "Kalau cara pandang kita soal uang beda jauh (satu super hemat, satu lebih santai), kita perlu bikin aturan pos anggaran kaku biar sama-sama tenang."
  },
  {
    "id": 146,
    "deck": 6,
    "category": "Baterai Sosial & Ekspektasi Weekend",
    "type": "social_battery",
    "socialTrait": "Low Social Battery (Cepat Lelah di Keramaian)",
    "question": "Berada di acara keluarga besar, kondangan, atau kumpul komunitas lebih dari 2–3 jam bikin baterai sosial dan mentalku langsung habis."
  },
  {
    "id": 147,
    "deck": 6,
    "category": "Baterai Sosial & Ekspektasi Weekend",
    "type": "social_battery",
    "socialTrait": "Butuh Hari Tenang Pasca-Acara Ramai",
    "question": "Abis hadir di acara sosial yang rame di hari Sabtu, hari Minggunya aku wajib dapet waktu tenang di rumah tanpa ketemu orang luar lagi."
  },
  {
    "id": 148,
    "deck": 6,
    "category": "Baterai Sosial & Ekspektasi Weekend",
    "type": "alignment",
    "question": "Aku berharap pasangan selalu nemenin aku datang ke undangan nikahan, arisan, atau acara kantor meskipun dia nggak kenal banyak orang di sana."
  },
  {
    "id": 149,
    "deck": 6,
    "category": "Baterai Sosial & Ekspektasi Weekend",
    "type": "alignment",
    "question": "Aku santai dan nyaman aja kalau pasangan pergi ke acara kumpul temen/komunitasnya sendirian sementara aku istirahat di rumah."
  },
  {
    "id": 150,
    "deck": 6,
    "category": "Baterai Sosial & Ekspektasi Weekend",
    "type": "alignment",
    "question": "Kita perlu punya kode rahasia pas lagi di acara rame sebagai sinyal kalau salah satu udah capek banget dan pengen pamit pulang."
  },
  {
    "id": 151,
    "deck": 6,
    "category": "Baterai Sosial & Ekspektasi Weekend",
    "type": "alignment",
    "question": "Maraton silaturahmi atau datengin beberapa acara sosial berturut-turut dalam satu weekend bikin aku gampang bete dan kecapekan."
  },
  {
    "id": 152,
    "deck": 6,
    "category": "Baterai Sosial & Ekspektasi Weekend",
    "type": "social_battery",
    "socialTrait": "High Social Stamina (Berenergi di Keramaian)",
    "question": "Aku justru gampang berbaur dan ngerasa happy banget ketemu banyak orang baru atau nongkrong rame-rame di akhir pekan."
  },
  {
    "id": 153,
    "deck": 6,
    "category": "Baterai Sosial & Ekspektasi Weekend",
    "type": "alignment",
    "question": "Menerima tamu atau saudara yang nginep di rumah kita selama beberapa hari wajib dibahas dan disepakati berdua jauh-jauh hari."
  },
  {
    "id": 154,
    "deck": 6,
    "category": "Baterai Sosial & Ekspektasi Weekend",
    "type": "alignment",
    "question": "Pas baterai sosialku lagi habis, aku cenderung jadi pendiam dan irit ngomong—dan aku butuh pasangan ngerti itu bukan berarti aku marah ke dia."
  },
  {
    "id": 155,
    "deck": 6,
    "category": "Baterai Sosial & Ekspektasi Weekend",
    "type": "alignment",
    "question": "Aku menghormati batas stamina sosial pasangan tanpa maksa dia tetep stay di keramaian cuma demi jaga image di depan orang lain."
  },
  {
    "id": 156,
    "deck": 7,
    "category": "Visi Masa Depan & Ketahanan Krisis",
    "type": "alignment",
    "question": "Aku udah punya gambaran rencana 5–10 tahun ke depan soal target hunian, karier, dan gaya hidup yang pengen kita capai bareng."
  },
  {
    "id": 157,
    "deck": 7,
    "category": "Visi Masa Depan & Ketahanan Krisis",
    "type": "alignment",
    "question": "Kalau salah satu dapet peluang karier atau pendidikan yang jauh lebih oke di luar kota/luar negeri, aku siap diskusiin opsi pindah dan adaptasi."
  },
  {
    "id": 158,
    "deck": 7,
    "category": "Visi Masa Depan & Ketahanan Krisis",
    "type": "alignment",
    "question": "Kalau salah satu kena PHK atau usahanya lagi jatuh, aku siap turunin gaya hidup drastis tanpa ngungkit-ngungkit keadaan."
  },
  {
    "id": 159,
    "deck": 7,
    "category": "Visi Masa Depan & Ketahanan Krisis",
    "type": "alignment",
    "question": "Aku sanggup jadi tulang punggung ekonomi sementara waktu kalau pasangan lagi kena musibah karier atau kesehatan."
  },
  {
    "id": 160,
    "deck": 7,
    "category": "Visi Masa Depan & Ketahanan Krisis",
    "type": "alignment",
    "question": "Kalau pasangan lagi ngalamin burnout berat atau gangguan mental, aku siap nemenin proses pemulihannya termasuk ke psikolog/profesional."
  },
  {
    "id": 161,
    "deck": 7,
    "category": "Visi Masa Depan & Ketahanan Krisis",
    "type": "alignment",
    "question": "Pas kondisi keuangan lagi darurat, kita wajib mutusin bareng sebelum jual aset atau ngambil pinjaman baru."
  },
  {
    "id": 162,
    "deck": 7,
    "category": "Visi Masa Depan & Ketahanan Krisis",
    "type": "alignment",
    "question": "Aku nggak bakal nyalahin pasangan secara personal atas kegagalan finansial atau musibah yang emang di luar kendali."
  },
  {
    "id": 163,
    "deck": 7,
    "category": "Visi Masa Depan & Ketahanan Krisis",
    "type": "alignment",
    "question": "Pas lagi di bawah tekanan krisis yang berat banget, aku tetep berusaha jaga omongan biar pasangan nggak jadi pelampiasan."
  },
  {
    "id": 164,
    "deck": 7,
    "category": "Visi Masa Depan & Ketahanan Krisis",
    "type": "alignment",
    "question": "Kalau rencana besar hidup kita gagal total dan harus mulai dari nol lagi, aku tetep yakin hubungan ini layak diperjuangin."
  },
  {
    "id": 165,
    "deck": 7,
    "category": "Visi Masa Depan & Ketahanan Krisis",
    "type": "alignment",
    "question": "Aku berani pasang boundaries yang tegas kalau ada anggota keluarga besar yang terlalu jauh ikut campur urusan rumah tangga kita."
  },
  {
    "id": 166,
    "deck": 7,
    "category": "Visi Masa Depan & Ketahanan Krisis",
    "type": "alignment",
    "question": "Di hubungan jangka panjang, komitmen adalah pilihan sadar yang tetep dijaga bahkan pas fase bucin atau butterflies-nya lagi turun."
  },
  {
    "id": 167,
    "deck": 7,
    "category": "Visi Masa Depan & Ketahanan Krisis",
    "type": "alignment",
    "question": "Aku setuju kita punya jadwal 'relationship check-in' rutin tiap beberapa bulan buat ngecek kondisi mental dan kepuasan masing-masing."
  },
  {
    "id": 168,
    "deck": 7,
    "category": "Visi Masa Depan & Ketahanan Krisis",
    "type": "alignment",
    "question": "Di kondisi sesulit apa pun, aku lebih milih hadapin masalah bareng sebagai satu tim daripada menarik diri dan nanggung sendirian."
  },
  {
    "id": 169,
    "deck": 7,
    "category": "Audit Mental Load Rumah Tangga",
    "type": "mental_load",
    "areaLabel": "Tagihan Rutin & Pajak",
    "question": "Siapa yang paling ideal pegang tanggung jawab memantau tanggal jatuh tempo dan bayar tagihan rutin (listrik, air, internet, cicilan, PBB)?"
  },
  {
    "id": 170,
    "deck": 7,
    "category": "Audit Mental Load Rumah Tangga",
    "type": "mental_load",
    "areaLabel": "Menu Harian & Stok Dapur",
    "question": "Siapa yang paling ideal mikirin menu makan harian, ngecek stok bahan dapur, dan nyusun daftar belanja bulanan?"
  },
  {
    "id": 171,
    "deck": 7,
    "category": "Audit Mental Load Rumah Tangga",
    "type": "mental_load",
    "areaLabel": "Kebersihan & Kerapian Harian",
    "question": "Siapa yang paling ideal ngatur jadwal beberes rumah, cuci baju, dan mastiin ruang tinggal tetap rapi tanpa perlu diingetin?"
  },
  {
    "id": 172,
    "deck": 7,
    "category": "Audit Mental Load Rumah Tangga",
    "type": "mental_load",
    "areaLabel": "Servis Kendaraan & Pajak STNK",
    "question": "Siapa yang paling ideal nginget jadwal ganti oli, servis rutin motor/mobil, cek tekanan ban, dan perpanjangan STNK/SIM?"
  },
  {
    "id": 173,
    "deck": 7,
    "category": "Audit Mental Load Rumah Tangga",
    "type": "mental_load",
    "areaLabel": "Perbaikan & Maintenance Rumah",
    "question": "Siapa yang paling ideal ngurusin perbaikan alat rumah rusak, cuci AC, kebocoran, atau koordinasi sama tukang/pengurus lingkungan?"
  },
  {
    "id": 174,
    "deck": 7,
    "category": "Audit Mental Load Rumah Tangga",
    "type": "mental_load",
    "areaLabel": "Arsip Dokumen & Legalitas",
    "question": "Siapa yang paling ideal nyimpen dan ngerapiin dokumen penting keluarga (KK, akta, paspor, polis asuransi, sertifikat aset)?"
  },
  {
    "id": 175,
    "deck": 7,
    "category": "Audit Mental Load Rumah Tangga",
    "type": "mental_load",
    "areaLabel": "Agenda Keluarga & Kado Sosial",
    "question": "Siapa yang paling ideal nginget ulang tahun orang tua/mertua, jadwal kondangan, serta nyiapin kado atau bingkisan hari raya?"
  },
  {
    "id": 176,
    "deck": 7,
    "category": "Audit Mental Load Rumah Tangga",
    "type": "mental_load",
    "areaLabel": "Kotak P3K & Kesehatan Keluarga",
    "question": "Siapa yang paling ideal mastiin stok obat dasar di rumah, jadwal medical checkup, dan ngurusin kebutuhan pas salah satu sakit?"
  },
  {
    "id": 177,
    "deck": 7,
    "category": "Audit Mental Load Rumah Tangga",
    "type": "mental_load",
    "areaLabel": "Pembukuan Cashflow & Tabungan",
    "question": "Siapa yang paling ideal nyatet arus kas bulanan, ngecek pos pengeluaran yang bocor, dan mantau progres tabungan/investasi?"
  },
  {
    "id": 178,
    "deck": 7,
    "category": "Audit Mental Load Rumah Tangga",
    "type": "mental_load",
    "areaLabel": "Jadwal & Kebutuhan Anak Kelak",
    "question": "Jika kelak punya anak, siapa yang paling ideal mantau jadwal imunisasi, kebutuhan harian anak, dan administrasi sekolahnya?"
  },
  {
    "id": 179,
    "deck": 7,
    "category": "Dealbreakers & Red Lines Mutlak",
    "type": "dealbreaker",
    "dealLabel": "Wajib Punya Anak vs. Childfree",
    "question": "Memiliki anak kandung dalam pernikahan adalah tujuan wajib yang nggak bisa diganti dengan keputusan childfree."
  },
  {
    "id": 180,
    "deck": 7,
    "category": "Dealbreakers & Red Lines Mutlak",
    "type": "dealbreaker",
    "dealLabel": "Monogami Penuh (Anti Poligami)",
    "question": "Pernikahan harus bersifat monogami penuh tanpa ada ruang untuk poligami maupun hubungan terbuka dalam kondisi apa pun."
  },
  {
    "id": 181,
    "deck": 7,
    "category": "Dealbreakers & Red Lines Mutlak",
    "type": "dealbreaker",
    "dealLabel": "Bebas Rokok, Vape & Alkohol",
    "question": "Lingkungan rumah tangga dan pasangan harus bebas sepenuhnya dari kebiasaan merokok, vape, dan konsumsi alkohol."
  },
  {
    "id": 182,
    "deck": 7,
    "category": "Dealbreakers & Red Lines Mutlak",
    "type": "dealbreaker",
    "dealLabel": "Zero Judi Online & Pinjol Konsumtif",
    "question": "Pasangan harus bersih total dari segala bentuk judi online/taruhan maupun utang pinjol konsumtif yang disembunyikan."
  },
  {
    "id": 183,
    "deck": 7,
    "category": "Dealbreakers & Red Lines Mutlak",
    "type": "dealbreaker",
    "dealLabel": "Anti Kekerasan Verbal & Fisik",
    "question": "Bentakan kasar, hinaan merendahkan martabat, ancaman fisik, atau banting barang saat marah adalah batas merah yang langsung mengakhiri hubungan."
  },
  {
    "id": 184,
    "deck": 7,
    "category": "Dealbreakers & Red Lines Mutlak",
    "type": "dealbreaker",
    "dealLabel": "Wajib Tinggal Pisah dari Orang Tua/Mertua",
    "question": "Setelah menikah, kita wajib tinggal terpisah dari rumah orang tua maupun mertua (ngontrak atau rumah sendiri)."
  },
  {
    "id": 185,
    "deck": 7,
    "category": "Dealbreakers & Red Lines Mutlak",
    "type": "dealbreaker",
    "dealLabel": "Kesamaan Agama & Ibadah Pokok",
    "question": "Pasangan harus memiliki keyakinan agama yang sama dan menjalankan kewajiban ibadah pokok secara konsisten."
  },
  {
    "id": 186,
    "deck": 7,
    "category": "Dealbreakers & Red Lines Mutlak",
    "type": "dealbreaker",
    "dealLabel": "Hak Tetap Bekerja Setelah Menikah",
    "question": "Istri/suami tetap berhak bekerja dan punya penghasilan mandiri setelah menikah/punya anak tanpa paksaan untuk berhenti."
  },
  {
    "id": 187,
    "deck": 7,
    "category": "Dealbreakers & Red Lines Mutlak",
    "type": "dealbreaker",
    "dealLabel": "Transparansi Total Utang & Aset",
    "question": "Seluruh penghasilan, tabungan, dan tanggungan utang wajib dibuka 100% jujur sebelum hari pernikahan."
  },
  {
    "id": 188,
    "deck": 7,
    "category": "Dealbreakers & Red Lines Mutlak",
    "type": "dealbreaker",
    "dealLabel": "Kesediaan Pindah Domisili Ikut Pasangan",
    "question": "Aku bersedia pindah domisili ke luar kota atau luar negeri mengikuti penempatan kerja pasangan kalau memang dibutuhkan."
  },
  {
    "id": 189,
    "deck": 8,
    "category": "Simulasi Dilema Konkret",
    "type": "dilemma",
    "question": "Dana Darurat Mepet: Tabungan bulan ini cuma cukup buat satu kebutuhan mendesak. Mana yang kamu dahului?",
    "optionA": "Bantu biaya berobat anggota keluarga besar yang lagi kesusahan.",
    "optionB": "Amanin dulu dana cadangan buat keselamatan rumah tangga inti kita."
  },
  {
    "id": 190,
    "deck": 8,
    "category": "Simulasi Dilema Konkret",
    "type": "dilemma",
    "question": "Karier Naik 2x Lipat vs. LDR: Kamu atau pasangan dapet tawaran kerja dengan gaji naik 2x lipat, tapi harus LDR minimal 2 tahun.",
    "optionA": "Ambil peluangnya demi lompatan finansial jangka panjang walau harus LDR.",
    "optionB": "Skip tawarannya biar tetep bisa tinggal deketan dan jaga kualitas hubungan."
  },
  {
    "id": 191,
    "deck": 8,
    "category": "Simulasi Dilema Konkret",
    "type": "dilemma",
    "question": "Berantem Jam 11 Malam: Lagi beda pendapat panas jam 11 malem, padahal besok pagi dua-duanya harus kerja.",
    "optionA": "Gas beresin obrolannya malem itu juga walau jam tidur kepangkas habis.",
    "optionB": "Pause dulu buat tidur, lanjut bahas besok sore pas kepala udah dingin."
  },
  {
    "id": 192,
    "deck": 8,
    "category": "Simulasi Dilema Konkret",
    "type": "dilemma",
    "question": "Akses Password HP: Biar sama-sama ngerasa aman di hubungan serius, gaya mana yang kamu pilih?",
    "optionA": "Saling tahu passcode/PIN HP masing-masing sebagai bentuk keterbukaan penuh.",
    "optionB": "Tetep kunci HP masing-masing buat ngehargain ruang privasi personal."
  },
  {
    "id": 193,
    "deck": 8,
    "category": "Simulasi Dilema Konkret",
    "type": "dilemma",
    "question": "Dapet Rezeki Nomplok / Bonus: Kamu dapet bonus gede di luar gaji rutin bulanan.",
    "optionA": "Langsung masukin semuanya ke tabungan atau investasi masa depan.",
    "optionB": "Sisihin sebagian buat liburan atau self-reward bareng pasangan sekarang juga."
  },
  {
    "id": 194,
    "deck": 8,
    "category": "Simulasi Dilema Konkret",
    "type": "dilemma",
    "question": "Saran Orang Tua Beda Prinsip: Orang tua ngasih saran yang bertentangan sama kesepakatan internal kamu dan pasangan.",
    "optionA": "Tolak tegas di depan orang tua biar boundaries rumah tangga langsung kelihatan jelas.",
    "optionB": "Iya-iyain aja secara diplomatis di depan orang tua, tapi tetep jalanin kesepakatan berdua di belakang."
  },
  {
    "id": 195,
    "deck": 8,
    "category": "Simulasi Dilema Konkret",
    "type": "dilemma",
    "question": "Konsep Acara Lamaran: Budget terbatas dan harus milih gaya lamaran yang paling pas buat kalian.",
    "optionA": "Lamaran super simpel di rumah cuma keluarga inti biar sisa dana full masuk ke tabungan nikah.",
    "optionB": "Bikin acara lamaran yang proper dengan dekorasi & dokumentasi bagus buat kenang-kenangan keluarga."
  },
  {
    "id": 196,
    "deck": 8,
    "category": "Simulasi Dilema Konkret",
    "type": "dilemma",
    "question": "Konsep Resepsi vs. DP Rumah: Budget cukup buat resepsi gede yang nyenengin keluarga, atau akad intimate dengan sisa dana gede buat DP rumah/modal usaha.",
    "optionA": "Bikin acara intimate hemat biaya dan alokasiin sisa dananya buat DP rumah atau aset setelah nikah.",
    "optionB": "Bikin resepsi yang layak buat ngehargain keluarga besar dan relasi kedua belah pihak."
  },
  {
    "id": 197,
    "deck": 8,
    "category": "Simulasi Dilema Konkret",
    "type": "dilemma",
    "question": "Tempat Tinggal Awal Nikah: Tabungan setelah nikah belum cukup buat beli rumah sendiri.",
    "optionA": "Langsung ngontrak atau ngekos berdua meski sederhana demi privasi dan kemandirian penuh.",
    "optionB": "Tinggal sementara di rumah orang tua/mertua 1–2 tahun biar uang sewanya bisa ditabung buat DP rumah."
  },
  {
    "id": 198,
    "deck": 8,
    "category": "Simulasi Dilema Konkret",
    "type": "dilemma",
    "question": "Biaya Pengasuh vs. Gaji: Kalau biaya pengasuh/daycare hampir setara gaji salah satu pasangan di tahun pertama punya anak.",
    "optionA": "Salah satu resign sementara buat fokus ngasuh anak full-time.",
    "optionB": "Dua-duanya tetep kerja biar jenjang karier nggak putus walau gaji nyaris abis buat pengasuh."
  },
  {
    "id": 199,
    "deck": 8,
    "category": "Simulasi Dilema Konkret",
    "type": "dilemma",
    "question": "Pasangan Lagi Bad Mood & Diem: Pasangan kelihatan murung dan capek pulang kerja, tapi bilang belum pengen cerita dulu.",
    "optionA": "Kasih ruang sendiri sepenuhnya sampai dia siap cerita sendiri.",
    "optionB": "Tetep nemenin di deketnya dan bujuk pelan-pelan biar mau bagi beban pikirannya."
  },
  {
    "id": 200,
    "deck": 8,
    "category": "Simulasi Dilema Konkret",
    "type": "dilemma",
    "question": "Jujur Nyelekit vs. Adem Sementara: Pasangan nanya pendapat jujurmu soal keputusan atau outfit-nya yang sebenernya kurang pas.",
    "optionA": "Spill kritik jujur apa adanya meskipun berisiko bikin mood-nya turun sesaat.",
    "optionB": "Sampaiin versi yang lebih halus dan suportif biar rasa percaya dirinya tetep aman."
  },
  {
    "id": 201,
    "deck": 8,
    "category": "Profil Love Language Dominan",
    "type": "ranking",
    "rankMode": "love_language",
    "question": "Urutkan 5 Bahasa Cinta (Love Language) berikut dari Peringkat #1 (yang paling bikin kamu ngerasa dicintai) sampai Peringkat #5:",
    "items": [
      {
        "id": "QT",
        "label": "Quality Time",
        "desc": "Waktu berdua penuh perhatian tanpa gangguan HP/kerjaan"
      },
      {
        "id": "WA",
        "label": "Words of Affirmation",
        "desc": "Kata pujian, apresiasi tulus, dan ungkapan sayang verbal"
      },
      {
        "id": "PT",
        "label": "Physical Touch",
        "desc": "Pelukan, pegangan tangan, sandaran, dan kedekatan fisik"
      },
      {
        "id": "AS",
        "label": "Acts of Service",
        "desc": "Tindakan nyata dibantuin kerjaan atau disiapin kebutuhan"
      },
      {
        "id": "RG",
        "label": "Receiving Gifts",
        "desc": "Kejutan kecil atau hadiah personal yang dipikirin khusus"
      }
    ]
  },
  {
    "id": 202,
    "deck": 8,
    "category": "Top-3 Priority Picker Nilai Hidup",
    "type": "ranking",
    "rankMode": "life_pillars",
    "question": "Urutkan 8 Pilar Nilai Hidup berikut dari Peringkat #1 (Paling Prioritas Utama) sampai Peringkat #8:",
    "items": [
      {
        "id": "FIN",
        "label": "Kestabilan & Kebebasan Finansial",
        "desc": "Tabungan aman, bebas utang konsumtif, aset bertumbuh"
      },
      {
        "id": "EMO",
        "label": "Kedekatan Emosional & Romantisme",
        "desc": "Koneksi hati hangat, deep talk rutin, dan kemesraan"
      },
      {
        "id": "FAM",
        "label": "Keharmonisan & Bakti Keluarga Besar",
        "desc": "Hubungan baik dengan orang tua, mertua, dan saudara"
      },
      {
        "id": "CAR",
        "label": "Kebebasan Karier & Pencapaian",
        "desc": "Bertumbuh secara profesional dan berkarya"
      },
      {
        "id": "SPI",
        "label": "Ketaatan Spiritual & Ibadah",
        "desc": "Menjaga nilai agama, keberkahan, dan ibadah bersama"
      },
      {
        "id": "PEA",
        "label": "Ketenangan Hidup & Minim Konflik",
        "desc": "Rumah tangga adem, stabil, dan jauh dari drama"
      },
      {
        "id": "ADV",
        "label": "Pengalaman Baru & Liburan",
        "desc": "Eksplorasi tempat baru, traveling, dan menikmati hidup"
      },
      {
        "id": "DEV",
        "label": "Pengembangan Diri & Kesehatan",
        "desc": "Me-time sehat, hobi pribadi, dan kebugaran fisik/mental"
      }
    ]
  },
  {
    "id": 203,
    "deck": 8,
    "category": "Simulasi Slider 100%: Anggaran Gaji",
    "type": "slider100",
    "sliderMode": "budget",
    "question": "Geser slider di bawah ini untuk membagi 100% Alokasi Ideal Penghasilan Rumah Tangga tiap bulan (Total wajib pas 100%):",
    "buckets": [
      {
        "id": "needs",
        "label": "Kebutuhan Pokok & Tagihan Rutin",
        "default": 45,
        "color": "#e11d68"
      },
      {
        "id": "save",
        "label": "Tabungan, Dana Darurat & Investasi",
        "default": 25,
        "color": "#7c3aed"
      },
      {
        "id": "family",
        "label": "Dukungan Orang Tua / Keluarga Besar",
        "default": 10,
        "color": "#2563eb"
      },
      {
        "id": "fun",
        "label": "Healing, Kencan & Liburan Berdua",
        "default": 10,
        "color": "#059669"
      },
      {
        "id": "personal",
        "label": "Jajan & Hobi Pribadi (Personal Allowance)",
        "default": 10,
        "color": "#d97706"
      }
    ]
  },
  {
    "id": 204,
    "deck": 8,
    "category": "Simulasi Slider 100%: Waktu Weekend",
    "type": "slider100",
    "sliderMode": "weekend",
    "question": "Geser slider di bawah ini untuk membagi 100% Waktu Ideal Akhir Pekan (Sabtu–Minggu) kalian berdua (Total wajib pas 100%):",
    "buckets": [
      {
        "id": "couple",
        "label": "Quality Time Eksklusif Berdua",
        "default": 35,
        "color": "#e11d68"
      },
      {
        "id": "family",
        "label": "Kunjungan & Acara Keluarga Besar",
        "default": 20,
        "color": "#7c3aed"
      },
      {
        "id": "metime",
        "label": "Me-Time, Istirahat & Recharge di Rumah",
        "default": 20,
        "color": "#2563eb"
      },
      {
        "id": "social",
        "label": "Nongkrong Circle Teman, Komunitas & Hobi",
        "default": 15,
        "color": "#059669"
      },
      {
        "id": "chores",
        "label": "Beberes Rumah, Belanja & Urusan Domestik",
        "default": 10,
        "color": "#d97706"
      }
    ]
  },
  {
    "id": 205,
    "deck": 9,
    "category": "Keterbukaan & Batas Privasi Masa Lalu",
    "type": "alignment",
    "question": "Sebelum melangkah ke pernikahan, kita perlu saling jujur soal garis besar riwayat hubungan masa lalu dan pelajaran penting yang dipetik."
  },
  {
    "id": 206,
    "deck": 9,
    "category": "Keterbukaan & Batas Privasi Masa Lalu",
    "type": "alignment",
    "question": "Menurutku, nggak semua detail intim atau cerita spesifik masa lalu wajib diumbar kalau justru cuma bikin pasangan overthinking tanpa manfaat."
  },
  {
    "id": 207,
    "deck": 9,
    "category": "Keterbukaan & Batas Privasi Masa Lalu",
    "type": "alignment",
    "question": "Riwayat masa lalu yang berdampak langsung ke masa depan (seperti pernah bertunangan, pernah menikah, atau punya tanggungan) wajib diceritakan terbuka."
  },
  {
    "id": 208,
    "deck": 9,
    "category": "Keterbukaan & Batas Privasi Masa Lalu",
    "type": "alignment",
    "question": "Aku siap menerima masa lalu pasangan apa adanya tanpa menghakimi atau merendahkan martabatnya selama dia sudah berkomitmen penuh sekarang."
  },
  {
    "id": 209,
    "deck": 9,
    "category": "Keterbukaan & Batas Privasi Masa Lalu",
    "type": "alignment",
    "question": "Kesalahan atau cerita masa lalu pasangan haram banget diungkit-ungkit atau dijadiin senjata buat nyudutin dia pas lagi berantem."
  },
  {
    "id": 210,
    "deck": 9,
    "category": "Keterbukaan & Batas Privasi Masa Lalu",
    "type": "alignment",
    "question": "Kalau pasangan nanya soal riwayat kedekatan atau hubungan tanpa status (HTS/FWB) di masa lalu, aku lebih milih jawab jujur apa adanya."
  },
  {
    "id": 211,
    "deck": 9,
    "category": "Keterbukaan & Batas Privasi Masa Lalu",
    "type": "alignment",
    "question": "Kita sepakat untuk nggak kepo berlebihan atau diam-diam stalking akun media sosial mantan pasangan demi ketenangan pikiran berdua."
  },
  {
    "id": 212,
    "deck": 9,
    "category": "Jejak Digital, Kenangan & Batas Mantan",
    "type": "alignment",
    "question": "Foto atau video kemesraan bersama mantan di media sosial maupun galeri utama HP sebaiknya dihapus/diarsipkan demi menghormati pasangan sekarang."
  },
  {
    "id": 213,
    "deck": 9,
    "category": "Jejak Digital, Kenangan & Batas Mantan",
    "type": "alignment",
    "question": "Interaksi dengan mantan cukup sebatas sopan santun kalau papasan atau urusan kerjaan mendesak, bukan chat intens atau saling curhat pribadi."
  },
  {
    "id": 214,
    "deck": 9,
    "category": "Jejak Digital, Kenangan & Batas Mantan",
    "type": "alignment",
    "question": "Kalau masih satu circle pertemanan, kantor, atau komunitas dengan mantan, batas interaksi harus jelas dan selalu transparan ke pasangan."
  },
  {
    "id": 215,
    "deck": 9,
    "category": "Jejak Digital, Kenangan & Batas Mantan",
    "type": "alignment",
    "question": "Barang pemberian mantan yang bersifat fungsional (seperti jam, gadget, atau pakaian) boleh tetap dipakai secara netral selama nilai romantisnya udah hilang."
  },
  {
    "id": 216,
    "deck": 9,
    "category": "Jejak Digital, Kenangan & Batas Mantan",
    "type": "alignment",
    "question": "Aku menghindari ngajak pasangan ke tempat atau mengulang rutinitas spesial yang dulu identik sama kenangan bareng mantan."
  },
  {
    "id": 217,
    "deck": 9,
    "category": "Psikologi Luka Lama & Retroactive Jealousy",
    "type": "trait",
    "traitLabel": "Retroactive Jealousy (Cemburu pada Masa Lalu Pasangan)",
    "question": "Aku kadang susah nahan rasa cemburu atau kepikiran terus pas ngebayangin cerita cinta dan kedekatan pasangan sama mantannya dulu."
  },
  {
    "id": 218,
    "deck": 9,
    "category": "Psikologi Luka Lama & Retroactive Jealousy",
    "type": "trait",
    "traitLabel": "Komparasi Diri dengan Mantan Pasangan",
    "question": "Aku gampang ngebandingin diriku (dari fisik, pencapaian, sampai cara memperlakukan pasangan) sama mantan pasangan di masa lalu."
  },
  {
    "id": 219,
    "deck": 9,
    "category": "Psikologi Luka Lama & Retroactive Jealousy",
    "type": "trait",
    "traitLabel": "Waspada Akibat Pengkhianatan Masa Lalu",
    "question": "Pengalaman dibohongi atau dikhianati di hubungan sebelumnya masih bikin aku gampang waspada dan butuh bukti konsistensi lebih lama."
  },
  {
    "id": 220,
    "deck": 9,
    "category": "Psikologi Luka Lama & Retroactive Jealousy",
    "type": "trait",
    "traitLabel": "Beban Kebiasaan dari Pola Hubungan Lama",
    "question": "Pola komunikasi atau cara memperlakukan pasangan di hubungan lamaku terkadang tanpa sadar kebawa ke hubungan yang sekarang."
  },
  {
    "id": 221,
    "deck": 9,
    "category": "Red Lines & Batas Mutlak Masa Lalu",
    "type": "dealbreaker",
    "dealLabel": "Zero Kontak Rahasia dengan Mantan",
    "question": "Menjalin komunikasi pribadi, ketemuan diam-diam, atau menyembunyikan interaksi dengan mantan di belakang pasangan adalah batas merah yang mengakhiri hubungan."
  },
  {
    "id": 222,
    "deck": 9,
    "category": "Red Lines & Batas Mutlak Masa Lalu",
    "type": "dealbreaker",
    "dealLabel": "Transparansi Riwayat Tunangan / Nikah Sebelumnya",
    "question": "Status pernah menikah, bertunangan resmi, atau memiliki anak sebelumnya wajib dibuka 100% jujur sebelum berkomitmen serius."
  },
  {
    "id": 223,
    "deck": 9,
    "category": "Red Lines & Batas Mutlak Masa Lalu",
    "type": "dealbreaker",
    "dealLabel": "Anti-Komparasi dengan Mantan Saat Konflik",
    "question": "Membanding-bandingkan pasangan dengan mantan (baik soal sikap, fisik, maupun finansial) saat sedang emosi adalah batas yang nggak bisa ditolerir."
  },
  {
    "id": 224,
    "deck": 9,
    "category": "Red Lines & Batas Mutlak Masa Lalu",
    "type": "dealbreaker",
    "dealLabel": "Tuntas Secara Emosional (Bukan Pelarian)",
    "question": "Pasangan harus benar-benar sudah selesai secara perasaan dengan masa lalunya dan tidak menjadikan hubungan ini sebagai pelarian (rebound)."
  },
  {
    "id": 225,
    "deck": 9,
    "category": "Red Lines & Batas Mutlak Masa Lalu",
    "type": "dealbreaker",
    "dealLabel": "Bebas dari Sangkut Paut Finansial Mantan",
    "question": "Tidak ada lagi ikatan utang-piutang, cicilan bersama, atau tanggungan finansial yang masih berjalan dengan mantan pasangan."
  },
  {
    "id": 226,
    "deck": 9,
    "category": "Simulasi Dilema Masa Lalu",
    "type": "dilemma",
    "question": "Mantan Menghubungi Lagi: Mantan pasanganmu tiba-tiba nge-chat panjang buat minta maaf soal masa lalu atau ngajak ketemu silaturahmi.",
    "optionA": "Ceritain terbuka ke pasangan dulu sebelum bales, dan tolak ketemuan berdua demi jaga perasaan pasangan.",
    "optionB": "Bales singkat secara sopan tanpa perlu bikin pasangan kepikiran selama emang nggak ada niat apa-apa."
  },
  {
    "id": 227,
    "deck": 9,
    "category": "Simulasi Dilema Masa Lalu",
    "type": "dilemma",
    "question": "Ketemu Mantan di Acara Teman/Kantor: Kalian berdua dateng ke kondangan atau acara komunitas yang ternyata dihadiri mantan salah satu dari kalian.",
    "optionA": "Sapa seperlunya secara dewasa sambil tetep ngegandeng atau ngenalin pasangan dengan percaya diri.",
    "optionB": "Jaga jarak dan hindari interaksi langsung biar suasana hati pasangan tetap nyaman sepanjang acara."
  },
  {
    "id": 228,
    "deck": 9,
    "category": "Simulasi Dilema Masa Lalu",
    "type": "dilemma",
    "question": "Pertanyaan Detail Soal Masa Lalu: Pasangan nanya detail spesifik soal pengalaman intim atau alasan kandasnya hubunganmu yang dulu.",
    "optionA": "Jawab jujur sejelas-jelasnya biar nggak ada yang ditutupin meskipun berisiko bikin dia kepikiran.",
    "optionB": "Kasih gambaran besar dan pelajaran yang diambil aja tanpa buka detail sensitif yang bisa memicu luka baru."
  },
  {
    "id": 229,
    "deck": 9,
    "category": "Simulasi Dilema Masa Lalu",
    "type": "dilemma",
    "question": "Hadiah atau Album Lama dari Masa Lalu: Pasangan masih menyimpan kado atau album foto lama dari mantannya di dalam kotak penyimpanan pribadi.",
    "optionA": "Minta dengan baik-baik agar semua kenangan fisik mantan dibuang atau dikembalikan sebelum menikah.",
    "optionB": "Nggak masalah disimpan rapi di gudang/kotak tertutup selama udah nggak pernah dibuka atau dibawa ke kehidupan sekarang."
  }  ,
  {
    "id": 230,
    "deck": 10,
    "category": "Keintiman Fisik & Afeksi Harian",
    "type": "alignment",
    "question": "Kalau salah satu lagi capek banget dan nolak ajakan intim, kita sepakat buat nggak baper dan tetep ngasih pelukan hangat biar pasangan nggak ngerasa ditolak."
  },
  {
    "id": 231,
    "deck": 10,
    "category": "Keintiman Fisik & Afeksi Harian",
    "type": "alignment",
    "question": "Kita terbuka buat ngobrolin apa yang kita suka dan nggak nyaman secara fisik atau seksual tanpa saling nge-judge atau ngerasa tabu."
  },
  {
    "id": 232,
    "deck": 10,
    "category": "Keintiman Fisik & Afeksi Harian",
    "type": "dealbreaker",
    "dealLabel": "Zero Konsumsi Konten Dewasa Setelah Menikah",
    "question": "Setelah menikah nanti, menonton konten dewasa atau pornografi sendirian di belakang pasangan adalah pelanggaran batas komitmen."
  },
  {
    "id": 233,
    "deck": 10,
    "category": "Keintiman Fisik & Afeksi Harian",
    "type": "alignment",
    "question": "Afeksi non-seksual harian—kayak peluk atau cium singkat sebelum berangkat kerja dan sebelum tidur—wajib dijaga biar hubungan nggak berasa kayak sekadar teman sekamar."
  },
  {
    "id": 234,
    "deck": 10,
    "category": "Keintiman Fisik & Afeksi Harian",
    "type": "alignment",
    "question": "Urusan kontrasepsi (KB) buat menunda kehamilan atau mengatur jarak anak adalah tanggung jawab berdua, bukan cuma dibebankan ke pihak istri aja."
  },
  {
    "id": 235,
    "deck": 10,
    "category": "Mekanisme Keputusan & Deadlock",
    "type": "dealbreaker",
    "dealLabel": "Anti Keputusan Sepihak Saat Deadlock",
    "question": "Kalau kita mentok di pilihan 50:50 dan belum nemu titik tengah, kita wajib menunda keputusan itu sampai dua-duanya beneran ikhlas tanpa ada yang ambil jalan pintas sendiri."
  },
  {
    "id": 236,
    "deck": 10,
    "category": "Mekanisme Keputusan & Deadlock",
    "type": "alignment",
    "question": "Biar nggak semua hal kecil jadi debat panjang, kita setuju bagi wilayah otoritas: misalnya urusan teknis/kendaraan dipegang satu orang, urusan tata rumah dipegang yang lain."
  },
  {
    "id": 237,
    "deck": 10,
    "category": "Mekanisme Keputusan & Deadlock",
    "type": "alignment",
    "question": "Kalau tempo kita beda—satu tipe sat-set dan satu lagi butuh riset panjang—yang sat-set mau kasih waktu mikir, dan yang analitis mau kasih tenggat waktu jelas biar nggak ngegantung."
  },
  {
    "id": 238,
    "deck": 10,
    "category": "Mekanisme Keputusan & Deadlock",
    "type": "alignment",
    "question": "Pengeluaran pribadi atau komitmen bantuan ke orang lain di atas nominal tertentu (misal Rp500 ribu–Rp1 juta) wajib dikabari dan didiskusikan bareng dulu sebelum dieksekusi."
  },
  {
    "id": 239,
    "deck": 10,
    "category": "Hukum Pranikah & Aset Darurat",
    "type": "alignment",
    "question": "Kita memandang perjanjian pranikah (pisah harta) secara objektif sebagai proteksi hukum dan aset keluarga dari risiko utang atau bisnis, bukan tanda nggak percaya sama pasangan."
  },
  {
    "id": 240,
    "deck": 10,
    "category": "Hukum Pranikah & Aset Darurat",
    "type": "dealbreaker",
    "dealLabel": "Kejelasan Pencatatan Atas Nama Aset Bersama",
    "question": "Aset besar yang dibeli bareng setelah menikah—kayak rumah, tanah, atau kendaraan—harus jelas kesepakatan pencatatan atas namanya sejak awal biar nggak jadi sengketa."
  },
  {
    "id": 241,
    "deck": 10,
    "category": "Hukum Pranikah & Aset Darurat",
    "type": "dealbreaker",
    "dealLabel": "Transparansi Rekening, Polis & Akses Darurat",
    "question": "Pasangan wajib tahu daftar rekening utama, polis asuransi, tanggungan cicilan, serta akses daruratnya kalau sewaktu-waktu terjadi musibah mendadak."
  },
  {
    "id": 242,
    "deck": 10,
    "category": "Hukum Pranikah & Aset Darurat",
    "type": "alignment",
    "question": "Sebelum nyicil barang tersier atau upgrade gaya hidup, kita sepakat ngamanin dana darurat rumah tangga dan asuransi kesehatan minimal buat berdua dulu."
  },
  {
    "id": 243,
    "deck": 10,
    "category": "Batas Mertua & Keluarga Besar",
    "type": "alignment",
    "question": "Orang tua atau mertua nggak pegang kunci cadangan rumah kita secara bebas, dan kalau mau mampir tetap biasain konfirmasi dulu demi privasi rumah tangga."
  },
  {
    "id": 244,
    "deck": 10,
    "category": "Batas Mertua & Keluarga Besar",
    "type": "dealbreaker",
    "dealLabel": "Bela Harga Diri Pasangan di Depan Keluarga",
    "question": "Kalau muncul salah paham antara pasangan dan orang tua/mertua, kita wajib pasang badan ngebela harga diri pasangan di depan keluarga lalu meluruskannya secara internal berdua."
  },
  {
    "id": 245,
    "deck": 10,
    "category": "Batas Mertua & Keluarga Besar",
    "type": "alignment",
    "question": "Kita sepakat bikin batas finansial yang tegas soal bantu biaya hidup, modal usaha saudara ipar, atau kebutuhan keponakan supaya nggak ngorbanin stabilitas keuangan inti kita."
  },
  {
    "id": 246,
    "deck": 10,
    "category": "Batas Mertua & Keluarga Besar",
    "type": "dealbreaker",
    "dealLabel": "Anti Curhat Konflik Rumah Tangga ke Orang Tua",
    "question": "Masalah atau pertengkaran di dalam rumah tangga kita haram dicurhatin ke orang tua atau saudara biar nggak memicu bias dan dendam berkepanjangan."
  },
  {
    "id": 247,
    "deck": 10,
    "category": "Sleep Hygiene & Kebiasaan Serumah",
    "type": "alignment",
    "question": "Kita siap kompromi soal kebiasaan tidur—mulai dari jam tidur, suhu AC, pencahayaan kamar, sampai aturan main HP di kasur—biar kualitas istirahat sama-sama terjaga."
  },
  {
    "id": 248,
    "deck": 10,
    "category": "Sleep Hygiene & Kebiasaan Serumah",
    "type": "alignment",
    "question": "Kita paham cara terbaik ngerawat satu sama lain pas lagi sakit—apakah tipe yang butuh ditemani intens atau justru butuh ruang tenang buat istirahat tanpa diganggu."
  },
  {
    "id": 249,
    "deck": 10,
    "category": "Sleep Hygiene & Kebiasaan Serumah",
    "type": "alignment",
    "question": "Hal-hal sepele di rumah—kayak handuk basah di kasur, piring numpuk, atau barang berantakan—boleh ditegur langsung tanpa dianggap ngomel atau baper."
  },
  {
    "id": 250,
    "deck": 10,
    "category": "Sleep Hygiene & Kebiasaan Serumah",
    "type": "alignment",
    "question": "Menjaga pola makan, olahraga rutin, dan medical check-up berkala adalah bentuk tanggung jawab kita ke pasangan biar bisa menua bareng dalam kondisi sehat."
  },
  {
    "id": 251,
    "deck": 10,
    "category": "Privasi Digital & Sharenting",
    "type": "alignment",
    "question": "Kita sepakat membatasi postingan foto atau aktivitas anak di media sosial publik (misal cukup di Close Friends atau tanpa wajah/lokasi detail) demi privasi dan keamanan digital anak."
  },
  {
    "id": 252,
    "deck": 10,
    "category": "Privasi Digital & Sharenting",
    "type": "alignment",
    "question": "Saat lagi makan bareng di meja makan atau quality time sebelum tidur, kita sepakat naro HP dulu biar obrolan beneran nyambung tanpa distraksi notifikasi."
  },
  {
    "id": 253,
    "deck": 10,
    "category": "Privasi Digital & Sharenting",
    "type": "alignment",
    "question": "Kita punya visi yang sejalan soal aturan screen time dan kapan usia paling pas buat anak boleh pegang gadget sendiri."
  },
  {
    "id": 254,
    "deck": 10,
    "category": "Privasi Digital & Sharenting",
    "type": "alignment",
    "question": "Sebelum nge-post foto, video, atau cerita lucu pasangan yang sifatnya agak privat ke IG Story atau TikTok, kita biasain minta izin dulu."
  }
];
