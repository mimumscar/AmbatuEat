# AmbatuEat

Microservice wisata kuliner jalan kaki untuk Tugas 2 TST. Paket ini menyediakan katalog makanan, jalur dan versi terbit, sesi perjalanan, autentikasi, serta API key mitra. Layanan inti berjalan di STB ARM64 dengan Docker. Aplikasi web/mobile dan integrasi Move Tracker serta Food Tracker merupakan tahap berikutnya dan ditempatkan di luar STB.

Mulai dari **PANDUAN_WINDOWS_STB.md** dan isi **UNTUK_ASISTEN.md** untuk koordinasi tunnel aaPanel serta API port 80. Asisten menangani login Cloudflare dan pengaturan hostname; token diterima secara privat. File README.pdf berisi dokumentasi arsitektur, endpoint, akses, contoh permintaan, dan daftar pengumpulan. Nilai domain, URL repositori, dan identitas kelompok harus diisi sesuai milik kelompok sebelum dikumpulkan.

## Struktur

- app/main.py: backend FastAPI, aturan domain, SQLite, data demonstrasi.
- Dockerfile dan compose.yaml: core, gateway, tunnel, batas sumber daya, volume database.
- nginx.conf: gateway dan pembatasan permintaan.
- scripts/setup_env.py: membuat rahasia acak tanpa menimpa konfigurasi.
- scripts/smoke.py: uji akses melalui HTTP/HTTPS.
- scripts/backup.py: backup SQLite menggunakan API backup, aman saat database aktif.
- tests/test_api.py: otorisasi, aturan sesi, idempotensi kunjungan, versi jalur, dan gizi kosong.
- openapi.json: kontrak hasil ekspor aplikasi; setelah deployment tersedia juga di /openapi.json.

## Alur domain

Pengelola masuk, menambahkan makanan, membuat draf jalur dengan minimal dua titik berbeda, lalu menerbitkannya. Publikasi membuat snapshot baru yang tidak diubah. Pengguna demo memulai perjalanan terhadap version_id tertentu, menandai kunjungan, dan menyelesaikan sesi setelah semua titik dikunjungi. Jika berhenti lebih awal, status yang tersedia pada versi ini adalah cancelled. Data demo tidak mewakili pedagang atau jalur berjalan nyata. Geometri belum terverifikasi dan tidak boleh diklaim sebagai rute navigasi siap pakai.

## Autentikasi

POST /api/v1/auth/login menerima JSON username dan password. Akun awal admin dan demo dibuat dari .env pada database baru. Respons access_token merupakan token acak berumur satu jam, bukan JWT; hanya hash token disimpan di database. Header pengguna adalah Authorization: Bearer TOKEN. POST /api/v1/auth/logout mencabut token.

Mitra memakai X-API-Key dari MOVE_API_KEY atau FOOD_API_KEY. Kunci hanya dapat membaca katalog dan jalur; tidak dapat membuka sesi pengguna. Kunci berbeda untuk tiap kelompok. Mengubah nilai kunci di .env lalu membuat ulang kontainer core akan mencabut kunci lama. Mengubah ADMIN_PASSWORD atau DEMO_PASSWORD tidak mengubah akun yang sudah ada pada volume; gunakan proses administrasi terkontrol, jangan hapus volume untuk mereset akun berisi data penting.

## Endpoint

| Metode | Path | Akses |
| --- | --- | --- |
| GET | /api/health | Terbuka untuk pemeriksaan |
| POST | /api/v1/auth/login | Kredensial akun |
| POST | /api/v1/auth/logout | Pengguna |
| GET | /api/v1/walking-trails?area=&limit=20 | Kunci mitra atau pengguna |
| GET | /api/v1/walking-trails/{id} | Kunci mitra atau pengguna |
| GET | /api/v1/regional-foods?q= | Kunci mitra atau pengguna |
| GET | /api/v1/regional-foods/{id} | Kunci mitra atau pengguna |
| POST | /api/v1/admin/regional-foods | Admin |
| POST | /api/v1/admin/trails | Admin |
| PUT | /api/v1/admin/trails/{id}/draft | Admin |
| POST | /api/v1/admin/trails/{id}/publish | Admin |
| POST | /api/v1/journeys | Pengguna |
| GET | /api/v1/journeys | Pengguna, hanya riwayat sendiri |
| GET | /api/v1/journeys/{id} | Pemilik |
| PUT | /api/v1/journeys/{id}/visits/{stop_id} | Pemilik |
| PATCH | /api/v1/journeys/{id} | Pemilik |
| GET | /docs dan /openapi.json | Dokumentasi terbuka |

