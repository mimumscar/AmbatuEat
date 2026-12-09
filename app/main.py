import base64
import binascii
import hashlib
import hmac
import json
import os
import re
import secrets
import sqlite3
import time
from contextlib import asynccontextmanager, contextmanager
from pathlib import Path
from typing import Annotated, Literal

from fastapi import Depends, FastAPI, HTTPException, Query, Response
from fastapi.openapi.docs import get_swagger_ui_html
from fastapi.security import APIKeyHeader, HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field, StringConstraints

from .catalog import base_restaurants, router as catalog_router
from .partners import router as partner_router
from .routing import router as routing_router

DB = os.getenv('DATABASE_PATH', 'data/ambatueat.db')
bearer = HTTPBearer(auto_error=False)
api_key = APIKeyHeader(name='X-API-Key', auto_error=False)

@contextmanager
def db():
    conn = sqlite3.connect(DB, timeout=15)
    conn.row_factory = sqlite3.Row
    conn.execute('PRAGMA foreign_keys=ON')
    try:
        with conn:
            yield conn
    finally:
        conn.close()

def fail(code, message):
    raise HTTPException(code, message)

def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()

def password_hash(password, salt):
    return hashlib.pbkdf2_hmac('sha256', password.encode(), salt.encode(), 600000).hex()

def init():
    Path(DB).parent.mkdir(parents=True, exist_ok=True)
    with db() as c:
        c.executescript('''
        PRAGMA journal_mode=WAL;
        CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, name TEXT UNIQUE, salt TEXT, password TEXT, role TEXT);
        CREATE TABLE IF NOT EXISTS tokens(hash TEXT PRIMARY KEY, user_id TEXT REFERENCES users(id), expires REAL);
        CREATE TABLE IF NOT EXISTS foods(id TEXT PRIMARY KEY, body TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS restaurants(id INTEGER PRIMARY KEY, body TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS catalog_photos(id TEXT PRIMARY KEY, jpeg BLOB NOT NULL);
        CREATE TABLE IF NOT EXISTS drafts(id TEXT PRIMARY KEY, body TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS versions(id TEXT PRIMARY KEY, trail_id TEXT, published REAL, body TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS journeys(id TEXT PRIMARY KEY, user_id TEXT REFERENCES users(id), version_id TEXT REFERENCES versions(id), status TEXT, started REAL, finished REAL);
        CREATE TABLE IF NOT EXISTS visits(journey_id TEXT REFERENCES journeys(id), stop_id TEXT, visited REAL, PRIMARY KEY(journey_id,stop_id));
        CREATE TABLE IF NOT EXISTS partner_keys(name TEXT PRIMARY KEY, hash TEXT UNIQUE);
        ''')
        catalog_seed = json.loads(Path(__file__).with_name("dishes.json").read_text(encoding="utf-8"))
        bandung_seed = json.loads(Path(__file__).with_name("bandung-demo.json").read_text(encoding="utf-8"))
        catalog_seed.extend(bandung_seed["dishes"])
        c.executemany("INSERT OR IGNORE INTO foods VALUES(?,?)",
                      ((item["id"], json.dumps(item)) for item in catalog_seed))
        for name, env, role in [('admin','ADMIN_PASSWORD','admin'),('demo','DEMO_PASSWORD','user')]:
            if not c.execute('SELECT 1 FROM users WHERE name=?',(name,)).fetchone():
                password = os.getenv(env, '')
                if len(password) < 12:
                    raise RuntimeError(f'{env} harus diisi minimal 12 karakter. Jalankan scripts/setup_env.py.')
                salt = secrets.token_hex(16)
                c.execute('INSERT INTO users VALUES(?,?,?,?,?)',(name,name,salt,password_hash(password,salt),role))
        for name in ['MOVE','FOOD']:
            key = os.getenv(f'{name}_API_KEY','')
            if len(key) < 24:
                raise RuntimeError(f'{name}_API_KEY harus diisi. Jalankan scripts/setup_env.py.')
            c.execute('INSERT INTO partner_keys VALUES(?,?) ON CONFLICT(name) DO UPDATE SET hash=excluded.hash',(name,digest(key)))
        if os.getenv('SEED_DEMO','true').lower() == 'true':
            for i, name in enumerate(['Makanan demo A','Makanan demo B'],1):
                body = {'id':f'food-demo-{i}','name':name,'region':'Kawasan uji','story':'Data simulasi untuk pengujian API, bukan data pedagang nyata.','variants':[{'id':f'variant-demo-{i}','name':'Porsi contoh','portion_quantity':1,'portion_unit':'porsi','nutrition':None,'nutrition_status':'unavailable','source':'simulasi'}]}
                c.execute('INSERT OR IGNORE INTO foods VALUES(?,?)',(body['id'],json.dumps(body)))
            body={'id':'trail-demo','title':'Jalur demonstrasi AmbatuEat','area':'Kawasan uji','distance_m':1200,'route_quality':'unverified','geometry':None,'stops':[{'id':'stop-1','place_name':'Tempat simulasi A','latitude':-7.80,'longitude':110.36,'food_ids':['food-demo-1']},{'id':'stop-2','place_name':'Tempat simulasi B','latitude':-7.81,'longitude':110.37,'food_ids':['food-demo-2']}]}
            body['version_id']='trail-demo-v1'
            c.execute('INSERT OR IGNORE INTO versions VALUES(?,?,?,?)',(body['version_id'],body['id'],time.time(),json.dumps(body)))
            regional_demo = json.loads(Path(__file__).with_name("trails-demo.json").read_text(encoding="utf-8"))
            for trail in regional_demo:
                c.execute("INSERT OR IGNORE INTO versions VALUES(?,?,?,?)",
                          (trail["version_id"], trail["id"], time.time(), json.dumps(trail)))

