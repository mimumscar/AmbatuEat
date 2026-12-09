# Pegangan Person B: AmbatuEat API 0.1.0

Status: kontrak awal untuk ditinjau bersama A. Belum menjadi kesepakatan final dengan B. Endpoint login dan sesi belum tersedia.

## Yang bisa mulai dibuat

| Layar/interaksi | API | Contoh offline |
|---|---|---|
| Daftar/peta restoran | `GET /api/restaurants` | `examples/restaurants.json` |
| Pencarian nama/alamat | `GET /api/restaurants?q=Gudeg` | Bentuk respons sama dengan daftar |
| Pencarian terdekat | `GET /api/restaurants?latitude=...&longitude=...&radius_km=5` | Tambahkan `distance_km` hanya bila ada koordinat |
| Detail restoran dan menu | `GET /api/restaurants/{id}` | `examples/restaurant-detail.json` |
| Menu saja | `GET /api/restaurants/{id}/menus` | `examples/menus.json` |
| Pencarian tanpa hasil | HTTP 200, `data: []` | `examples/empty.json` |
| Restoran tidak ditemukan | HTTP 404 | `examples/error.json` |

Gunakan ID dari API. ID fixture 1-4 bukan daftar ID tetap untuk data nyata. Endpoint daftar mengembalikan `meta` untuk pagination; daftar menu tidak memiliki `meta`. Detail restoran sudah menyertakan menu, sehingga tidak perlu dua panggilan untuk layar yang sama.

## Aturan tampilan data

- Tandai `is_demo: true` sebagai data simulasi. Jangan tampilkan badge terverifikasi jika `is_verified: false`.
- `nutrition: null` ditampilkan sebagai "Data gizi belum tersedia", bukan 0 kalori.
- `photo_url: null` memakai gambar pengganti milik aplikasi.
- `cultural_story: null` berarti cerita belum tersedia. Pertahankan sumber jika kelak diberikan.
- Harga memakai integer rupiah pada `price.amount`, mata uang `IDR`.
- `opening_hours` adalah teks. Jangan menebak status buka/tutup otomatis.
- `distance_km` adalah garis lurus. Jangan menyebutnya jarak berjalan kaki atau mengubahnya menjadi estimasi kalori.
- Jika izin lokasi ditolak, daftar restoran tetap bisa dipakai tanpa parameter koordinat.

## Panggilan dari aplikasi

Simpan base URL dalam satu konfigurasi aplikasi agar mudah diganti. Saat Expo berjalan pada HP, `localhost` berarti HP itu sendiri. A perlu menjalankan server dengan `HOST=0.0.0.0`, lalu B memakai alamat LAN laptop A pada jaringan yang sama; akses jaringan/firewall lokal perlu disesuaikan. Pada Android Emulator standar, host laptop biasanya dapat diakses melalui `10.0.2.2`. Untuk pengujian lintas jaringan, gunakan URL HTTPS publik setelah A men-deploy.

Contoh JavaScript biasa berikut tidak mengubah struktur proyek Expo B:

```javascript
async function getRestaurant(baseUrl, id) {
  const response = await fetch(`${baseUrl}/api/restaurants/${id}`, {
    signal: AbortSignal.timeout(10000),
  });
  const body = await response.json();
  if (!response.ok) {
    throw new Error(body.error?.message ?? 'Tidak dapat mengambil restoran.');
  }
  return body.data;
}
```

Sesuaikan cara timeout dengan runtime aplikasi B. Jangan menambahkan key mitra rahasia ke aplikasi. Mode awal adalah katalog publik; jika A mengaktifkan mode key, sepakati perubahan akses sebelum menguji.

## Kondisi yang perlu ditangani

Loading, sukses, kosong, 400, 401 bila key aktif, 403 saat pengujian browser, 404, 429 dengan Retry-After, timeout, dan jaringan terputus. Tampilkan pesan yang membantu dan tombol coba lagi. Jangan menganggap fetch yang selesai selalu berarti HTTP 200.

## Yang perlu B konfirmasi ke A

1. Layar yang dikerjakan pada M14 dan data yang belum ada pada kontrak ini.
2. Apakah pencarian mencakup nama menu, kisaran harga, atau status buka. Fitur itu belum didukung oleh filter sekarang.
3. Kebutuhan login: kolom form, alur sesi pengguna, dan perilaku saat token kedaluwarsa.
4. Apakah jalur dan sesi diperlukan pada M14 atau setelah direktori dasar siap.
5. Format tampilan harga, cerita budaya, dan informasi lokasi.

Laporkan masalah dengan metode, path, status, `error.request_id`, serta langkah mengulang. Hindari membagikan token/key dalam tangkapan layar. Perubahan nama kolom atau bentuk respons perlu disepakati sebelum A merilis perubahan.
