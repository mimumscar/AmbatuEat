const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs=require('node:fs');const path=require('node:path');
const out=path.resolve(__dirname, '../../outputs/aero-qa');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true,channel:'msedge'});
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
 const errors=[],checks=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 const button=n=>page.getByRole('button',{name:n,exact:true});
 const text=n=>page.getByText(n,{exact:true});
 const tab=async n=>{await page.getByText(n,{exact:true}).last().click();};
 const snap=async n=>page.screenshot({path:path.join(out,n+'.png')});
 const visit=async(data='Demo data',state='Ready')=>{await page.goto(`http://127.0.0.1:8082/?data=${encodeURIComponent(data)}&state=${state}`,{waitUntil:'domcontentloaded',timeout:60000});await text('Tempat untuk disinggahi').waitFor({timeout:60000});await page.waitForTimeout(600);};
 try {
 await visit();
 await page.getByRole('textbox',{name:'Cari nama atau alamat tempat'}).fill('Gudeg');
 await button('Lihat Dapur Gudeg Selatan').waitFor();
 await button('Lihat Dapur Gudeg Selatan').click();
 await text('Gudeg porsi contoh').waitFor();
 await button('Simpan tempat ini').click();await button('Hapus dari simpanan').waitFor();
 await snap('detail-390');checks.push('search by name, detail with menus, save feedback');
 await text('Data gizi belum tersedia').first().scrollIntoViewIfNeeded();await snap('menu-390');
 await button('Kembali').click();await tab('Simpanan');await button('Lihat Dapur Gudeg Selatan').waitFor();
 await button('Lihat Dapur Gudeg Selatan').click();await button('Hapus dari simpanan').click();await button('Kembali').click();
 await text('Tempat pilihanmu, nanti di sini').waitFor();checks.push('saved list and remove to empty');
 await tab('Jelajah');await button('Hapus pencarian').click();
 await page.getByRole('textbox',{name:'Cari nama atau alamat tempat'}).fill('Tidak ada tempat seperti ini');await text('Belum ada yang cocok').waitFor();
 await button('Hapus pencarian').last().click();await button('Lihat Angkringan Barat').waitFor();checks.push('filtered empty and reset');
 await tab('Perjalanan');await button('Lihat urutan perjalanan').click();await button('Mulai sesi kunjungan').click();await text('0 dari 3 titik dikunjungi').waitFor();
 await button('Saya sudah singgah').click();await text('1 dari 3 titik dikunjungi').waitFor();await button('Akhiri sesi').click();await button('Lanjutkan sesi').click();
 await button('Kembali').click();await button('Lanjutkan sesi kunjungan').click();await text('1 dari 3 titik dikunjungi').waitFor();
 await button('Saya sudah singgah').click();await button('Saya sudah singgah').click();await text('Semua persinggahan tercatat.').waitFor();await snap('trip-complete-390');
 await button('Selesaikan sesi').click();await button('Akhiri dan kembali').click();await button('Lihat urutan perjalanan').waitFor();checks.push('route preview, versioned session, ordered check-ins, cancel end, resume, completion, end');
 await tab('Ruang saya');await button('Tentang AmbatuMove').click();await text('Integrasi belum tersedia. Aplikasi belum meminta atau mengirim data akun ke layanan ini.').waitFor();await button('Tutup').click();
 await button('Tentang Ambanourish').click();await button('Tutup').click();checks.push('both partner explanation sheets');
 await button('Worst case').click();await button('Lihat hasil pengujian').click();await button('Lihat Rumah Makan Keluarga Wiśniewska-Kowalczyk dan Dapur Nusantara Yogyakarta').waitFor();checks.push('dev switch at real data boundary');
 const layouts=[];
 for(const width of [320,390,768]){
   await page.setViewportSize({width,height:844});await visit('Worst case');
   await button('Lihat Rumah Makan Keluarga Wiśniewska-Kowalczyk dan Dapur Nusantara Yogyakarta').scrollIntoViewIfNeeded();
   await snap('worst-'+width);
   layouts.push({width,overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)});
 }
 await page.setViewportSize({width:320,height:844});await visit('Worst case');
 await page.evaluate(()=>{for(const el of document.querySelectorAll('[dir="auto"]')){const s=getComputedStyle(el);if(s.fontFamily.toLowerCase().includes('material'))continue;el.style.fontSize=parseFloat(s.fontSize)*2+'px';el.style.lineHeight=parseFloat(s.lineHeight)*2+'px';}});
 await button('Lihat Rumah Makan Keluarga Wiśniewska-Kowalczyk dan Dapur Nusantara Yogyakarta').scrollIntoViewIfNeeded();await snap('worst-320-text200');layouts.push({width:320,text:'200% web simulation',overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)});
 await page.setViewportSize({width:390,height:844});await visit('Empty');await text('Belum ada tempat makan').waitFor();await snap('empty');
 await visit('One');await text('1 dari 1 tempat · Informasi harga mengikuti data tempat.').waitFor();
 await visit('1,000 rows');await button('Muat tempat lainnya').click();await text('40 dari 1000 tempat · Informasi harga mengikuti data tempat.').waitFor();checks.push('empty, one, 1000 catalog with 20-item pages');
 for(const scenario of ['Loading','Offline','Timeout','400','401','403','404','429']){
   await visit('Demo data',scenario);
   if(scenario==='Loading')await text('Menyiapkan tempat makan').waitFor();
   else {await text(scenario==='404'?'Tempat tidak ditemukan':'Data belum dapat dimuat').waitFor();if(scenario==='429')await button('Coba lagi').waitFor({timeout:8000});await button('Coba lagi').click();await button('Lihat Angkringan Barat').waitFor();}
 }
 checks.push('loading, offline, timeout, 400/401/403/404/429, retry success and rate delay');
 await page.emulateMedia({reducedMotion:'reduce'});await visit();await button('Lihat jalur kuliner').click();await button('Lihat urutan perjalanan').waitFor();checks.push('reduced-motion navigation');
 const result={checks,layouts,errors};fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});