@asynccontextmanager
async def lifespan(app):
    init()
    yield

app = FastAPI(title='AmbatuEat API', version='1.0.0', lifespan=lifespan,
    description='Wisata kuliner jalan kaki. Data awal merupakan simulasi. API key mitra untuk katalog; Bearer token untuk sesi pengguna.',
    servers=[{'url':'/'}])

app.include_router(catalog_router)
app.include_router(partner_router)
app.include_router(routing_router)

@app.get('/api/openapi.json', include_in_schema=False)
def api_openapi():
    return app.openapi()

@app.get('/api/docs', include_in_schema=False)
def api_docs():
    return get_swagger_ui_html(openapi_url='/api/openapi.json', title='AmbatuEat API')

def user(credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)]):
    if not credentials: fail(401,'Masuk terlebih dahulu.')
    with db() as c:
        row=c.execute('SELECT users.* FROM tokens JOIN users ON users.id=tokens.user_id WHERE hash=? AND expires>?',(digest(credentials.credentials),time.time())).fetchone()
    if not row: fail(401,'Token tidak berlaku atau sudah kedaluwarsa.')
    return dict(row)

def admin(u=Depends(user)):
    if u['role']!='admin': fail(403,'Hanya pengelola yang dapat mengubah katalog.')
    return u

def reader(key: Annotated[str | None,Depends(api_key)], credentials: Annotated[HTTPAuthorizationCredentials | None,Depends(bearer)]):
    if key:
        with db() as c:
            if c.execute('SELECT 1 FROM partner_keys WHERE hash=?',(digest(key),)).fetchone(): return
        fail(401,'API key tidak berlaku.')
    user(credentials)

class Login(BaseModel):
    username: str = Field(min_length=1,max_length=100)
    password: str = Field(min_length=1,max_length=256)

class Stop(BaseModel):
    id: str = Field(min_length=1,max_length=80)
    place_name: str = Field(min_length=1,max_length=150)
    latitude: float = Field(ge=-90,le=90)
    longitude: float = Field(ge=-180,le=180)
    food_ids: list[str] = Field(default_factory=list,max_length=20)

class Trail(BaseModel):
    title: str = Field(min_length=3,max_length=150)
    area: str = Field(min_length=2,max_length=100)
    distance_m: int = Field(gt=0,le=100000)
    stops: list[Stop] = Field(min_length=2,max_length=30)

