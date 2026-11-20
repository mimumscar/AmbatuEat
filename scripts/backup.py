import sqlite3
from datetime import datetime, timezone
from pathlib import Path
import os

directory=Path('/data/backups');directory.mkdir(exist_ok=True)
target=directory / (datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')+'.db')
with sqlite3.connect(os.getenv('DATABASE_PATH','/data/ambatueat.db')) as source:
    with sqlite3.connect(target) as dest: source.backup(dest)
print(target)
