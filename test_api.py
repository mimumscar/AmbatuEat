import os,tempfile,unittest
from pathlib import Path
os.environ.update(ADMIN_PASSWORD='admin-password-uji-1234',DEMO_PASSWORD='demo-password-uji-1234',MOVE_API_KEY='move-key-uji-12345678901234567890',FOOD_API_KEY='food-key-uji-12345678901234567890')
from fastapi.testclient import TestClient
from app import main

class DomainTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();main.DB=str(Path(self.temp.name)/'test.db')
        self.client=TestClient(main.app);self.client.__enter__()
        def login(name):
            token=self.client.post('/api/v1/auth/login',json={'username':name,'password':os.environ['ADMIN_PASSWORD' if name=='admin' else 'DEMO_PASSWORD']}).json()['access_token']
            return {'Authorization':'Bearer '+token}
        self.admin=login('admin');self.demo=login('demo')
    def tearDown(self):self.client.__exit__(None,None,None);self.temp.cleanup()
    def test_journey_rules_and_ownership(self):
        jid=self.client.post('/api/v1/journeys',headers=self.demo,json={'version_id':'trail-demo-v1'}).json()['data']['id']
        path='/api/v1/journeys/'+jid
        self.assertEqual(self.client.get(path,headers=self.admin).status_code,404)
        self.assertEqual(self.client.patch(path,headers=self.demo,json={'status':'completed'}).status_code,422)
        self.assertEqual(self.client.put(path+'/visits/wrong',headers=self.demo).status_code,422)
        for s in ['stop-1','stop-1','stop-2']:self.assertEqual(self.client.put(path+'/visits/'+s,headers=self.demo).status_code,200)
        self.assertEqual(len(self.client.get(path,headers=self.demo).json()['data']['visits']),2)
        self.assertEqual(self.client.patch(path,headers=self.demo,json={'status':'completed'}).status_code,200)
        self.assertEqual(self.client.put(path+'/visits/stop-1',headers=self.demo).status_code,409)
    def test_publish_versions_and_roles(self):
        b={'title':'Jalur uji','area':'Bandung','distance_m':500,'stops':[{'id':'a','place_name':'A','latitude':-6,'longitude':107},{'id':'b','place_name':'B','latitude':-6.1,'longitude':107.1}]}
        p='/api/v1/admin/trails'
        self.assertEqual(self.client.post(p,json=b,headers=self.demo).status_code,403)
        tid=self.client.post(p,json=b,headers=self.admin).json()['data']['id']
        v1=self.client.post(p+'/'+tid+'/publish',headers=self.admin).json()['data']
        b['title']='Judul baru';self.client.put(p+'/'+tid+'/draft',headers=self.admin,json=b)
        v2=self.client.post(p+'/'+tid+'/publish',headers=self.admin).json()['data']
        self.assertNotEqual(v1['version_id'],v2['version_id'])
        with main.db() as c:self.assertEqual(__import__('json').loads(c.execute('SELECT body FROM versions WHERE id=?',(v1['version_id'],)).fetchone()['body'])['title'],'Jalur uji')
        b['stops'][1]=b['stops'][0]
        self.assertEqual(self.client.post(p,json=b,headers=self.admin).status_code,422)
    def test_partner_scope_and_unknown_nutrition(self):
        h={'X-API-Key':os.environ['FOOD_API_KEY']}
        self.assertEqual(self.client.get('/api/v1/regional-foods',headers=h).status_code,200)
        self.assertIsNone(self.client.get('/api/v1/regional-foods',headers=h).json()['data'][0]['variants'][0]['nutrition'])
        self.assertEqual(self.client.get('/api/v1/journeys',headers=h).status_code,401)
        self.assertEqual(self.client.get('/api/v1/walking-trails').status_code,401)
        self.assertEqual(self.client.post('/api/v1/auth/login',json={'username':'demo','password':'salah'}).status_code,401)
        self.client.post('/api/v1/auth/logout',headers=self.demo)
        self.assertEqual(self.client.get('/api/v1/journeys',headers=self.demo).status_code,401)

if __name__=='__main__':unittest.main()