class Variant(BaseModel):
    id: str = Field(min_length=1,max_length=80)
    name: str = Field(min_length=1,max_length=100)
    portion_quantity: float = Field(gt=0)
    portion_unit: str = Field(min_length=1,max_length=40)
    nutrition: dict[str,float] | None = None
    source: str = Field(min_length=1,max_length=300)

class Food(BaseModel):
    name: str = Field(min_length=2,max_length=150)
    region: str = Field(min_length=2,max_length=100)
    story: str = Field(min_length=5,max_length=5000)
    variants: list[Variant] = Field(min_length=1,max_length=20)
    group: Literal["Makanan berat", "Jajanan", "Minuman", "Manis"] | None = None
    photo_url: str | None = Field(default=None, max_length=2048, pattern=r"^(https://[^\s/]+/[^\s]+|/api/v1/catalog/photos/[a-f0-9]{32})$")
    photo_jpeg: str | None = Field(default=None, max_length=112000)


PlaceText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=150)]


class Restaurant(BaseModel):
    name: PlaceText
    city: PlaceText
    address: PlaceText
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    food_name: PlaceText
    price: int = Field(ge=0, le=100_000_000)
    photo_jpeg: str | None = Field(default=None, max_length=112000)

class Start(BaseModel):
    version_id: str

class Finish(BaseModel):
    status: str

@app.get('/api/health', tags=['Operasional'])
def health():
    with db() as c: c.execute('SELECT 1')
    return {'status':'ok','service':'AmbatuEat'}

@app.post('/api/v1/auth/register', status_code=201, tags=['Autentikasi'])
def register(body: Login):
    username = body.username.strip()
    if not re.fullmatch(r'[A-Za-z0-9_.-]{3,60}', username) or len(body.password) < 12:
        fail(422, 'Nama pengguna 3–60 karakter dan kata sandi minimal 12 karakter.')
    salt = secrets.token_hex(16)
    hashed = password_hash(body.password, salt)
    try:
        with db() as c:
            c.execute('INSERT INTO users VALUES(?,?,?,?,?)',
                      (secrets.token_hex(12), username, salt, hashed, 'user'))
    except sqlite3.IntegrityError:
        fail(409, 'Nama pengguna sudah dipakai.')
    return {'username': username}


@app.post('/api/v1/auth/login',tags=['Autentikasi'])
def login(body: Login):
    with db() as c:
        row=c.execute('SELECT * FROM users WHERE name=?',(body.username,)).fetchone()
        if not row or not hmac.compare_digest(row['password'],password_hash(body.password,row['salt'])): fail(401,'Nama pengguna atau kata sandi salah.')
        token=secrets.token_urlsafe(32)
        c.execute('DELETE FROM tokens WHERE expires<=?',(time.time(),))
        c.execute('INSERT INTO tokens VALUES(?,?,?)',(digest(token),row['id'],time.time()+3600))
    return {'access_token':token,'token_type':'bearer','expires_in':3600,'role':row['role']}

@app.post('/api/v1/auth/logout',tags=['Autentikasi'])
def logout(credentials=Depends(bearer),u=Depends(user)):
    with db() as c: c.execute('DELETE FROM tokens WHERE hash=?',(digest(credentials.credentials),))
    return {'message':'Sudah keluar.'}

@app.get('/api/v1/walking-trails',dependencies=[Depends(reader)],tags=['Jalur'])
def trails(area: str='',limit: int=Query(default=20,ge=1,le=100)):
    with db() as c:
        rows=c.execute('SELECT body FROM versions ORDER BY published DESC').fetchall()
    latest={}
    for r in rows:
        b=json.loads(r['body']); latest.setdefault(b['id'],b)
    return {'data':[b for b in latest.values() if area.casefold() in b['area'].casefold()][:limit]}

@app.get('/api/v1/walking-trails/{trail_id}',dependencies=[Depends(reader)],tags=['Jalur'])
def trail(trail_id: str):
    with db() as c: r=c.execute('SELECT body FROM versions WHERE trail_id=? ORDER BY published DESC LIMIT 1',(trail_id,)).fetchone()
    if not r: fail(404,'Jalur tidak ditemukan.')
    return {'data':json.loads(r['body'])}

