from pathlib import Path
import secrets

target=Path('.env')
if target.exists():
    raise SystemExit('.env sudah ada. Tidak ditimpa agar kredensial tetap tersimpan.')
values={k:secrets.token_urlsafe(30) for k in ['ADMIN_PASSWORD','DEMO_PASSWORD','MOVE_API_KEY','FOOD_API_KEY']}
values.update(SEED_DEMO='true',DATABASE_PATH='/data/ambatueat.db',TUNNEL_TOKEN='')
target.write_text('\n'.join(f'{k}={v}' for k,v in values.items())+'\n',encoding='utf-8')
try: target.chmod(0o600)
except OSError: pass
print('.env dibuat. Lihat isinya secara lokal; jangan unggah ke GitHub.')
