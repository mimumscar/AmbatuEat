import argparse,json,urllib.request,urllib.error

p=argparse.ArgumentParser();p.add_argument('base');p.add_argument('--env',default='.env');args=p.parse_args()
env=dict(line.strip().split('=',1) for line in open(args.env,encoding='utf-8') if '=' in line and not line.startswith('#'))
def call(path,headers=None,body=None,method=None):
    req=urllib.request.Request(args.base.rstrip('/')+path,data=json.dumps(body).encode() if body is not None else None,headers={'Content-Type':'application/json',**(headers or {})},method=method)
    with urllib.request.urlopen(req,timeout=15) as r:return json.load(r)
assert call('/api/health')['status']=='ok';print('PASS health')
for name in ['MOVE','FOOD']:
    assert 'data' in call('/api/v1/walking-trails',{'X-API-Key':env[name+'_API_KEY']})
    print('PASS kunci mitra',name)
t=call('/api/v1/auth/login',body={'username':'demo','password':env['DEMO_PASSWORD']})['access_token']
h={'Authorization':'Bearer '+t}
assert 'data' in call('/api/v1/journeys',h)
call('/api/v1/auth/logout',h,method='POST');print('PASS login, riwayat, logout')
try:call('/api/v1/walking-trails')
except urllib.error.HTTPError as e:
    assert e.code==401;print('PASS akses tanpa kunci ditolak')
else:raise AssertionError('Endpoint katalog terbuka tanpa autentikasi')