@app.get('/api/v1/regional-foods',dependencies=[Depends(reader)],tags=['Kuliner'])
def foods(q: str=''):
    with db() as c: rows=c.execute('SELECT body FROM foods LIMIT 100').fetchall()
    return {'data':[b for r in rows if not (b:=json.loads(r['body'])).get("hidden")
                    and q.casefold() in b['name'].casefold()]}

@app.get('/api/v1/regional-foods/{food_id}',dependencies=[Depends(reader)],tags=['Kuliner'])
def food(food_id: str):
    with db() as c: r=c.execute('SELECT body FROM foods WHERE id=?',(food_id,)).fetchone()
    if not r: fail(404,'Makanan tidak ditemukan.')
    return {'data':json.loads(r['body'])}

def store_photo(encoded, conn):
    try:
        jpeg = base64.b64decode(encoded, validate=True)
    except (ValueError, binascii.Error):
        fail(422, "Foto tidak bisa dibaca.")
    if not jpeg.startswith(b"\xff\xd8\xff") or not jpeg.endswith(b"\xff\xd9"):
        fail(422, "Gunakan foto JPEG.")
    photo_id = hashlib.sha256(jpeg).hexdigest()[:32]
    conn.execute("INSERT OR IGNORE INTO catalog_photos VALUES (?, ?)", (photo_id, jpeg))
    return "/api/v1/catalog/photos/" + photo_id


@app.get("/api/v1/catalog/photos/{photo_id}", tags=["Kuliner"])
def catalog_photo(photo_id: str):
    with db() as conn:
        row = conn.execute("SELECT jpeg FROM catalog_photos WHERE id=?", (photo_id,)).fetchone()
    if not row:
        fail(404, "Foto tidak ditemukan.")
    return Response(row["jpeg"], media_type="image/jpeg", headers={
        "X-Content-Type-Options": "nosniff", "Cache-Control": "public, max-age=86400",
    })


def food_body(body, conn):
    optional = {field for field in ("group", "photo_url") if getattr(body, field) is None}
    b=body.model_dump(exclude=optional | {"photo_jpeg"})
    if body.photo_jpeg:
        b["photo_url"] = store_photo(body.photo_jpeg, conn)
    for v in b['variants']:
        if v['nutrition'] and any(x<0 for x in v['nutrition'].values()): fail(422,'Nilai gizi tidak boleh negatif.')
        v['nutrition_status']='available' if v['nutrition'] else 'unavailable'
    return b


@app.post('/api/v1/admin/regional-foods',status_code=201,tags=['Pengelola'])
def create_food(body: Food,u=Depends(admin)):
    with db() as c:
        b = food_body(body, c)
        b["id"] = secrets.token_hex(12)
        c.execute('INSERT INTO foods VALUES(?,?)',(b['id'],json.dumps(b)))
    return {'data':b}


@app.put("/api/v1/admin/regional-foods/{food_id}", tags=["Pengelola"])
def update_food(food_id: str, body: Food, _=Depends(admin)):
    with db() as conn:
        conn.execute("BEGIN IMMEDIATE")
        row = conn.execute("SELECT body FROM foods WHERE id=?", (food_id,)).fetchone()
        if not row:
            fail(404, "Hidangan tidak ditemukan.")
        original = json.loads(row["body"])
        if original.get("hidden"):
            fail(404, "Hidangan sudah dihapus dari katalog.")
        updated = {"original_name": original["name"], **original, **food_body(body, conn)}
        conn.execute("UPDATE foods SET body=? WHERE id=?", (json.dumps(updated), food_id))
    return {"data": updated}


@app.delete("/api/v1/admin/regional-foods/{food_id}", tags=["Pengelola"])
def hide_food(food_id: str, _=Depends(admin)):
    with db() as conn:
        conn.execute("BEGIN IMMEDIATE")
        row = conn.execute("SELECT body FROM foods WHERE id=?", (food_id,)).fetchone()
        if not row:
            fail(404, "Hidangan tidak ditemukan.")
        body = dict(json.loads(row["body"]), hidden=True)
        conn.execute("UPDATE foods SET body=? WHERE id=?", (json.dumps(body), food_id))
    return {"data": {"id": food_id, "hidden": True}}


