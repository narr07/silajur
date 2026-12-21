//! Query baca RKAS dari ARKAS: anggaran aktif, item rapbs, distribusi bulanan, nama kode,
//! status anggaran, dan katalog standar harga. HANYA BACA, lihat `conn.rs`.

use std::collections::HashMap;
use std::sync::Arc;

use rusqlite::params;
use serde::Serialize;

use super::conn::ArkasDb;
use crate::error::AppResult;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AnggaranInfo {
	pub id_anggaran: String,
	pub fund_id: i64,
	pub fund_name: String,
	pub is_revisi: i64,
	pub is_approve: bool,
	pub is_pengesahan: bool,
	pub alasan_penolakan: Option<String>,
	pub jumlah: i64,
	pub tanggal_pengesahan: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RkasItem {
	pub id_rapbs: String,
	pub fund_id: i64,
	pub fund_name: String,
	pub kode_kegiatan: Option<String>,
	pub kode_rekening: Option<String>,
	pub uraian: String,
	pub satuan: Option<String>,
	pub volume: f64,
	pub harga_satuan: i64,
	pub jumlah: i64,
	/// Rencana rupiah per bulan, indeks 0 = Januari.
	pub bulan: [i64; 12],
	/// Rencana volume per bulan.
	pub volume_bulan: [f64; 12],
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StandarHarga {
	pub kode_rekening: Option<String>,
	pub nama_barang: String,
	pub satuan: Option<String>,
	pub harga: Option<i64>,
	pub batas_bawah: Option<i64>,
	pub batas_atas: Option<i64>,
	pub tahun: Option<i64>,
	/// `id_barang` ARKAS; dicari juga, seperti kolom cari di ARKAS.
	pub kode_barang: Option<String>,
}

fn text(row: &rusqlite::Row<'_>, idx: usize) -> rusqlite::Result<Option<String>> {
	Ok(row.get::<_, Option<String>>(idx)?.map(|s| s.trim().to_string()).filter(|s| !s.is_empty()))
}

fn money(row: &rusqlite::Row<'_>, idx: usize) -> rusqlite::Result<Option<i64>> {
	Ok(row.get::<_, Option<f64>>(idx)?.map(|v| v.round() as i64))
}

/// Semua baris anggaran (tidak terhapus) satu tahun, urut sumber dana lalu revisi tertinggi.
pub fn anggaran_list(db: &ArkasDb, year: i32) -> AppResult<Vec<AnggaranInfo>> {
	let mut stmt = db.conn().prepare(
		"SELECT a.id_anggaran, a.id_ref_sumber_dana, sd.nama_sumber_dana, a.is_revisi, a.is_approve, a.is_pengesahan,
		        a.alasan_penolakan, CAST(a.jumlah AS INTEGER), a.tanggal_pengesahan
		 FROM anggaran a LEFT JOIN ref_sumber_dana sd ON sd.id_ref_sumber_dana = a.id_ref_sumber_dana
		 WHERE a.soft_delete = 0 AND CAST(a.tahun_anggaran AS INTEGER) = ?1
		 ORDER BY a.id_ref_sumber_dana, a.is_revisi DESC",
	)?;
	let rows = stmt
		.query_map(params![year], |r| {
			Ok(AnggaranInfo {
				id_anggaran: r.get(0)?,
				fund_id: r.get::<_, Option<i64>>(1)?.unwrap_or(0),
				fund_name: text(r, 2)?.unwrap_or_default(),
				is_revisi: r.get::<_, Option<i64>>(3)?.unwrap_or(0),
				is_approve: r.get::<_, Option<i64>>(4)?.unwrap_or(0) != 0,
				is_pengesahan: r.get::<_, Option<i64>>(5)?.unwrap_or(0) != 0,
				alasan_penolakan: text(r, 6)?,
				jumlah: r.get::<_, Option<i64>>(7)?.unwrap_or(0),
				tanggal_pengesahan: text(r, 8)?,
			})
		})?
		.collect::<Result<Vec<_>, _>>()?;
	Ok(rows)
}

/// Anggaran yang berlaku per sumber dana: disetujui dengan revisi tertinggi.
pub fn active_anggaran(list: &[AnggaranInfo]) -> Vec<&AnggaranInfo> {
	let mut out: Vec<&AnggaranInfo> = Vec::new();
	for a in list.iter().filter(|a| a.is_approve) {
		match out.iter().position(|o| o.fund_id == a.fund_id) {
			Some(i) if out[i].is_revisi >= a.is_revisi => {}
			Some(i) => out[i] = a,
			None => out.push(a),
		}
	}
	out
}

/// Item RKAS dari anggaran yang berlaku, beserta rencana bulanan.
pub fn rkas_items(db: &ArkasDb, year: i32) -> AppResult<Vec<RkasItem>> {
	let list = anggaran_list(db, year)?;
	let active = active_anggaran(&list);
	let mut items = Vec::new();
	for a in active {
		let mut stmt = db.conn().prepare(
			"SELECT r.id_rapbs,
			        (SELECT rk.id_kode FROM ref_kode rk WHERE rk.id_ref_kode = r.id_ref_kode
			         ORDER BY CASE WHEN CAST(rk.tahun AS INTEGER) = ?2 THEN 0 ELSE 1 END, rk.tahun DESC LIMIT 1),
			        r.kode_rekening, COALESCE(NULLIF(trim(r.uraian_text), ''), r.uraian), r.satuan,
			        r.volume, r.harga_satuan, r.jumlah
			 FROM rapbs r WHERE r.soft_delete = 0 AND r.id_anggaran = ?1
			 ORDER BY r.urutan, r.id_rapbs",
		)?;
		let rows = stmt.query_map(params![a.id_anggaran, year], |r| {
			Ok(RkasItem {
				id_rapbs: r.get(0)?,
				fund_id: a.fund_id,
				fund_name: a.fund_name.clone(),
				kode_kegiatan: text(r, 1)?,
				kode_rekening: text(r, 2)?,
				uraian: text(r, 3)?.unwrap_or_default(),
				satuan: text(r, 4)?,
				volume: r.get::<_, Option<f64>>(5)?.unwrap_or(0.0),
				harga_satuan: money(r, 6)?.unwrap_or(0),
				jumlah: money(r, 7)?.unwrap_or(0),
				bulan: [0; 12],
				volume_bulan: [0.0; 12],
			})
		})?;
		let start = items.len();
		for row in rows {
			items.push(row?);
		}
		let index: HashMap<String, usize> =
			items[start..].iter().enumerate().map(|(i, it)| (it.id_rapbs.clone(), start + i)).collect();

		let mut per = db.conn().prepare(
			"SELECT rp.id_rapbs, rp.id_periode, rp.volume, rp.jumlah
			 FROM rapbs_periode rp JOIN rapbs r ON r.id_rapbs = rp.id_rapbs
			 WHERE rp.soft_delete = 0 AND r.soft_delete = 0 AND r.id_anggaran = ?1 AND rp.id_periode BETWEEN 81 AND 92",
		)?;
		let periods = per.query_map(params![a.id_anggaran], |r| {
			Ok((r.get::<_, String>(0)?, r.get::<_, i64>(1)?, r.get::<_, Option<f64>>(2)?, money(r, 3)?))
		})?;
		for p in periods {
			let (id, periode, volume, jumlah) = p?;
			if let Some(&i) = index.get(&id) {
				let m = (periode - 81) as usize;
				items[i].bulan[m] += jumlah.unwrap_or(0);
				items[i].volume_bulan[m] += volume.unwrap_or(0.0);
			}
		}
	}
	Ok(items)
}

/// Nama program/komponen/kegiatan per kode (mis. "05.02.08." -> "Pengadaan ..."), prioritas tahun anggaran.
pub fn kode_names(db: &ArkasDb, year: i32) -> AppResult<HashMap<String, String>> {
	let mut stmt = db.conn().prepare(
		"SELECT id_kode, uraian_kode FROM ref_kode
		 WHERE id_kode IS NOT NULL
		 ORDER BY CASE WHEN CAST(tahun AS INTEGER) = ?1 THEN 0 ELSE 1 END DESC, tahun",
	)?;
	let mut map = HashMap::new();
	// Urutan: tahun lain dulu lalu tahun berjalan, sehingga tahun berjalan menimpa.
	for row in stmt.query_map(params![year], |r| Ok((text(r, 0)?, text(r, 1)?)))? {
		if let (Some(k), Some(v)) = row? {
			map.insert(k, v);
		}
	}
	Ok(map)
}

/// Nama rekening per kode rekening, prioritas tahun anggaran.
pub fn rekening_names(db: &ArkasDb, year: i32) -> AppResult<HashMap<String, String>> {
	let mut stmt = db.conn().prepare(
		"SELECT kode_rekening, rekening FROM ref_rekening
		 ORDER BY CASE WHEN CAST(tahun AS INTEGER) = ?1 THEN 0 ELSE 1 END DESC, tahun",
	)?;
	let mut map = HashMap::new();
	for row in stmt.query_map(params![year], |r| Ok((text(r, 0)?, text(r, 1)?)))? {
		if let (Some(k), Some(v)) = row? {
			map.insert(k, v);
		}
	}
	Ok(map)
}

/// Kegiatan yang bisa dipilih di ARKAS untuk tahun, sumber dana, dan jenjang sekolah ini.
pub fn kegiatan_berlaku(db: &ArkasDb, year: i32, fund: i64) -> AppResult<HashMap<String, String>> {
	let mut stmt = db.conn().prepare(
		"SELECT id_kode, trim(uraian_kode) FROM ref_kode
		 WHERE CAST(tahun AS INTEGER) = ?1 AND CAST(sumber_dana_id AS INTEGER) = ?2
		   AND CAST(id_level_kode AS INTEGER) = 3 AND expired_date IS NULL
		   AND CAST(bentuk_pendidikan_id AS INTEGER) =
		       (SELECT CAST(bentuk_pendidikan_id AS INTEGER) FROM mst_sekolah LIMIT 1)",
	)?;
	let rows = stmt.query_map(params![year, fund], |r| Ok((r.get(0)?, r.get(1)?)))?;
	Ok(rows.collect::<Result<_, _>>()?)
}

/// Rekening yang masih berlaku di ARKAS untuk tahun ini.
pub fn rekening_berlaku(db: &ArkasDb, year: i32) -> AppResult<HashMap<String, String>> {
	let mut stmt = db.conn().prepare(
		"SELECT kode_rekening, trim(rekening) FROM ref_rekening
		 WHERE CAST(tahun AS INTEGER) = ?1 AND expired_date IS NULL",
	)?;
	let rows = stmt.query_map(params![year], |r| Ok((r.get(0)?, r.get(1)?)))?;
	Ok(rows.collect::<Result<_, _>>()?)
}

/// Cari katalog standar harga (`ref_acuan_barang`) berdasarkan nama barang atau kode rekening.
/// Teks semua baris digabung jadi satu (dipisah baris baru) supaya satu kata kunci cukup dicari
/// sekali dengan `memchr::memmem` (cepat, juga di build dev).
struct TeksGabungan {
	teks: String,
	/// Posisi awal teks setiap baris di `teks`.
	awal: Vec<usize>,
}

impl TeksGabungan {
	fn new<'a>(isi: impl Iterator<Item = &'a str>) -> Self {
		let mut teks = String::new();
		let mut awal = Vec::new();
		for t in isi {
			awal.push(teks.len());
			// Baris baru di dalam data diganti spasi supaya kecocokan tidak melintasi dua baris.
			teks.extend(t.to_lowercase().chars().map(|c| if c == '\n' { ' ' } else { c }));
			teks.push('\n');
		}
		Self { teks, awal }
	}

	/// Tandai baris yang memuat `kata`.
	fn tandai(&self, kata: &memchr::memmem::Finder<'_>, cocok: &mut [bool]) {
		for pos in kata.find_iter(self.teks.as_bytes()) {
			let i = self.awal.partition_point(|&a| a <= pos) - 1;
			cocok[i] = true;
		}
	}
}

/// Katalog standar harga aktif (`ref_acuan_barang`, ±80 ribu baris) di memori. Membaca tabel
/// terenkripsi butuh ±0,4 detik per pencarian; di memori cukup beberapa milidetik.
pub struct KatalogBarang {
	/// Urut tahun terbaru lalu nama barang, sama dengan urutan hasil pencarian.
	barang: Vec<StandarHarga>,
	nama: TeksGabungan,
	kode: TeksGabungan,
}

impl KatalogBarang {
	pub fn new(mut barang: Vec<StandarHarga>) -> Self {
		// ARKAS tidak pernah menampilkan barang tanpa nama.
		barang.retain(|b| !b.nama_barang.trim().is_empty());
		// Tahun kosong di akhir (seperti ORDER BY tahun DESC di SQLite).
		barang.sort_by(|a, b| b.tahun.cmp(&a.tahun).then_with(|| a.nama_barang.cmp(&b.nama_barang)));
		let nama = TeksGabungan::new(barang.iter().map(|b| b.nama_barang.as_str()));
		let kode = barang.iter().map(|b| format!("{} {}", b.kode_rekening.as_deref().unwrap_or_default(), b.kode_barang.as_deref().unwrap_or_default())).collect::<Vec<_>>();
		let kode = TeksGabungan::new(kode.iter().map(String::as_str));
		Self { barang, nama, kode }
	}

	pub fn jumlah(&self) -> usize {
		self.barang.len()
	}

	/// Nama barang atau kode rekening yang memuat kata kunci (tanpa beda huruf besar/kecil).
	/// Hanya daftar tahun yang dipakai untuk tahun anggaran itu (lihat `tahun_daftar`).
	pub fn cari(&self, year: i32, keyword: &str, limit: usize) -> Vec<StandarHarga> {
		let kata = keyword.trim().to_lowercase();
		if kata.is_empty() || kata.contains('\n') || limit == 0 {
			return Vec::new();
		}
		// Kode rekening lengkap: tampilkan persis pilihan uraian ARKAS untuk rekening itu.
		if kata.split('.').count() == 6 && kata.bytes().all(|b| b.is_ascii_digit() || b == b'.') {
			let mut u = self.uraian(year, &kata);
			if !u.is_empty() {
				u.truncate(limit);
				return u;
			}
		}
		let finder = memchr::memmem::Finder::new(kata.as_bytes());
		let mut cocok = vec![false; self.barang.len()];
		self.nama.tandai(&finder, &mut cocok);
		self.kode.tandai(&finder, &mut cocok);
		// Hanya daftar tahun yang dipakai ARKAS untuk tahun anggaran ini, bukan tahun-tahun lama.
		let tahun = self.tahun_daftar(year);
		self.barang.iter().zip(&cocok).filter(|(b, &c)| c && b.tahun == tahun).map(|(b, _)| b).take(limit).cloned().collect()
	}

	/// Tahun daftar uraian yang dipakai: tahun anggaran, atau tahun terbaru sebelumnya bila ARKAS
	/// di komputer ini belum mengunduh daftar tahun itu.
	pub fn tahun_daftar(&self, year: i32) -> Option<i64> {
		self.barang.iter().find_map(|b| b.tahun.filter(|t| *t <= i64::from(year)))
	}

	/// Pilihan uraian ARKAS untuk satu rekening, dengan aturan yang sama seperti ARKAS: barang
	/// berkode rekening itu; untuk belanja modal (5.2) yang tidak punya barang sendiri, semua
	/// barang tahun itu yang kode rekeningnya kosong (buku, peralatan, dst.). Nama dan satuan yang
	/// kembar digabung dengan batas harga tertinggi. Kosong = uraian diketik sendiri.
	pub fn uraian(&self, year: i32, rekening: &str) -> Vec<StandarHarga> {
		let Some(tahun) = self.tahun_daftar(year) else { return Vec::new() };
		let setahun = || self.barang.iter().filter(move |b| b.tahun == Some(tahun));
		let mut pilihan: Vec<&StandarHarga> = setahun().filter(|b| b.kode_rekening.as_deref() == Some(rekening)).collect();
		if pilihan.is_empty() && rekening.starts_with("5.2") {
			pilihan = setahun().filter(|b| b.kode_rekening.is_none()).collect();
		}
		let mut hasil: Vec<StandarHarga> = Vec::new();
		let mut posisi: HashMap<(String, String), usize> = HashMap::new();
		for b in pilihan {
			let kunci = (rapi(&b.nama_barang), rapi(b.satuan.as_deref().unwrap_or_default()));
			if let Some(&i) = posisi.get(&kunci) {
				hasil[i].batas_atas = batas_longgar(hasil[i].batas_atas, b.batas_atas);
			} else {
				posisi.insert(kunci, hasil.len());
				hasil.push(b.clone());
			}
		}
		hasil
	}
}

fn rapi(s: &str) -> String {
	s.split_whitespace().collect::<Vec<_>>().join(" ").to_lowercase()
}

/// Batas tertinggi; 0 atau kosong berarti tanpa batas.
fn batas_longgar(a: Option<i64>, b: Option<i64>) -> Option<i64> {
	match (a.filter(|v| *v > 0), b.filter(|v| *v > 0)) {
		(Some(x), Some(y)) => Some(x.max(y)),
		_ => None,
	}
}

/// Hasil pencocokan satu item draft dengan daftar uraian ARKAS.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase", tag = "status")]
pub enum CekUraian {
	/// Rekening tanpa daftar: uraian diketik sendiri di ARKAS.
	Bebas,
	Cocok,
	Beda,
	/// Nama dan satuan cocok, harga di atas acuan ARKAS. Bukan larangan: RKAS yang sudah disahkan
	/// pun memuat harga di atas acuan.
	Mahal { batas: i64 },
}

pub fn cek_uraian(daftar: &[StandarHarga], uraian: &str, satuan: Option<&str>, harga: i64) -> CekUraian {
	if daftar.is_empty() {
		return CekUraian::Bebas;
	}
	let nama = rapi(uraian);
	let sama: Vec<_> = daftar.iter().filter(|b| rapi(&b.nama_barang) == nama).collect();
	let satuan = rapi(satuan.unwrap_or_default());
	let sesatuan: Vec<_> = sama.iter().copied().filter(|b| rapi(b.satuan.as_deref().unwrap_or_default()) == satuan).collect();
	if sama.is_empty() {
		return CekUraian::Beda;
	}
	// Satuan lain (pak dengan buah) tidak bisa dibandingkan harganya.
	match sesatuan.iter().map(|b| b.batas_atas).reduce(batas_longgar).flatten() {
		Some(batas) if batas > 0 && harga > batas => CekUraian::Mahal { batas },
		_ => CekUraian::Cocok,
	}
}

/// Katalog standar harga koneksi ini: dibaca dari ARKAS sekali, lalu dipakai ulang.
pub fn katalog_barang(db: &ArkasDb) -> AppResult<Arc<KatalogBarang>> {
	if let Some(k) = db.katalog.get() {
		return Ok(k.clone());
	}
	let mut stmt = db.conn().prepare(
		"SELECT kode_rekening, nama_barang, satuan, harga_barang, batas_bawah, batas_atas, CAST(tahun AS INTEGER), id_barang
		 FROM ref_acuan_barang
		 WHERE expired_date IS NULL",
	)?;
	let barang = stmt
		.query_map([], |r| {
			Ok(StandarHarga {
				kode_rekening: text(r, 0)?,
				nama_barang: text(r, 1)?.unwrap_or_default(),
				satuan: text(r, 2)?,
				harga: money(r, 3)?,
				batas_bawah: money(r, 4)?,
				batas_atas: money(r, 5)?,
				tahun: r.get(6)?,
				kode_barang: text(r, 7)?,
			})
		})?
		.collect::<Result<Vec<_>, _>>()?;
	// Dipanggil di dalam kunci koneksi ARKAS, jadi tidak ada dua pembacaan sekaligus.
	let katalog = Arc::new(KatalogBarang::new(barang));
	let _ = db.katalog.set(katalog.clone());
	Ok(katalog)
}

pub fn standar_harga_search(db: &ArkasDb, year: i32, keyword: &str, limit: u32) -> AppResult<Vec<StandarHarga>> {
	Ok(katalog_barang(db)?.cari(year, keyword, limit as usize))
}

#[cfg(test)]
mod tests {
	use super::*;

	fn ang(fund: i64, rev: i64, approve: bool) -> AnggaranInfo {
		AnggaranInfo {
			id_anggaran: format!("{fund}-{rev}"),
			fund_id: fund,
			fund_name: String::new(),
			is_revisi: rev,
			is_approve: approve,
			is_pengesahan: approve,
			alasan_penolakan: None,
			jumlah: 0,
			tanggal_pengesahan: None,
		}
	}

	#[test]
	fn active_is_highest_approved_revision() {
		let list = vec![ang(1, 103, false), ang(1, 102, true), ang(1, 100, true), ang(5, 0, true)];
		let active = active_anggaran(&list);
		assert_eq!(active.len(), 2);
		assert_eq!(active[0].id_anggaran, "1-102");
		assert_eq!(active[1].id_anggaran, "5-0");
	}

	fn barang(nama: &str, kode: &str, tahun: Option<i64>) -> StandarHarga {
		StandarHarga { kode_rekening: Some(kode.into()), nama_barang: nama.into(), satuan: None, harga: Some(1000), batas_bawah: None, batas_atas: None, tahun, kode_barang: None }
	}

	#[test]
	fn katalog_cari_di_memori() {
		let k = KatalogBarang::new(vec![
			barang("Spidol Whiteboard", "5.1.02.01.01.0024", Some(2026)),
			barang("Kertas HVS", "5.1.02.01.01.0026", Some(2027)),
			barang("spidol permanen", "5.1.02.01.01.0024", Some(2027)),
			barang("Spidol Lama", "5.1.02.01.01.0024", None),
			barang("Pensil", "5.1.02.01.01.0024", Some(2025)),
		]);
		let nama = |v: Vec<StandarHarga>| v.into_iter().map(|b| b.nama_barang).collect::<Vec<_>>();
		// Hanya daftar tahun anggaran; huruf besar/kecil sama.
		assert_eq!(nama(k.cari(2027, "SPIDOL", 200)), ["spidol permanen"]);
		// Tahun yang belum diunduh ARKAS: pakai daftar terbaru sebelumnya.
		assert_eq!(nama(k.cari(2028, "SPIDOL", 200)), ["spidol permanen"]);
		assert_eq!(nama(k.cari(2026, "SPIDOL", 200)), ["Spidol Whiteboard"]);
		assert_eq!(nama(k.cari(2027, "0026", 200)), ["Kertas HVS"]);
		assert_eq!(k.cari(2027, "5.1.02", 2).len(), 2);
		assert!(k.cari(2027, "  ", 200).is_empty());
		// % dan _ dibaca apa adanya, bukan pola LIKE.
		assert!(k.cari(2027, "%", 200).is_empty());
	}

	#[test]
	fn uraian_modal_seperti_arkas() {
		let modal = |nama: &str, id: &str| StandarHarga { kode_rekening: None, kode_barang: Some(id.into()), ..barang(nama, "", Some(2027)) };
		let k = KatalogBarang::new(vec![
			modal("ESPS MATEMATIKA SD/MI KLS.4/KM", "1.3.05.01.01.0006-1-5.2.05.01.01.00120"),
			modal("PANGRUMAT BASA SUNDA KLS.4", "1.3.05.01.01.0005-1-5.2.05.01.01.00090"),
			modal("", "1.3.05.01.01.0005-1-5.2.05.01.01.00091"),
			barang("Kertas HVS", "5.1.02.01.01.0026", Some(2027)),
		]);
		// Rekening modal tanpa barang sendiri: semua barang berkode rekening kosong, apa pun kategorinya.
		assert_eq!(k.uraian(2027, "5.2.05.01.01.0003").len(), 2);
		assert_eq!(k.uraian(2027, "5.2.02.05.01.0001").len(), 2);
		// Belanja barang tetap persis per rekening.
		assert!(k.uraian(2027, "5.1.02.01.01.0024").is_empty());
		// Cari kode rekening lengkap = daftar ARKAS; sebagian kode juga mencari id_barang.
		assert_eq!(k.cari(2027, "5.2.05.01.01.0003", 200).len(), 2);
		assert_eq!(k.cari(2027, "5.2.05.01.01", 200).len(), 2);
		assert_eq!(k.cari(2027, "5.1.02.01.01.0026", 200).len(), 1);
	}

	#[test]
	fn uraian_arkas_per_rekening() {
		let b = |nama: &str, satuan: &str, atas: i64, tahun: i64| StandarHarga {
			satuan: Some(satuan.into()),
			batas_atas: Some(atas),
			..barang(nama, "5.1.02.01.01.0025", Some(tahun))
		};
		let k = KatalogBarang::new(vec![
			b("Kertas HVS F4", "Rim", 50_000, 2026),
			b("Kertas HVS  f4", "rim", 57_500, 2026),
			b("Kertas HVS F4", "Pak", 0, 2026),
			b("Kertas Lama", "Rim", 10_000, 2025),
			barang("Spidol", "5.1.02.01.01.0024", Some(2026)),
		]);
		// Daftar 2027 belum ada: pakai 2026, bukan campuran tahun; kembaran digabung.
		assert_eq!(k.tahun_daftar(2027), Some(2026));
		let d = k.uraian(2027, "5.1.02.01.01.0025");
		assert_eq!(d.len(), 2);
		assert_eq!(cek_uraian(&d, "kertas hvs f4", Some("Rim"), 57_500), CekUraian::Cocok);
		assert_eq!(cek_uraian(&d, "Kertas HVS F4", Some("Rim"), 68_000), CekUraian::Mahal { batas: 57_500 });
		// Batas 0 di ARKAS = tanpa batas.
		assert_eq!(cek_uraian(&d, "Kertas HVS F4", Some("Pak"), 900_000), CekUraian::Cocok);
		assert_eq!(cek_uraian(&d, "Kertas HVS F4", Some("Dus"), 900_000), CekUraian::Cocok);
		assert_eq!(cek_uraian(&d, "Kertas F4", Some("Rim"), 1), CekUraian::Beda);
		assert_eq!(cek_uraian(&k.uraian(2027, "5.1.02.02.01.0042"), "Servis", None, 1), CekUraian::Bebas);
	}
}