Respons data memakai {"data": ...}. Galat aplikasi memakai {"detail": "pesan"}; galat validasi FastAPI memakai detail berupa daftar. Status 401 berarti autentikasi gagal, 403 akses ditolak, 404 tidak ditemukan, 409 konflik status, 422 validasi gagal, dan 429 pembatasan gateway. Detail sesi akun lain disembunyikan dengan 404. Pembatasan gateway bersifat global 10 permintaan/detik, burst 20; login 5/menit, burst 5. Pembatasan per mitra dapat ditambahkan setelah kebutuhan kelas disepakati.

## Contoh PowerShell di laptop

Contoh memakai port forward SSH laptop 8080 menuju port 80 STB. Gateway memakai 127.0.0.1:80; bila port itu ditempati web server aaPanel, ikuti kesepakatan proxy pada UNTUK_ASISTEN.md.

```powershell
$base = 'http://127.0.0.1:8080'
Invoke-RestMethod "$base/api/health"
$login = @{username='demo';password='ISI_DEMO_PASSWORD'} | ConvertTo-Json
$session = Invoke-RestMethod "$base/api/v1/auth/login" -Method Post -ContentType 'application/json' -Body $login
$headers = @{Authorization="Bearer $($session.access_token)"}
Invoke-RestMethod "$base/api/v1/walking-trails" -Headers $headers
$body = @{version_id='trail-demo-v1'} | ConvertTo-Json
$journey = Invoke-RestMethod "$base/api/v1/journeys" -Method Post -Headers $headers -ContentType 'application/json' -Body $body
$id = $journey.data.id
Invoke-RestMethod "$base/api/v1/journeys/$id/visits/stop-1" -Method Put -Headers $headers
Invoke-RestMethod "$base/api/v1/journeys/$id/visits/stop-2" -Method Put -Headers $headers
Invoke-RestMethod "$base/api/v1/journeys/$id" -Method Patch -Headers $headers -ContentType 'application/json' -Body '{"status":"completed"}'
```

Ganti base menjadi URL HTTPS kelompok setelah tunnel aktif. Kunci mitra dibagikan secara pribadi kepada kelompok penerima, bukan ditulis pada README atau Registry. Akun demo dan kata sandinya disampaikan melalui kanal pengumpulan yang sesuai.

## Informasi pengumpulan yang harus diisi

Nama kedua anggota dan NIM: [ISI]. Kelas/kelompok: [ISI]. Domain: [ISI]. URL repositori: [ISI]. URL microservice HTTPS: [ISI]. Dokumentasi publik: [URL]/docs. Kontak akses API: [ISI]. Akun uji: demo, kata sandi dibagikan terpisah. Bukti deployment: tangkapan docker compose ps, docker stats --no-stream, health HTTPS, dan panggilan endpoint terautentikasi. Pengisian dan verifikasi ini dilakukan setelah STB berjalan.

## Batas versi Tugas 2

Tidak ada koneksi ke dua mitra pada tahap ini. Tidak ada geometri terverifikasi, pengukuran GPS, atau angka gizi yang dibuat-buat. Mutasi katalog awal tersedia melalui penambahan makanan dan pembuatan/pembaruan jalur; panel admin dan pengeditan makanan belum termasuk. Versi langsung FastAPI dan Uvicorn dipatok; requirements-tested.txt mencatat lingkungan uji Python 3.12 Windows. Setelah build ARM64, simpan pip freeze dan digest image sebagai bukti versi STB. Tes otomatis tidak membuktikan bahwa STB atau tunnel sudah berjalan.