@app.get("/api/v1/catalog/dishes", tags=["Kuliner"])
def app_dishes():
    with db() as conn:
        rows = conn.execute("SELECT body FROM foods ORDER BY (id LIKE 'catalog-%'), rowid").fetchall()
    return {"managed": True, "bandung_seed": True, "data": [
        dish for row in rows if (dish := json.loads(row["body"])).get("group") and not dish.get("hidden")
    ]}


@app.post("/api/v1/admin/restaurants", status_code=201, tags=["Pengelola"])
def create_restaurant(body: Restaurant, _=Depends(admin)):
    base = base_restaurants()
    with db() as conn:
        conn.execute("BEGIN IMMEDIATE")
        last_id = conn.execute("SELECT MAX(id) FROM restaurants").fetchone()[0] or 0
        place_id = max(last_id, max((place["id"] for place in base), default=0), 10000) + 1
        dish = next(
            (item for row in conn.execute("SELECT body FROM foods ORDER BY rowid DESC")
             if (item := json.loads(row["body"]))["name"].casefold() == body.food_name.casefold()),
            None,
        )
        place = {
            "id": place_id, "name": body.name, "city": body.city, "address": body.address,
            "location": {"latitude": body.latitude, "longitude": body.longitude},
            "opening_hours": None, "is_demo": False, "is_verified": False,
            "photo_url": store_photo(body.photo_jpeg, conn) if body.photo_jpeg else None,
            "price_range": {"min": body.price, "max": body.price, "currency": "IDR"},
            "menus": [{
                "id": 1, "name": body.food_name,
                "food": {"name": dish["name"] if dish else body.food_name,
                         "origin_region": dish["region"] if dish else None,
                         "cultural_story": dish["story"] if dish else None},
                "price": {"amount": body.price, "currency": "IDR"},
                "portion": "1 porsi", "nutrition": None,
            }],
        }
        conn.execute("INSERT INTO restaurants VALUES (?, ?)", (place_id, json.dumps(place)))
    return {"data": place}

def validate_trail(b,c):
    ids=[x['id'] for x in b['stops']]
    coords=[(x['latitude'],x['longitude']) for x in b['stops']]
    if len(set(ids))!=len(ids) or len(set(coords))!=len(coords): fail(422,'Titik dan koordinat kunjungan harus berbeda.')
    for s in b['stops']:
        for f in s['food_ids']:
            if not c.execute('SELECT 1 FROM foods WHERE id=?',(f,)).fetchone(): fail(422,'Referensi makanan tidak ditemukan.')

@app.post('/api/v1/admin/trails',status_code=201,tags=['Pengelola'])
def create_trail(body: Trail, publish_now: bool = False, u=Depends(admin)):
    b=body.model_dump(); b['id']=secrets.token_hex(12)
    with db() as c:
        validate_trail(b,c);c.execute('INSERT INTO drafts VALUES(?,?)',(b['id'],json.dumps(b)))
        if publish_now:
            b = publish_version(b, c)
    return {'data':b}

@app.put('/api/v1/admin/trails/{trail_id}/draft',tags=['Pengelola'])
def edit_trail(trail_id: str,body: Trail,u=Depends(admin)):
    b=body.model_dump();b['id']=trail_id
    with db() as c:
        if not c.execute('SELECT 1 FROM drafts WHERE id=?',(trail_id,)).fetchone():fail(404,'Draf tidak ditemukan.')
        validate_trail(b,c);c.execute('UPDATE drafts SET body=? WHERE id=?',(json.dumps(b),trail_id))
    return {'data':b}

@app.post('/api/v1/admin/trails/{trail_id}/publish',status_code=201,tags=['Pengelola'])
def publish(trail_id: str,u=Depends(admin)):
    with db() as c:
        r=c.execute('SELECT body FROM drafts WHERE id=?',(trail_id,)).fetchone()
        if not r:fail(404,'Draf tidak ditemukan.')
        b=json.loads(r['body']);validate_trail(b,c)
        b = publish_version(b, c)
    return {'data':b}


