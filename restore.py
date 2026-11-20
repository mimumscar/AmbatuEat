import argparse,sqlite3,os
from pathlib import Path
from datetime import datetime,timezone

p=argparse.ArgumentParser(description='Pulihkan backup saat core sudah dihentikan.')
p.add_argument('filename',help='Nama berkas di /data/backups, tanpa direktori')
p.add_argument('--confirm-stopped',action='store_true')
a=p.parse_args()
if not a.confirm_stopped:raise SystemExit('Hentikan core dan gateway dahulu, lalu tambahkan --confirm-stopped.')
if Path(a.filename).name!=a.filename:raise SystemExit('Gunakan nama berkas saja.')
source=Path('/data/backups')/a.filename
if not source.is_file():raise SystemExit('Backup tidak ditemukan.')
with sqlite3.connect(f'file:{source}?mode=ro',uri=True) as s:
    if s.execute('PRAGMA integrity_check').fetchone()[0]!='ok':raise SystemExit('Integritas backup gagal.')
    if not s.execute("SELECT 1 FROM sqlite_master WHERE name='journeys'").fetchone():raise SystemExit('Backup bukan database AmbatuEat.')
    target=Path(os.getenv('DATABASE_PATH','/data/ambatueat.db'))
    with sqlite3.connect(target) as dest:
        before=Path('/data/backups')/('before-restore-'+datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')+'.db')
        with sqlite3.connect(before) as saved:dest.backup(saved)
        s.backup(dest)
print('Pemulihan selesai. Jalankan core dan gateway lalu periksa health serta riwayat.')
