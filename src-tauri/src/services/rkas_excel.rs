//! Baca kertas kerja RKAS buatan sendiri (Excel) menjadi calon item draft RKAS.
//!
//! Formatnya tidak dikunci ke posisi kolom: judul kolom (Uraian, Volume, Satuan, Harga),
//! kelompok kolom bulan Januari-Desember, dan baris "Belanja ..." dikenali dari isinya.
//! Struktur yang dipahami (seperti RKAS SD dari kecamatan):
//!
//! - baris judul tanpa volume/satuan/harga = standar, kegiatan, atau sub-kegiatan;
//! - baris judul yang diawali "Belanja" = rekening untuk item di bawahnya;
//! - baris dengan volume/satuan/harga = item belanja.
//!
//! Kolom bulan bisa berisi volume (dipakai langsung) atau rupiah (dibagi harga satuan).
//! Mana yang dipakai ditentukan dari kecocokannya dengan kolom volume/jumlah.

use std::collections::HashMap;

use calamine::{open_workbook_auto, Data, Range, Reader, SheetVisible};
use serde::Serialize;

use crate::error::{AppError, AppResult};
use crate::services::rumus_volume::{RumusVolume, JUMLAH_KELAS};

/// Judul kegiatan di atas item, paling spesifik lebih dulu.
#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct JudulKegiatan {
	pub uraian: String,
	/// Kode yang tertulis di baris judul (kolom kode program/kegiatan), bila ada.
	pub kode: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BarisExcel {
	/// Nomor baris di Excel (mulai 1).
	pub baris: u32,
	pub uraian: String,
	pub satuan: Option<String>,
	pub harga_satuan: i64,
	/// Volume dari kolom Volume (0 bila kosong).
	pub volume: f64,
	pub volume_bulan: [f64; 12],
	/// Kode rekening yang tertulis di baris item atau baris "Belanja ..." di atasnya.
	pub kode_rekening: Option<String>,
	/// Teks baris "Belanja ..." di atas item.
	pub rekening: Option<String>,
	pub kegiatan: Vec<JudulKegiatan>,
	pub catatan: Vec<String>,
	/// Rumus volume dari jumlah siswa (mis. `=DATA!C23` → kelas 1 x 1), bila dikenali.
	pub rumus_volume: Option<RumusVolume>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LembarRkas {
	pub nama: String,
	pub tersembunyi: bool,
	/// "volume", "rupiah", atau "tidak ada": isi kolom bulan yang dipakai.
	pub kolom_bulan: String,
	pub items: Vec<BarisExcel>,
}

/// Jumlah judul kegiatan yang dibawa tiap item (sub-kegiatan, kegiatan, standar, ...).
const KONTEKS: usize = 4;

const BULAN: [&[&str]; 12] = [
	&["jan", "januari"],
	&["feb", "februari", "pebruari"],
	&["mar", "maret"],
	&["apr", "april"],
	&["mei"],
	&["jun", "juni"],
	&["jul", "juli"],
	&["agu", "agt", "ags", "agustus", "aug"],
	&["sep", "sept", "september"],
	&["okt", "oktober", "oct"],
	&["nov", "nop", "nopember", "november"],
	&["des", "desember", "dec"],
];

fn rapi(s: &str) -> String {
	s.split_whitespace().collect::<Vec<_>>().join(" ")
}

fn kunci(s: &str) -> String {
	rapi(s).to_lowercase()
}

fn bulan_ke(s: &str) -> Option<usize> {
	let k = kunci(s);
	let k = k.trim_end_matches('.');
	BULAN.iter().position(|alias| alias.contains(&k))
}

fn angka(s: &str) -> Option<f64> {
	let t = s.trim();
	if t.is_empty() {
		return None;
	}
	t.parse::<f64>().ok().filter(|v| v.is_finite())
}

/// "5.1.02.01.01.0026" dan sejenisnya; angka polos (mis. nominal yang salah kolom) ditolak.
fn kode_rekening(s: &str) -> Option<String> {
	let t = s.trim().trim_end_matches('.');
	let seg: Vec<&str> = t.split('.').collect();
	if seg.len() < 4 || seg.iter().any(|x| x.is_empty() || !x.chars().all(|c| c.is_ascii_digit())) {
		return None;
	}
	Some(t.to_string())
}

/// "03.03.45" / "03.03.45." → "03.03.45."; selain pola kode kegiatan → None.
fn kode_kegiatan(s: &str) -> Option<String> {
	let t = s.trim().trim_end_matches('.');
	let seg: Vec<&str> = t.split('.').collect();
	if seg.len() < 2 || seg.len() > 4 || seg.iter().any(|x| x.is_empty() || x.len() > 3 || !x.chars().all(|c| c.is_ascii_digit())) {
		return None;
	}
	Some(format!("{t}."))
}

fn sel(row: &[String], col: Option<usize>) -> &str {
	col.and_then(|c| row.get(c)).map(String::as_str).unwrap_or("")
}

struct Kolom {
	/// Baris terakhir blok judul kolom (data mulai sesudahnya).
	akhir_judul: usize,
	uraian: usize,
	volume: Option<usize>,
	satuan: Option<usize>,
	harga: usize,
	kode_rekening: Option<usize>,
	kode_kegiatan: Option<usize>,
	/// Kelompok 12 kolom bulan (Jan..Des), urut posisi di lembar.
	bulan: Vec<[usize; 12]>,
}

fn cari(grid: &[Vec<String>], baris: std::ops::Range<usize>, cocok: impl Fn(&str) -> bool) -> Option<(usize, usize)> {
	for r in baris {
		if let Some(c) = grid.get(r)?.iter().position(|v| cocok(&kunci(v))) {
			return Some((r, c));
		}
	}
	None
}

fn kenali_kolom(grid: &[Vec<String>]) -> Option<Kolom> {
	let (r_uraian, uraian) = cari(grid, 0..grid.len().min(40), |v| v == "uraian" || v.starts_with("uraian "))?;
	let blok = r_uraian..(r_uraian + 3).min(grid.len());
	let (r_harga, harga) = cari(grid, blok.clone(), |v| v.contains("harga") || v.contains("tarif"))?;
	let volume = cari(grid, blok.clone(), |v| v == "volume" || v == "vol" || v == "vol.");
	let satuan = cari(grid, blok.clone(), |v| v == "satuan");
	let kode_rekening = cari(grid, blok.clone(), |v| v.contains("kode rekening") || v == "rekening");
	let kode_kegiatan = cari(grid, blok.clone(), |v| v.contains("kode program") || v.contains("kode kegiatan") || v.contains("kode giat"));

	// Semua sel nama bulan di blok judul, urut kolom; kelompok baru dimulai di Januari.
	let mut sel_bulan: Vec<(usize, usize)> = Vec::new();
	for r in blok.clone() {
		for (c, v) in grid[r].iter().enumerate() {
			if let Some(b) = bulan_ke(v) {
				sel_bulan.push((c, b));
			}
		}
	}
	sel_bulan.sort();
	let mut bulan = Vec::new();
	let mut kini: Vec<(usize, usize)> = Vec::new();
	for (c, b) in sel_bulan {
		if b == 0 {
			kini.clear();
		}
		if kini.last().map_or(b == 0, |&(_, prev)| b == prev + 1) {
			kini.push((c, b));
		}
		if kini.len() == 12 {
			let mut g = [0; 12];
			for (i, (c, _)) in kini.iter().enumerate() {
				g[i] = *c;
			}
			bulan.push(g);
			kini.clear();
		}
	}

	let akhir_judul = [Some(r_uraian), Some(r_harga), volume.map(|v| v.0), satuan.map(|v| v.0)]
		.into_iter()
		.flatten()
		.max()
		.unwrap_or(r_uraian);
	Some(Kolom {
		akhir_judul,
		uraian,
		volume: volume.map(|v| v.1),
		satuan: satuan.map(|v| v.1),
		harga,
		kode_rekening: kode_rekening.map(|v| v.1),
		kode_kegiatan: kode_kegiatan.map(|v| v.1),
		bulan,
	})
}

/// Baris berakhir di "JUMLAH"/"TOTAL" (di kolom uraian atau kolom sebelumnya).
fn baris_penutup(row: &[String], uraian: usize) -> bool {
	row.iter().take(uraian + 1).any(|v| matches!(kunci(v).as_str(), "jumlah" | "total" | "jumlah total"))
}

struct Mentah {
	item: BarisExcel,
	/// Isi tiap kelompok kolom bulan.
	bulan: Vec<[f64; 12]>,
}

/// Pilih kelompok kolom bulan: yang jumlahnya cocok dengan volume, kalau tidak ada yang cocok
/// dengan rupiah (volume x harga). Kembali (indeks kelompok, true = berisi volume).
fn pilih_bulan(mentah: &[Mentah], kelompok: usize) -> Option<(usize, bool)> {
	let berisi: Vec<&Mentah> = mentah.iter().filter(|m| m.item.volume > 0.0).collect();
	if berisi.is_empty() {
		return None;
	}
	let ambang = berisi.len().div_ceil(2);
	let cocok = |g: usize, volume: bool| {
		berisi
			.iter()
			.filter(|m| {
				let s: f64 = m.bulan[g].iter().sum();
				let target = if volume { m.item.volume } else { m.item.volume * m.item.harga_satuan as f64 };
				s > 0.0 && (s - target).abs() < if volume { 1e-6 } else { 1.0 }
			})
			.count()
	};
	for volume in [true, false] {
		let terbaik = (0..kelompok).map(|g| (cocok(g, volume), g)).max();
		if let Some((n, g)) = terbaik {
			if n >= ambang {
				return Some((g, volume));
			}
		}
	}
	None
}

/// Baca satu lembar. None bila tidak berbentuk kertas kerja RKAS.
/// `rumus_sel(baris, kolom)` memberi rumus volume dari formula sel Volume (bila dikenali).
pub fn baca_lembar(
	nama: &str,
	tersembunyi: bool,
	grid: &[Vec<String>],
	rumus_sel: &dyn Fn(usize, usize) -> Option<RumusVolume>,
) -> Option<LembarRkas> {
	let k = kenali_kolom(grid)?;
	let mut mentah: Vec<Mentah> = Vec::new();
	// Rantai judul induk → anak. Judul yang muncul sesudah item adalah saudara judul terakhir
	// (atau induknya), jadi judul terakhir dilepas dulu; judul berturut-turut adalah anak.
	let mut judul: Vec<JudulKegiatan> = Vec::new();
	let mut setelah_item = false;
	let mut rekening: Option<(String, Option<String>)> = None;

	for (r, row) in grid.iter().enumerate().skip(k.akhir_judul + 1) {
		if baris_penutup(row, k.uraian) {
			break;
		}
		let uraian = rapi(sel(row, Some(k.uraian)));
		if uraian.is_empty() {
			continue;
		}
		let harga = angka(sel(row, Some(k.harga))).unwrap_or(0.0);
		let volume = angka(sel(row, k.volume)).unwrap_or(0.0);
		let satuan = rapi(sel(row, k.satuan));
		let rek_sel = kode_rekening(sel(row, k.kode_rekening));

		if harga > 0.0 || volume > 0.0 || !satuan.is_empty() {
			let bulan = k
				.bulan
				.iter()
				.map(|g| g.map(|c| angka(sel(row, Some(c))).unwrap_or(0.0).max(0.0)))
				.collect();
			let (rek_teks, rek_kode) = rekening.clone().unzip();
			mentah.push(Mentah {
				item: BarisExcel {
					baris: r as u32 + 1,
					uraian,
					satuan: (!satuan.is_empty()).then_some(satuan),
					harga_satuan: harga.round() as i64,
					volume: volume.max(0.0),
					volume_bulan: [0.0; 12],
					kode_rekening: rek_sel.or(rek_kode.flatten()),
					rekening: rek_teks,
					kegiatan: judul.iter().rev().take(KONTEKS).cloned().collect(),
					catatan: Vec::new(),
					rumus_volume: k.volume.and_then(|c| rumus_sel(r, c)),
				},
				bulan,
			});
			setelah_item = true;
		} else if kunci(&uraian).starts_with("belanja") {
			rekening = Some((uraian, rek_sel));
		} else {
			if setelah_item {
				judul.pop();
			}
			setelah_item = false;
			judul.push(JudulKegiatan { uraian, kode: kode_kegiatan(sel(row, k.kode_kegiatan)) });
			rekening = None;
		}
	}
	if mentah.is_empty() {
		return None;
	}

	let pilihan = pilih_bulan(&mentah, k.bulan.len());
	let items = mentah
		.into_iter()
		.map(|m| {
			let mut it = m.item;
			let dari_bulan = pilihan.map(|(g, isi_volume)| {
				let mut v = m.bulan[g];
				if !isi_volume {
					for x in v.iter_mut() {
						*x = if it.harga_satuan > 0 { *x / it.harga_satuan as f64 } else { 0.0 };
					}
				}
				v
			});
			let total_bulan: f64 = dari_bulan.map_or(0.0, |v| v.iter().sum());
			match dari_bulan {
				Some(v) if total_bulan > 0.0 => {
					it.volume_bulan = v;
					if it.volume > 0.0 && (total_bulan - it.volume).abs() > 1e-6 {
						it.catatan.push(format!(
							"Volume per bulan ({}) berbeda dari kolom Volume ({}); yang dipakai volume per bulan",
							angka_teks(total_bulan),
							angka_teks(it.volume)
						));
					}
				}
				_ if it.volume > 0.0 => {
					it.volume_bulan[0] = it.volume;
					it.catatan.push("Jadwal bulan kosong; seluruh volume dimasukkan ke Januari".into());
				}
				_ => {}
			}
			it
		})
		.collect();

	let kolom_bulan = match pilihan {
		Some((_, true)) => "volume",
		Some((_, false)) => "rupiah",
		None => "tidak ada",
	};
	Some(LembarRkas { nama: nama.to_string(), tersembunyi, kolom_bulan: kolom_bulan.into(), items })
}

/// Isi satu lembar: nilai sel dan formulanya (teks tanpa "="), posisi sama dengan Excel.
struct IsiLembar {
	nilai: Vec<Vec<String>>,
	rumus: Vec<Vec<String>>,
}

fn ke_grid<T>(range: &Range<T>, teks: impl Fn(&T) -> String) -> Vec<Vec<String>>
where
	T: calamine::CellType,
{
	// Range dimulai dari sel terisi pertama: geser supaya nomor baris/kolom sama dengan Excel.
	let (r0, c0) = range.start().unwrap_or((0, 0));
	let mut grid: Vec<Vec<String>> = vec![Vec::new(); r0 as usize];
	grid.extend(range.rows().map(|r| {
		let mut v = vec![String::new(); c0 as usize];
		v.extend(r.iter().map(&teks));
		v
	}));
	grid
}

pub struct BerkasRkas {
	pub lembar: Vec<LembarRkas>,
	/// Jumlah siswa kelas 1..6 dari lembar data sekolah, bila ada.
	pub siswa: Option<Vec<u32>>,
}

/// Baca semua lembar yang berbentuk kertas kerja RKAS dari file Excel. File tidak diubah.
pub fn baca_berkas(path: &str) -> AppResult<BerkasRkas> {
	let mut wb = open_workbook_auto(path).map_err(|e| AppError::InvalidInput(format!("file Excel tidak bisa dibaca: {e}")))?;
	let meta: Vec<(String, bool)> =
		wb.sheets_metadata().iter().map(|s| (s.name.clone(), s.visible != SheetVisible::Visible)).collect();
	let mut isi: HashMap<String, IsiLembar> = HashMap::new();
	for (nama, _) in &meta {
		let Ok(range) = wb.worksheet_range(nama) else { continue };
		let nilai = ke_grid(&range, |c| if matches!(c, Data::Empty) { String::new() } else { c.to_string() });
		let rumus = wb.worksheet_formula(nama).map(|f| ke_grid(&f, |s| s.clone())).unwrap_or_default();
		isi.insert(nama.clone(), IsiLembar { nilai, rumus });
	}

	let mut lembar = Vec::new();
	for (nama, tersembunyi) in &meta {
		let Some(l) = isi.get(nama) else { continue };
		let rumus_sel = |r: usize, c: usize| {
			let f = l.rumus.get(r).and_then(|row| row.get(c)).filter(|f| !f.is_empty())?;
			rumus_dari_formula(&isi, nama, f)
		};
		// Lembar rekap (judul kolomnya mirip) tidak punya item bernilai: lewati.
		if let Some(l) = baca_lembar(nama, *tersembunyi, &l.nilai, &rumus_sel)
			.filter(|l| l.items.iter().any(|i| i.harga_satuan > 0 && i.volume_bulan.iter().sum::<f64>() > 0.0))
		{
			lembar.push(l);
		}
	}
	let siswa = meta.iter().filter_map(|(n, _)| isi.get(n)).find_map(|l| siswa_per_kelas(&l.nilai));
	Ok(BerkasRkas { lembar, siswa })
}

/// "Kelas 1", "kelas I", "Kelas VI" → 1..6.
fn kelas_dari_label(s: &str) -> Option<u8> {
	let k = kunci(s);
	let n = k.strip_prefix("kelas")?.trim();
	let angka = match n {
		"i" => 1,
		"ii" => 2,
		"iii" => 3,
		"iv" => 4,
		"v" => 5,
		"vi" => 6,
		_ => n.parse().ok()?,
	};
	(1..=JUMLAH_KELAS as u8).contains(&angka).then_some(angka)
}

/// Baris berlabel "Kelas N" dengan angka di sebelah kanannya. Minimal 3 kelas supaya tidak salah ambil.
fn siswa_per_kelas(grid: &[Vec<String>]) -> Option<Vec<u32>> {
	let mut siswa = vec![0u32; JUMLAH_KELAS];
	let mut ketemu = 0;
	for row in grid {
		let Some((c, k)) = row.iter().enumerate().find_map(|(c, v)| kelas_dari_label(v).map(|k| (c, k))) else { continue };
		if let Some(n) = row.iter().skip(c + 1).find_map(|v| angka(v)).filter(|n| *n >= 0.0 && n.fract() == 0.0) {
			if siswa[k as usize - 1] == 0 {
				ketemu += 1;
			}
			siswa[k as usize - 1] = n as u32;
		}
	}
	(ketemu >= 3).then_some(siswa)
}

/// "C23" / "$C$23" → (baris, kolom) berbasis 0.
fn alamat_sel(s: &str) -> Option<(usize, usize)> {
	let t = s.replace('$', "");
	let huruf: String = t.chars().take_while(|c| c.is_ascii_alphabetic()).collect();
	let angka: String = t[huruf.len()..].to_string();
	if huruf.is_empty() || huruf.len() > 3 || angka.is_empty() || !angka.chars().all(|c| c.is_ascii_digit()) {
		return None;
	}
	let kolom = huruf.to_ascii_uppercase().bytes().fold(0usize, |a, b| a * 26 + (b - b'A' + 1) as usize) - 1;
	let baris = angka.parse::<usize>().ok()?.checked_sub(1)?;
	Some((baris, kolom))
}

/// "DATA!C23", "'PMBK SD'!D35", "C23" → (lembar, baris, kolom).
fn rujukan(s: &str, lembar_ini: &str) -> Option<(String, usize, usize)> {
	let (lembar, sel) = match s.rsplit_once('!') {
		Some((l, sel)) => (l.trim_matches('\'').to_string(), sel),
		None => (lembar_ini.to_string(), s),
	};
	let (r, c) = alamat_sel(sel)?;
	Some((lembar, r, c))
}

/// Kelas yang dijumlahkan sebuah sel: sel berlabel "Kelas N" di barisnya, atau SUM dari sel-sel seperti itu.
fn kelas_sel(isi: &HashMap<String, IsiLembar>, lembar: &str, r: usize, c: usize, dalam: u8) -> Option<Vec<u8>> {
	if dalam > 4 {
		return None;
	}
	let l = isi.get(lembar)?;
	let f = l.rumus.get(r).and_then(|row| row.get(c)).map(|f| f.replace(' ', "")).unwrap_or_default();
	let f_besar = f.to_ascii_uppercase();
	if let Some(dalam_sum) = f_besar.strip_prefix("SUM(").and_then(|x| x.strip_suffix(')')) {
		let (a, b) = dalam_sum.split_once(':')?;
		let (ra, ca) = alamat_sel(a)?;
		let (rb, cb) = alamat_sel(b)?;
		let mut kelas = Vec::new();
		for rr in ra.min(rb)..=ra.max(rb) {
			for cc in ca.min(cb)..=ca.max(cb) {
				kelas.extend(kelas_sel(isi, lembar, rr, cc, dalam + 1)?);
			}
		}
		kelas.sort_unstable();
		kelas.dedup();
		return (!kelas.is_empty()).then_some(kelas);
	}
	let row = l.nilai.get(r)?;
	row.iter().take(c).find_map(|v| kelas_dari_label(v)).map(|k| vec![k])
}

/// Formula volume seperti `DATA!C23`, `DATA!D28*3`, `DATA!D28*10*2` → rumus volume dari siswa.
/// Formula lain (angka biasa, rujukan ke peserta lomba, dsb.) → None.
fn rumus_dari_formula(isi: &HashMap<String, IsiLembar>, lembar_ini: &str, formula: &str) -> Option<RumusVolume> {
	let f = formula.trim().trim_start_matches('=').replace(' ', "");
	let mut faktor = 1.0;
	let mut sel = None;
	for token in f.split('*') {
		if let Ok(n) = token.parse::<f64>() {
			faktor *= n;
		} else if sel.is_none() {
			sel = Some(rujukan(token, lembar_ini)?);
		} else {
			return None;
		}
	}
	let (lembar, r, c) = sel?;
	let kelas = kelas_sel(isi, &lembar, r, c, 0)?;
	(faktor > 0.0).then_some(RumusVolume { kelas, faktor })
}

fn angka_teks(v: f64) -> String {
	if v.fract() == 0.0 {
		format!("{}", v as i64)
	} else {
		format!("{v}")
	}
}

#[cfg(test)]
mod tests {
	use super::*;

	/// Grid dari baris berisi pasangan (kolom, teks).
	fn grid(rows: &[&[(usize, &str)]]) -> Vec<Vec<String>> {
		rows.iter()
			.map(|r| {
				let lebar = r.iter().map(|(c, _)| c + 1).max().unwrap_or(0);
				let mut v = vec![String::new(); lebar];
				for (c, t) in r.iter() {
					v[*c] = (*t).to_string();
				}
				v
			})
			.collect()
	}

	const BLN: [&str; 12] = ["JANUARI", "FEBRUARI", "MARET", "APRIL", "MEI", "JUN", "JULI", "AGUSTUS", "SEPTEMBER", "OKTOBER", "NOPEMBER", "DESEMBER"];

	/// Judul seperti RKAS SD: Kode Rekening(1), Kode Program(2), Uraian(3), Volume(4), Satuan(5),
	/// Harga(6), Jumlah(7), rupiah Jan..Des (8..19), volume Jan..Des (20..31).
	fn kepala() -> Vec<Vec<String>> {
		let mut b1: Vec<(usize, &str)> = vec![(1, "Kode Rekening"), (2, "Kode Program"), (3, "Uraian"), (4, "Rincian Perhitungan"), (7, "Jumlah")];
		let mut b2: Vec<(usize, &str)> = vec![(4, "Volume"), (5, "Satuan"), (6, "Tarif Harga")];
		for (i, m) in BLN.iter().enumerate() {
			b2.push((8 + i, m));
			b2.push((20 + i, m));
		}
		b1.sort();
		grid(&[&[(0, "KERTAS KERJA RKAS")], &b1, &b2])
	}

	fn baris_item(uraian: &str, vol: &str, sat: &str, harga: &str, bulan: &[(usize, f64)]) -> Vec<String> {
		let mut v = vec![String::new(); 32];
		v[3] = uraian.into();
		v[4] = vol.into();
		v[5] = sat.into();
		v[6] = harga.into();
		let h: f64 = harga.parse().unwrap_or(0.0);
		for &(b, x) in bulan {
			v[8 + b] = format!("{}", x * h);
			v[20 + b] = format!("{x}");
		}
		v
	}

	fn judul(uraian: &str, kode: &str) -> Vec<String> {
		let mut v = vec![String::new(); 32];
		v[2] = kode.into();
		v[3] = uraian.into();
		v[7] = "1000".into();
		v
	}

	#[test]
	fn struktur_rkas_sd() {
		let mut g = kepala();
		g.push(judul("Pengembangan Standar Isi", "2"));
		g.push(judul("Pelaksanaan Kegiatan Pembelajaran dan Ekstrakurikuler", ""));
		g.push(judul("Penyusunan Kurikulum", ""));
		g.push(judul("Belanja Alat/Bahan untuk Kegiatan Kantor- Bahan Cetak\ndan Penggandaan", ""));
		g.push(baris_item("Fotocopy", "234", "Lembar", "300", &[(6, 234.0)]));
		g.push(baris_item("Fotocopy", "", "Lembar", "300", &[]));
		g.push(judul("Pelaksanaan Ekstrakurikuler Seni dan Budaya", "03.03.45."));
		g.push(baris_item("Konsumsi pembina", "20", "Box", "30000", &[(0, 2.0), (9, 18.0)]));
		let mut total = vec![String::new(); 32];
		total[1] = "JUMLAH".into();
		g.push(total);
		g.push(baris_item("Pagu", "1", "x", "999", &[(0, 1.0)]));

		let l = baca_lembar("RKAS", false, &g, &|_, _| None).unwrap();
		assert_eq!(l.kolom_bulan, "volume");
		assert_eq!(l.items.len(), 3, "baris setelah JUMLAH tidak ikut");

		let a = &l.items[0];
		assert_eq!((a.baris, a.uraian.as_str(), a.harga_satuan, a.volume_bulan[6]), (8, "Fotocopy", 300, 234.0));
		assert_eq!(a.rekening.as_deref(), Some("Belanja Alat/Bahan untuk Kegiatan Kantor- Bahan Cetak dan Penggandaan"));
		assert_eq!(a.kegiatan[0].uraian, "Penyusunan Kurikulum");
		assert_eq!(a.kegiatan[2], JudulKegiatan { uraian: "Pengembangan Standar Isi".into(), kode: None }, "\"2\" bukan kode kegiatan");

		assert_eq!(l.items[1].volume_bulan.iter().sum::<f64>(), 0.0, "item tanpa volume tetap dibaca");

		let c = &l.items[2];
		assert_eq!(c.kegiatan[0].kode.as_deref(), Some("03.03.45."));
		assert!(c.rekening.is_none(), "rekening berganti saat kegiatan berganti");
		assert_eq!((c.volume_bulan[0], c.volume_bulan[9]), (2.0, 18.0));
	}

	#[test]
	fn rantai_judul_induk() {
		let mut g = kepala();
		g.push(judul("Pelaksanaan Kegiatan Pembelajaran", ""));
		g.push(judul("Penyusunan Silabus", ""));
		g.push(baris_item("Fotocopy", "1", "Lembar", "300", &[(6, 1.0)]));
		g.push(judul("Penyusunan Program Ekstrakurikuler", ""));
		g.push(baris_item("Fotocopy", "1", "Lembar", "300", &[(6, 1.0)]));
		g.push(judul("Penyusunan Soal UTS", ""));
		g.push(judul("Belanja Alat/Bahan", ""));
		g.push(judul("Cetak soal PTS semester 1", ""));
		g.push(baris_item("Konsumsi", "8", "Box", "30000", &[(8, 8.0)]));
		let l = baca_lembar("RKAS", false, &g, &|_, _| None).unwrap();
		let nama = |i: usize| l.items[i].kegiatan.iter().map(|j| j.uraian.as_str()).collect::<Vec<_>>();
		assert_eq!(nama(0), ["Penyusunan Silabus", "Pelaksanaan Kegiatan Pembelajaran"]);
		assert_eq!(nama(1), ["Penyusunan Program Ekstrakurikuler", "Pelaksanaan Kegiatan Pembelajaran"], "saudara, bukan anak");
		assert_eq!(nama(2)[..2], ["Cetak soal PTS semester 1", "Penyusunan Soal UTS"]);
	}

	#[test]
	fn kolom_bulan_rupiah_saja() {
		// Tanpa kolom volume per bulan: rupiah per bulan dibagi harga.
		let mut b2: Vec<(usize, &str)> = vec![(1, "Volume"), (2, "Satuan"), (3, "Harga Satuan")];
		for (i, m) in BLN.iter().enumerate() {
			b2.push((4 + i, m));
		}
		let mut g = grid(&[&[(0, "Uraian")], &b2]);
		g.push(grid(&[&[(0, "Pemeliharaan instalasi listrik")]]).remove(0));
		g.push(grid(&[&[(0, "Belanja Alat Listrik"), (1, "")]]).remove(0));
		g.push(grid(&[&[(0, "Lampu LED"), (1, "12"), (2, "Buah"), (3, "55500"), (13, "333000"), (15, "333000")]]).remove(0));
		g.push(grid(&[&[(0, "Saklar"), (1, "4"), (2, "Buah"), (3, "16500")]]).remove(0));

		let l = baca_lembar("Lembar1", false, &g, &|_, _| None).unwrap();
		assert_eq!(l.kolom_bulan, "rupiah");
		assert_eq!((l.items[0].volume_bulan[9], l.items[0].volume_bulan[11]), (6.0, 6.0));
		assert_eq!(l.items[0].rekening.as_deref(), Some("Belanja Alat Listrik"));
		assert_eq!(l.items[1].volume_bulan[0], 4.0, "jadwal kosong masuk Januari");
		assert_eq!(l.items[1].catatan.len(), 1);
	}

	#[test]
	fn volume_bulan_beda_dicatat() {
		let mut g = kepala();
		g.push(judul("Penyusunan RPP", ""));
		g.push(baris_item("Fotocopy", "100", "Lembar", "300", &[(6, 90.0)]));
		g.push(baris_item("Penjilidan", "16", "Buah", "5000", &[(6, 16.0)]));
		let l = baca_lembar("RKAS", false, &g, &|_, _| None).unwrap();
		assert_eq!(l.items[0].volume_bulan[6], 90.0);
		assert!(l.items[0].catatan[0].contains("berbeda"));
		assert!(l.items[1].catatan.is_empty());
	}

	#[test]
	fn lembar_lain_diabaikan() {
		assert!(baca_lembar("DATA", false, &grid(&[&[(0, "NPSN"), (2, "20246124")], &[(0, "Nama Sekolah")]]), &|_, _| None).is_none());
		assert!(baca_lembar("Pengesahan", false, &grid(&[&[(1, "LEMBAR PENGESAHAN")]]), &|_, _| None).is_none());
	}

	/// Lembar DATA seperti RKAS SD: A23..A28 "Kelas 1".."Kelas 6", C = jumlah siswa,
	/// D28 = SUM(C23:C28), D30 = SUM(C26:C28), D31 = 8 (bukan siswa), D32 = SUM(D30:D31), D34 = SUM(C25:C28).
	fn lembar_data() -> HashMap<String, IsiLembar> {
		let mut nilai = vec![vec![String::new(); 4]; 34];
		let mut rumus = vec![vec![String::new(); 4]; 34];
		for (i, n) in [18, 23, 25, 17, 33, 31].iter().enumerate() {
			nilai[22 + i][0] = format!("Kelas {}", i + 1);
			nilai[22 + i][2] = n.to_string();
		}
		nilai[21][0] = "Kelas ".into();
		rumus[27][3] = "SUM(C23:C28)".into();
		rumus[29][3] = "SUM(C26:C28)".into();
		nilai[30][3] = "8".into();
		rumus[31][3] = "SUM(D30:D31)".into();
		rumus[33][3] = "SUM(C25:C28)".into();
		let mut isi = HashMap::new();
		isi.insert("DATA".to_string(), IsiLembar { nilai, rumus });
		isi.insert("PMBK SD".to_string(), IsiLembar { nilai: vec![vec![String::new(); 5]; 40], rumus: vec![] });
		isi
	}

	#[test]
	fn rumus_volume_dari_formula() {
		let isi = lembar_data();
		let r = |f: &str| rumus_dari_formula(&isi, "RKAS", f).map(|r| (r.kelas, r.faktor));
		assert_eq!(r("DATA!C23"), Some((vec![1], 1.0)), "sampul rapor kelas 1");
		assert_eq!(r("DATA!C28"), Some((vec![6], 1.0)), "sampul ijazah kelas 6");
		assert_eq!(r("DATA!D28*10*2"), Some((vec![1, 2, 3, 4, 5, 6], 20.0)), "fotokopi ulangan harian");
		assert_eq!(r("=DATA!$D$28*3"), Some((vec![1, 2, 3, 4, 5, 6], 3.0)));
		assert_eq!(r("DATA!D34"), Some((vec![3, 4, 5, 6], 1.0)), "buku Romadhon kelas 3-6");
		assert_eq!(r("DATA!D32"), None, "ada angka bukan siswa (8) di dalam jumlahnya");
		assert_eq!(r("'PMBK SD'!D35"), None, "peserta lomba bukan siswa per kelas");
		assert_eq!(r("E15*G15"), None);
		assert_eq!(r("160"), None);
	}

	#[test]
	fn siswa_dari_lembar_data() {
		assert_eq!(siswa_per_kelas(&lembar_data()["DATA"].nilai), Some(vec![18, 23, 25, 17, 33, 31]));
		assert_eq!(kelas_dari_label("Kelas VI"), Some(6));
		assert_eq!(kelas_dari_label("Cetak Foto Kelas I"), None);
		assert_eq!(siswa_per_kelas(&grid(&[&[(0, "Kelas 1"), (2, "18")]])), None, "kurang dari 3 kelas");
	}

	/// Uji ke file asli: `RKAS_EXCEL=path\\ke\\file.xlsx cargo test rkas_excel -- --ignored --nocapture`.
	#[test]
	#[ignore]
	fn berkas_asli() {
		let path = std::env::var("RKAS_EXCEL").expect("set RKAS_EXCEL");
		let b = baca_berkas(&path).unwrap();
		println!("SISWA {:?}", b.siswa);
		for l in b.lembar {
			let berumus: Vec<String> = l.items.iter().filter_map(|i| i.rumus_volume.as_ref().map(|r| format!("{}:{:?}x{}", i.uraian, r.kelas, r.faktor))).collect();
			println!("RUMUS {} {:?}", berumus.len(), berumus);
			let total: i64 = l.items.iter().map(|i| (i.volume_bulan.iter().sum::<f64>() * i.harga_satuan as f64).round() as i64).sum();
			println!("LEMBAR {} tersembunyi={} bulan={} item={} total={}", l.nama, l.tersembunyi, l.kolom_bulan, l.items.len(), total);
			if let Ok(out) = std::env::var("RKAS_EXCEL_JSON") {
				std::fs::write(format!("{out}.{}.json", l.nama.replace(' ', "_")), serde_json::to_string_pretty(&l).unwrap()).unwrap();
			}
		}
	}

	#[test]
	fn kode() {
		assert_eq!(kode_rekening("5.1.02.02.01.0009").as_deref(), Some("5.1.02.02.01.0009"));
		assert_eq!(kode_rekening("4057200"), None);
		assert_eq!(kode_kegiatan("03.03.45").as_deref(), Some("03.03.45."));
		assert_eq!(kode_kegiatan("2"), None);
	}
}