def publish_version(trail, conn):
    published = dict(trail, version_id=secrets.token_hex(12), route_quality='unverified', geometry=None)
    conn.execute('INSERT INTO versions VALUES(?,?,?,?)',
                 (published['version_id'], published['id'], time.time(), json.dumps(published)))
    return published

@app.post('/api/v1/journeys',status_code=201,tags=['Perjalanan'])
def start(body: Start,u=Depends(user)):
    with db() as c:
        if not c.execute('SELECT 1 FROM versions WHERE id=?',(body.version_id,)).fetchone():fail(404,'Versi jalur tidak ditemukan.')
        jid=secrets.token_hex(12);c.execute('INSERT INTO journeys VALUES(?,?,?,?,?,NULL)',(jid,u['id'],body.version_id,'active',time.time()))
    return {'data':{'id':jid,'status':'active'}}

def owned(c,jid,u):
    r=c.execute('SELECT * FROM journeys WHERE id=? AND user_id=?',(jid,u['id'])).fetchone()
    if not r:fail(404,'Perjalanan tidak ditemukan.')
    return dict(r)

@app.get('/api/v1/journeys',tags=['Perjalanan'])
def history(u=Depends(user)):
    with db() as c:
        rows = c.execute('''
            SELECT j.*, v.trail_id, v.body AS trail_body
            FROM journeys AS j JOIN versions AS v ON v.id = j.version_id
            WHERE j.user_id = ? ORDER BY j.started DESC LIMIT 100
        ''', (u['id'],)).fetchall()
    sessions = []
    for row in rows:
        session = dict(row)
        trail_version = json.loads(session.pop('trail_body'))
        session.update(area=trail_version['area'], trail_version=trail_version)
        sessions.append(session)
    return {'data': sessions}

@app.get('/api/v1/journeys/{jid}',tags=['Perjalanan'])
def journey(jid: str,u=Depends(user)):
    with db() as c:
        b=owned(c,jid,u);b['visits']=[dict(x) for x in c.execute('SELECT stop_id,visited FROM visits WHERE journey_id=?',(jid,))]
        b['trail_version']=json.loads(c.execute('SELECT body FROM versions WHERE id=?',(b['version_id'],)).fetchone()['body'])
    return {'data':b}

@app.put('/api/v1/journeys/{jid}/visits/{stop_id}',tags=['Perjalanan'])
def visit(jid: str,stop_id: str,u=Depends(user)):
    with db() as c:
        c.execute('BEGIN IMMEDIATE');b=owned(c,jid,u)
        if b['status']!='active':fail(409,'Perjalanan sudah berakhir.')
        version=json.loads(c.execute('SELECT body FROM versions WHERE id=?',(b['version_id'],)).fetchone()['body'])
        if stop_id not in [s['id'] for s in version['stops']]:fail(422,'Titik tidak termasuk jalur ini.')
        c.execute('INSERT OR IGNORE INTO visits VALUES(?,?,?)',(jid,stop_id,time.time()))
    return {'message':'Kunjungan tercatat.'}

@app.patch('/api/v1/journeys/{jid}',tags=['Perjalanan'])
def finish(jid: str,body: Finish,u=Depends(user)):
    if body.status not in ['completed','cancelled']:fail(422,'Pilih completed atau cancelled.')
    with db() as c:
        c.execute('BEGIN IMMEDIATE');b=owned(c,jid,u)
        if b['status']!='active':fail(409,'Perjalanan sudah berakhir.')
        if body.status=='completed':
            v=json.loads(c.execute('SELECT body FROM versions WHERE id=?',(b['version_id'],)).fetchone()['body'])
            count=c.execute('SELECT count(*) FROM visits WHERE journey_id=?',(jid,)).fetchone()[0]
            if count!=len(v['stops']):fail(422,'Tandai semua titik atau batalkan perjalanan.')
        c.execute('UPDATE journeys SET status=?,finished=? WHERE id=?',(body.status,time.time(),jid))
    return {'data':{'id':jid,'status':body.status}}
