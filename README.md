# AmbatuEat

AmbatuEat menyediakan layanan wisata kuliner jalan kaki. Pengguna dapat membaca katalog makanan daerah, memilih jalur, memulai perjalanan, dan menandai tempat yang dikunjungi. Pengelola menambahkan makanan, menyusun draf jalur, lalu menerbitkan versi jalur yang tetap tersimpan untuk riwayat perjalanan.

## Akses layanan

- Base API: https://pawpaw.stei.fun/api/v1
- Pemeriksaan layanan: https://pawpaw.stei.fun/api/health
- Dokumentasi interaktif: https://pawpaw.stei.fun/docs
- Kontrak OpenAPI: https://pawpaw.stei.fun/openapi.json

Path /api sendiri tidak menyediakan halaman indeks. Gunakan /api/health atau /docs untuk pemeriksaan. Ketersediaan layanan mengikuti kondisi jaringan dan STB.

## Arsitektur deployment

Permintaan HTTPS diteruskan oleh Cloudflare Tunnel ke http://127.0.0.1:80 pada STB. Port tersebut dipetakan ke gateway Nginx Docker, kemudian gateway meneruskan permintaan ke core:8000. FastAPI menjalankan aturan domain dan mengakses SQLite pada volume database. Backend tidak membuka port 8000 langsung pada host. Pada deployment yang dilaporkan, cloudflared berjalan sebagai service STB dan dikelola melalui token dari asisten; kontainer tunnel opsional tidak dijalankan bersamaan.

STB memakai arsitektur aarch64. Core dibatasi memori 256 MB dan CPU 0,5; gateway 64 MB dan CPU 0,25 melalui Compose. Angka ini merupakan konfigurasi batas sumber daya, bukan hasil pengukuran pemakaian. Screenshot yang tersedia memperlihatkan core healthy dan gateway aktif pada 127.0.0.1:80.

## Menjalankan layanan

```sh
python3 scripts/setup_env.py
chmod 600 .env
docker compose up -d --build core gateway
curl -f http://127.0.0.1/api/health
python3 scripts/smoke.py http://127.0.0.1
```

Perintah setup membuat .env acak ketika berkas belum ada. Port 80 harus tersedia untuk gateway. Pada deployment ini, Nginx sistem telah dipindah ke 8080 dan Nginx situs aaPanel ke 8081. Penyesuaian itu spesifik STB yang digunakan; pada mesin lain periksa pemakai port sebelum mengubah layanan. Akses Cloudflare diatur asisten. Gunakan service cloudflared yang telah dipasang, tanpa menjalankan profil public Compose tambahan.

## Autentikasi dan cara meminta akses

Login melalui POST /api/v1/auth/login dengan JSON username dan password. Akun demo disediakan untuk pengujian dan kredensialnya diberikan secara privat oleh pemilik proyek. Respons access_token merupakan token Bearer acak dengan masa berlaku satu jam. Isi token saja pada HTTPBearer di tombol Authorize Swagger. POST /api/v1/auth/logout mencabut token.

Kelompok mitra meminta API key kepada pemilik proyek. Kunci Move Tracker dan Food Tracker dibedakan, lalu dikirim melalui header X-API-Key. Kunci mitra hanya dapat membaca katalog dan jalur. Riwayat perjalanan memerlukan token pengguna pemiliknya. Kata sandi, API key, dan token tunnel tidak dicantumkan pada repositori publik.

## Endpoint

| Metode | Path | Akses |
| --- | --- | --- |
| GET | /api/health | Terbuka |
| POST | /api/v1/auth/login | Kredensial akun |
| POST | /api/v1/auth/logout | Pengguna |
| GET | /api/v1/walking-trails | Pengguna atau mitra |
| GET | /api/v1/walking-trails/{id} | Pengguna atau mitra |
| GET | /api/v1/regional-foods | Pengguna atau mitra |
| GET | /api/v1/regional-foods/{id} | Pengguna atau mitra |
| POST | /api/v1/admin/regional-foods | Admin |
| POST | /api/v1/admin/trails | Admin |
| PUT | /api/v1/admin/trails/{id}/draft | Admin |
| POST | /api/v1/admin/trails/{id}/publish | Admin |
| POST | /api/v1/journeys | Pengguna |
| GET | /api/v1/journeys | Pengguna |
| GET | /api/v1/journeys/{id} | Pemilik |
| PUT | /api/v1/journeys/{id}/visits/{stop_id} | Pemilik |
| PATCH | /api/v1/journeys/{id} | Pemilik |

Pencarian jalur menerima area dan limit 1 sampai 100. Pencarian makanan menerima q. Galat menggunakan detail berupa pesan atau daftar validasi. Status 401 untuk autentikasi gagal, 403 akses ditolak, 404 data tidak ditemukan, 409 konflik status sesi, 422 validasi, dan 429 pembatasan gateway. Pembatasan global gateway adalah 10 permintaan per detik dengan burst 20, serta login 5 per menit dengan burst 5.

## Contoh permintaan PowerShell

```powershell
$base = 'https://pawpaw.stei.fun'
Invoke-RestMethod "$base/api/health"
$body = @{username='demo';password='KATA_SANDI_DEMO'} | ConvertTo-Json
$login = Invoke-RestMethod "$base/api/v1/auth/login" -Method Post -ContentType 'application/json' -Body $body
$h = @{Authorization="Bearer $($login.access_token)"}
Invoke-RestMethod "$base/api/v1/walking-trails" -Headers $h
```

Ganti KATA_SANDI_DEMO dengan kredensial yang diperoleh secara privat. Untuk mitra, gunakan header X-API-Key sebagai pengganti Bearer saat membaca katalog. Parameter dan contoh body lengkap tersedia pada /docs serta openapi.json.

## Data dan pengujian

Data awal berisi jalur dan makanan simulasi. route_quality bernilai unverified dan geometry null; jalur belum ditawarkan sebagai rute navigasi terverifikasi. Gizi yang belum tersedia bernilai null. Pengelola hanya menerbitkan jalur dengan sedikitnya dua titik berbeda. Versi yang sudah terbit tidak diubah ketika draf diperbarui. Sesi baru dapat selesai setelah seluruh titik ditandai; pembatalan tersedia jika perjalanan dihentikan lebih awal.

```sh
python -m pip install -r requirements-test.txt
python -m unittest discover -s tests -v
docker compose exec core python scripts/backup.py
```

Tiga tes otomatis sebelumnya lulus pada Python 3.12 Windows: aturan sesi dan kepemilikan, versi jalur dan hak admin, serta cakupan akses mitra dan logout. Bukti screenshot STB terpisah tersedia di docs/evidence. Screenshot itu belum menunjukkan pengujian login, persistensi setelah restart, atau hasil docker stats.

## Cakupan dokumentasi

README.pdf memuat dokumentasi backend beserta dua screenshot terpilih. Screenshot aplikasi pengguna, navigasi, login pada aplikasi, dan pemanggilan API dari aplikasi belum tersedia dalam bukti yang dikompilasi. Swagger merupakan dokumentasi backend. Pengumpulan yang meminta bukti aplikasi mobile perlu dilengkapi dengan kode aplikasi dan screenshot alur pengguna yang benar-benar berjalan. Integrasi Move Tracker dan Food Tracker masih berupa rencana kerja sama.
