# Uji antarmuka AmbatuEat

## Alur yang diperiksa

Pengujian otomatis memakai browser Edge pada aplikasi Expo yang memanggil dua API di laptop. Ukuran layar utama 390 × 844. Bundle Metro untuk Android dan iOS berhasil dimuat. GPS, izin sistem, respons sentuhan peta native, dan keterjangkauan QR dari ponsel fisik masih memerlukan uji perangkat.

| Tugas | Hasil pengamatan |
| --- | --- |
| Tamu mencari gudeg, membuka tempat, membaca menu dan menyimpan tempat | Pencarian menyisakan satu tempat. Menu muncul dari API direktori. Halaman hidangan menampilkan porsi dan status data gizi. Tombol simpan berubah menjadi Tersimpan. |
| Membuat akun, masuk, dan menjalankan jalur resmi | Form kosong memberi pesan pada layar. Setelah registrasi dan persetujuan, API mengembalikan jalur berversi. Dua kunjungan berhasil dicatat. Setelah keluar dan masuk kembali, sesi selesai muncul di Riwayat. |
| Koneksi API gagal | Respons 503 disimulasikan pada browser. Tombol Coba lagi mengambil data kembali dan menampilkan empat lokasi simulasi. |
| Memilih daerah tanpa data | Memilih Palembang mengosongkan daftar tempat. Atur ulang pencarian mengembalikan hasil. Katalog editorial tetap bisa memuat hidangan dari luar Yogyakarta. |
| Mencari dari katalog | Filter Minuman menghasilkan keadaan kosong. Setelah filter diatur ulang, Gudeg dapat dibuka dan tindakan Lihat di peta mengarahkan pengguna ke hasil yang sesuai. |

## Pemeriksaan data ekstrem dan aksesibilitas

Sakelar pengujian tersedia di Profil pada versi pengembangan. Nama, lokasi, harga, foto, dan ketersediaan berasal dari objek direktori yang sama dengan data API. Nama restoran dalam kontrak katalog berupa string tanpa batas panjang eksplisit. Koordinat dan harga minimum bisa tidak tersedia pada fixture uji. Antarmuka membedakan harga nol dari harga yang belum tersedia.

| Kasus | Bukti atau dampak | Keputusan desain |
| --- | --- | --- |
| Nama panjang dengan diakritik, aksara Han, emoji, harga Rp12.345.678 dan Rp0 | Pada lebar 320, nama panjang berpindah baris. Nominal tetap terlihat. Tidak ada luapan horizontal dokumen. | Pertahankan pembungkusan nama dan ukuran ikon tetap pada baris tempat. |
| 0, 1, dan 1.000 hasil | Jumlah hasil sesuai data di layar 390 dan 768. Daftar memakai FlatList. | Pada katalog besar, jumlah pin yang terlihat bisa berbeda dari jumlah hasil karena batas 100 titik native dan 30 pada skema web. Sebelum memakai katalog nasional, kelompokkan semua titik berdasarkan wilayah pandang. Lihat src/atlas/Discover.js bagian MapPanel. |
| Browser 320 px dengan pembesaran 200% | Lebar dokumen tetap 320 px, tetapi label lima tab terpotong menjadi Je…, Ka…, dan seterusnya. Ikon masih tampil. | Prioritaskan alternatif navigasi dengan label penuh pada lebar efektif yang sangat sempit. Periksa juga penskalaan font aksesibilitas di perangkat Android. Lihat src/atlas/AtlasApp.js bagian Main. |
| Foto, kalori, status jam buka | Gambar hidangan tersedia untuk pilihan editorial. Komponen memakai ilustrasi peta jika foto kosong. Data gizi kosong muncul sebagai keterangan. API direktori memberikan jam sebagai teks. | Tampilkan jadwal yang diberikan pengelola. Filter buka sekarang membutuhkan data jam terstruktur dan zona waktu. |

Kontras teks utama di atas krem adalah 15,13:1. Teks sekunder di atas krem mencapai 6,01:1. Teks putih pada tombol merah bata mencapai 6,28:1. Tinggi minimum tombol utama dan chip adalah 48. Daftar sumber gambar dapat dijangkau dari Profil.

## Keadaan dan pemulihan

| Pemicu | Yang dilihat pengguna | Tindakan berikutnya |
| --- | --- | --- |
| Katalog sedang dimuat | Indikator aktivitas dan teks Memuat tempat | Daftar diganti setelah API merespons. |
| Jawaban 200 dengan hasil kosong | Jumlah nol dan pesan tentang pilihan pencarian | Atur ulang pencarian dan daerah. |
| Permintaan katalog gagal atau habis waktu | Keterangan jaringan atau server dan Coba lagi | Ulangi permintaan. |
| Sesi pengguna kedaluwarsa | Akun kembali menjadi tamu dan permintaan masuk tersedia | Masuk untuk mengambil kembali riwayat server. |
| Pengguna menandai kunjungan | Tombol terkunci saat menyimpan dan daftar kunjungan dimuat kembali | Titik berikutnya muncul setelah konfirmasi API. |
| Pengguna hendak membatalkan sesi | Pertanyaan konfirmasi dan pilihan melanjutkan perjalanan | Hanya pilihan akhiri yang mengubah status di API. |
| Izin lokasi ditolak | Daftar tetap tersedia dan pesan menawarkan pemilihan daerah | Pilih kota atau ubah izin dari Profil. |
| AmbatuStrong atau AmbatuNourish belum terhubung | Status belum terhubung dan isian target manual | Pengguna dapat menjelajah menu dan mencatat kunjungan. |

## Catatan transisi

Dua saran berikut merupakan hasil peninjauan. Keduanya masih berupa usulan.

| Lokasi | Frekuensi dan tujuan | Usulan |
| --- | --- | --- |
| Daftar di bawah peta, src/atlas/Discover.js | Sesekali saat membuka daftar. Memperjelas hubungan antara peta dan daftar. | Ikuti gerakan jari, lalu tempelkan panel ke posisi terdekat dengan translateY 180 ms dan easing (0.23, 1, 0.32, 1). Saat gerakan dikurangi, pindah posisi langsung. |
| Konfirmasi pembatalan di src/atlas/Trips.js | Jarang. Memperjelas bahwa pengguna masih bisa kembali ke sesi aktif. | Munculkan pesan dengan opacity selama 120 ms. Saat gerakan dikurangi, langsung tampilkan pilihan. |

Teks hasil pencarian, nominal, dan jumlah kunjungan sebaiknya langsung diperbarui agar mudah dibaca berulang. Perpindahan lima tab juga sering dilakukan dan tidak memerlukan animasi tambahan.

## Uji dengan peserta

Panduan moderator untuk dua alur pilihan pengguna ada di [kanvas Figma](https://www.figma.com/design/1jQNMSnw3JPbQ0o3meAFrS/AmbatuEat?node-id=3-286). Panduan mencakup tujuan peserta, pertanyaan netral, tanda berhasil, dan cara mencatat bantuan moderator. Uji otomatis di atas belum melibatkan peserta.
