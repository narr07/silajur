//! Aturan & referensi anggaran: impor dari Excel/JSON dan template Excel.
//! Paket aturan disimpan di pengaturan Lajur oleh frontend; modul ini hanya membaca/menulis file.

use std::path::PathBuf;

use calamine::{open_workbook_auto, Data, Reader};
use rust_xlsxwriter::{Format, Workbook};
use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::error::{AppError, AppResult};
use crate::services::aturan_impor::{baca_lembar, LembarImpor};

/// Penanda file paket aturan hasil export Lajur.
const FORMAT_PAKET: &str = "lajur-aturan-anggaran/1";
const BATAS_UKURAN: u64 = 20 * 1024 * 1024;

fn cek_ukuran(path: &str) -> AppResult<()> {
	let meta = std::fs::metadata(path)?;
	if meta.len() > BATAS_UKURAN {
		return Err(AppError::InvalidInput("file terlalu besar (maks. 20 MB)".into()));
	}
	Ok(())
}

fn teks_sel(c: &Data) -> String {
	match c {
		Data::Empty => String::new(),
		Data::Float(f) if f.fract() == 0.0 && f.abs() < 1e15 => format!("{}", *f as i64),
		other => other.to_string(),
	}
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ImporExcel {
	pub berkas: String,
	pub lembar: Vec<LembarImpor>,
	/// Lembar yang tidak dikenali (untuk diberitahukan ke pengguna).
	pub dilewati: Vec<String>,
}

/// Baca semua lembar yang dikenali dari file Excel. File tidak diubah.
#[tauri::command(async)]
pub fn aturan_baca_excel(path: String) -> AppResult<ImporExcel> {
	cek_ukuran(&path)?;
	let mut wb = open_workbook_auto(&path).map_err(|e| AppError::InvalidInput(format!("file Excel tidak bisa dibaca: {e}")))?;
	let mut lembar = Vec::new();
	let mut dilewati = Vec::new();
	for nama in wb.sheet_names().to_vec() {
		let Ok(range) = wb.worksheet_range(&nama) else {
			dilewati.push(nama);
			continue;
		};
		let grid: Vec<Vec<String>> = range.rows().map(|r| r.iter().map(teks_sel).collect()).collect();
		match baca_lembar(&nama, &grid) {
			Some(l) => lembar.push(l),
			None => dilewati.push(nama),
		}
	}
	if lembar.is_empty() {
		return Err(AppError::InvalidInput(
			"tidak ada lembar yang dikenali. Pakai judul kolom seperti di template: Kode Kegiatan + Uraian, Nama Barang/Kegiatan + bulan Jan-Des, atau Nama + Batas + Persen".into(),
		));
	}
	let berkas = PathBuf::from(&path).file_stem().map(|s| s.to_string_lossy().to_string()).unwrap_or_default();
	Ok(ImporExcel { berkas, lembar, dilewati })
}

/// Template Excel kosong berisi tiga lembar yang dikenali importer, dengan contoh baris.
#[tauri::command(async)]
pub fn aturan_template_excel(path: String) -> AppResult<String> {
	let mut target = PathBuf::from(path.trim());
	if target.extension().is_none_or(|e| !e.eq_ignore_ascii_case("xlsx")) {
		target.set_extension("xlsx");
	}
	let tebal = Format::new().set_bold();
	let mut wb = Workbook::new();

	let ws = wb.add_worksheet().set_name("Aturan Porsi")?;
	ws.write_string(0, 0, "Aturan porsi anggaran (persen dari total RKAS). Isi Kode Kegiatan/Rekening/Kata dipisah koma; baris dengan Induk = rincian.")?;
	let kolom = ["Nama", "Batas", "Persen", "Kode Kegiatan", "Kode Rekening", "Kata", "Induk", "Catatan"];
	for (c, k) in kolom.iter().enumerate() {
		ws.write_string_with_format(1, c as u16, *k, &tebal)?;
	}
	let contoh: [[&str; 8]; 3] = [
		["Buku", "Minimal", "10", "", "5.2.05.01.01", "", "", "Juknis BOSP"],
		["Buku teks", "Minimal", "5", "*.02.03., *.02.04.", "", "", "Buku", "Contoh rincian"],
		["Buku nonteks", "Minimal", "5", "*.02.05., *.02.07.", "", "", "Buku", "Contoh rincian"],
	];
	for (r, baris) in contoh.iter().enumerate() {
		for (c, v) in baris.iter().enumerate() {
			ws.write_string(r as u32 + 2, c as u16, *v)?;
		}
	}
	ws.set_column_width(0, 22)?;
	ws.set_column_width(3, 26)?;
	ws.set_column_width(4, 20)?;
	ws.set_column_width(7, 30)?;

	let ws = wb.add_worksheet().set_name("Kode Kegiatan Pilihan")?;
	ws.write_string(0, 0, "Daftar kode kegiatan yang dipilih/diwajibkan")?;
	for (c, k) in ["Kode Kegiatan", "Program", "Sub Program", "Uraian"].iter().enumerate() {
		ws.write_string_with_format(1, c as u16, *k, &tebal)?;
	}
	ws.write_string(2, 0, "05.02.03.")?;
	ws.write_string(2, 1, "Standar Sarana dan Prasarana")?;
	ws.write_string(2, 2, "Pengembangan Perpustakaan")?;
	ws.write_string(2, 3, "Pengadaan Buku Teks Utama/Pendamping Peserta Didik")?;
	ws.set_column_width(0, 14)?;
	ws.set_column_width(3, 50)?;

	let ws = wb.add_worksheet().set_name("Matriks Kegiatan")?;
	ws.write_string(0, 0, "Matriks rancangan kegiatan (tandai bulan belanja dengan √ atau x)")?;
	let mut kolom = vec!["NO", "NAMA BARANG/KEGIATAN", "HARGA", "PENYEDIA"];
	kolom.extend(["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des", "KETERANGAN"]);
	for (c, k) in kolom.iter().enumerate() {
		ws.write_string_with_format(1, c as u16, *k, &tebal)?;
	}
	ws.write_string(2, 0, "KEGIATAN WAJIB")?;
	ws.write_string(3, 0, "1")?;
	ws.write_string(3, 1, "Sampul raport")?;
	ws.write_number(3, 2, 50000)?;
	ws.write_string(3, 13, "√")?;
	ws.set_column_width(1, 40)?;

	let ws = wb.add_worksheet().set_name("Lomba PMBK")?;
	ws.write_string(0, 0, "Daftar kegiatan dan pagu lomba PMBK. Baris tanpa pagu = judul kelompok; PESERTA kosong = sekolah tidak ikut cabang itu.")?;
	for (c, k) in ["NO", "JENIS KEGIATAN", "PESERTA", "PAGU"].iter().enumerate() {
		ws.write_string_with_format(1, c as u16, *k, &tebal)?;
	}
	let contoh: [(&str, &str, Option<f64>, Option<f64>); 6] = [
		("I", "Pelaksanaan Lomba FLSSN", None, None),
		("1", "Menyanyi Solo", Some(1.0), Some(160_000.0)),
		("2", "Tari Kreasi", None, Some(195_000.0)),
		("II", "Pelaksanaan Lomba O2SN", None, None),
		("1", "Atletik", Some(2.0), Some(185_000.0)),
		("2", "Sepak Bola mini", Some(5.0), Some(372_500.0)),
	];
	for (r, (no, nama, peserta, pagu)) in contoh.iter().enumerate() {
		let r = r as u32 + 2;
		ws.write_string(r, 0, *no)?;
		ws.write_string(r, 1, *nama)?;
		if let Some(p) = peserta {
			ws.write_number(r, 2, *p)?;
		}
		if let Some(p) = pagu {
			ws.write_number(r, 3, *p)?;
		}
	}
	ws.set_column_width(1, 36)?;

	wb.save(&target)?;
	Ok(target.display().to_string())
}

#[derive(Serialize, Deserialize)]
struct FilePaket {
	format: String,
	paket: Vec<Value>,
}

/// Simpan paket aturan ke file JSON supaya bisa dibagikan ke sekolah lain.
#[tauri::command(async)]
pub fn aturan_paket_export(path: String, paket: Vec<Value>) -> AppResult<String> {
	if paket.is_empty() {
		return Err(AppError::InvalidInput("tidak ada paket yang diekspor".into()));
	}
	let mut target = PathBuf::from(path.trim());
	if target.extension().is_none_or(|e| !e.eq_ignore_ascii_case("json")) {
		target.set_extension("json");
	}
	let isi = serde_json::to_string_pretty(&FilePaket { format: FORMAT_PAKET.into(), paket })
		.map_err(|e| AppError::InvalidInput(e.to_string()))?;
	std::fs::write(&target, isi)?;
	Ok(target.display().to_string())
}

/// Baca paket aturan dari file JSON hasil export. Validasi isi dilakukan di frontend.
#[tauri::command(async)]
pub fn aturan_paket_import(path: String) -> AppResult<Vec<Value>> {
	cek_ukuran(&path)?;
	let teks = std::fs::read_to_string(&path)?;
	let file: FilePaket = serde_json::from_str(&teks).map_err(|_| AppError::InvalidInput("file bukan paket aturan Lajur".into()))?;
	if file.format != FORMAT_PAKET {
		return Err(AppError::InvalidInput("file bukan paket aturan Lajur (format tidak dikenal)".into()));
	}
	Ok(file.paket)
}

#[cfg(test)]
mod tests {
	use super::*;

	/// Baca file Excel asli (dijalankan manual):
	#[test]
	fn template_terbaca_ulang() {
		let dir = std::env::temp_dir().join(format!("silajur-template-{}", std::process::id()));
		std::fs::create_dir_all(&dir).unwrap();
		let path = aturan_template_excel(dir.join("Template").display().to_string()).unwrap();
		let hasil = aturan_baca_excel(path).unwrap();
		let _ = std::fs::remove_dir_all(&dir);
		let jenis: Vec<&str> = hasil
			.lembar
			.iter()
			.map(|l| match &l.isi {
				crate::services::aturan_impor::IsiLembar::Kode { .. } => "kode",
				crate::services::aturan_impor::IsiLembar::Matriks { .. } => "matriks",
				crate::services::aturan_impor::IsiLembar::Porsi { .. } => "porsi",
				crate::services::aturan_impor::IsiLembar::Lomba { lomba } => {
					assert_eq!(lomba.len(), 4);
					assert_eq!((lomba[3].kelompok.as_str(), lomba[3].nama.as_str(), lomba[3].tarif), ("O2SN", "Sepak Bola mini", 372_500));
					"lomba"
				}
			})
			.collect();
		assert_eq!(jenis, ["porsi", "kode", "matriks", "lomba"]);
	}

	/// `SILAJUR_ATURAN_XLSX="path.xlsx" cargo test real_aturan_excel -- --ignored --nocapture`
	#[test]
	#[ignore]
	fn real_aturan_excel() {
		let path = std::env::var("SILAJUR_ATURAN_XLSX").expect("set SILAJUR_ATURAN_XLSX");
		let hasil = aturan_baca_excel(path).unwrap();
		println!("berkas: {}", hasil.berkas);
		for l in &hasil.lembar {
			let ringkas = match &l.isi {
				crate::services::aturan_impor::IsiLembar::Kode { kode } => format!("{} kode, pertama {:?}", kode.len(), kode.first()),
				crate::services::aturan_impor::IsiLembar::Matriks { baris } => format!(
					"{} baris, kelompok {:?}, contoh {:?}",
					baris.len(),
					baris.iter().map(|b| b.kelompok.as_str()).fold(Vec::<&str>::new(), |mut v, k| {
						if !v.contains(&k) {
							v.push(k);
						}
						v
					}),
					baris.first()
				),
				crate::services::aturan_impor::IsiLembar::Porsi { aturan } => format!("{} aturan", aturan.len()),
				crate::services::aturan_impor::IsiLembar::Lomba { lomba } => format!(
					"{} cabang lomba, total {}, kelompok {:?}",
					lomba.len(),
					lomba.iter().map(|l| l.tarif).sum::<i64>(),
					lomba.iter().map(|l| l.kelompok.as_str()).fold(Vec::<&str>::new(), |mut v, k| {
						if !v.contains(&k) {
							v.push(k);
						}
						v
					})
				),
			};
			println!("- {} | judul: {} | {}", l.nama_lembar, l.judul, ringkas);
		}
		println!("dilewati: {:?}", hasil.dilewati);
	}
}
