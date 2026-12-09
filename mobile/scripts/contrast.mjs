import { writeFileSync } from 'node:fs';
const luminance = hex => {
  const rgb = hex.replace('#', '').match(/../g).map(x => parseInt(x, 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
};
const pairs = [
 ['Isi pada kaca', '#113C50', '#EAF7FB', 4.5],
 ['Isi sekunder pada kaca', '#456777', '#EAF7FB', 4.5],
 ['Judul pada langit', '#113C50', '#8AD7F0', 4.5],
 ['Tombol pada ujung gradasi paling terang', '#FFFFFF', '#0074A4', 4.5],
 ['Tombol sekunder', '#07517B', '#EAF5F8', 4.5],
 ['Tag simulasi', '#07517B', '#E5F3F8', 4.5],
 ['Tag hijau', '#286328', '#E8F6D5', 4.5],
 ['Panel gizi', '#286328', '#EDF5E3', 4.5],
 ['Tab aktif', '#07517B', '#D5EDF6', 4.5],
 ['Tab tidak aktif', '#456777', '#F7FCFE', 4.5],
 ['Batas input dan tombol sekunder', '#7497A8', '#FFFFFF', 3],
 ['Fokus kontrol', '#006A9C', '#FFFFFF', 3],
 ['Ikon hijau pada bola', '#286328', '#72B93D', 3],
 ['Ikon biru pada bola', '#113C50', '#2496C2', 3],
];
let failed = false;
const rows = pairs.map(([label, fg, bg, min]) => {
 const a = luminance(fg), b = luminance(bg), ratio = (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05);
 if (ratio < min) failed = true;
 return `| ${label} (${fg} / ${bg}) | ${ratio.toFixed(2)}:1 | ${min}:1 | ${ratio >= min ? 'Lulus' : 'Gagal'} |`;
});
writeFileSync(new URL('../CONTRAST.md', import.meta.url), '# Kontras Frutiger Aero\n\nRumus luminansi relatif WCAG 2.x. Pasangan memakai warna aktual; teks di panel kaca dihitung terhadap dasar paling gelap yang dipakai. Batas dekoratif kartu dan ilustrasi bukan pembawa informasi.\n\n| Pasangan | Rasio | Minimum | Hasil |\n| --- | --- | --- | --- |\n' + rows.join('\n') + '\n');
console.log(rows.join('\n'));
if(failed)process.exitCode=1;

