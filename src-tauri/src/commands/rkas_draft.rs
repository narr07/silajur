//! Penganggaran RKAS: draft lokal dengan versi Awal, Perubahan, dan Pergeseran.

use std::collections::HashMap;

use rust_xlsxwriter::Workbook;
use serde::Serialize;
use tauri::State;

use super::export::kertas_kerja_sheet;
use super::rkas::KertasKerja;
use crate::error::{validate_year, AppError, AppResult};
use crate::export::xlsx::add_table_sheet;
use crate::repo::app::rkas_draft::{Draft, DraftItem};
use crate::repo::arkas::rkas::{CekUraian, KatalogBarang};
use crate::repo::arkas::{queries, rkas};
use crate::services::rkas_excel::{self, LembarRkas};
use crate::state::AppState;

fn validate_id(id: &str) -> AppResult<&str> {
	let id = id.trim();
	if id.is_empty() || id.len() > 64 || !id.chars().all(|c| c.is_ascii_alphanumeric()) {
		return Err(AppError::InvalidInput("id draft tidak valid".into()));
	}
	Ok(id)
}

fn clean_name(nama: &str) -> AppResult<String> {
	let n = nama.trim();
	if n.is_empty() || n.chars().count() > 100 {
		return Err(AppError::InvalidInput("nama draft wajib diisi (maks. 100 karakter)".into()));
	}
	Ok(n.to_string())
}

#[tauri::command(async)]
pub fn rkas_draft_list(state: State<'_, AppState>, year: i32) -> AppResult<Vec<Draft>> {
	state.app_db().drafts(validate_year(year)?)
}

/// Draft "Awal" dari RKAS yang berlaku di ARKAS (ARKAS hanya dibaca).
///
/// `sumber_tahun` = tahun RKAS ARKAS yang disalin; kosong = tahun draft. Untuk merencanakan
/// tahun depan (RKAS-nya belum disahkan), salin RKAS tahun berjalan sebagai dasar.
#[tauri::command(async)]
pub fn rkas_draft_from_arkas(
	state: State<'_, AppState>,
	year: i32,
	fund: i64,
	nama: String,
	sumber_tahun: Option<i32>,
) -> AppResult<String> {
	let year = validate_year(year)?;
	let sumber_tahun = validate_year(sumber_tahun.unwrap_or(year))?;
	let nama = clean_name(&nama)?;
	let items = state.with_arkas(|db| rkas::rkas_items(db, sumber_tahun))?;
	let items: Vec<DraftItem> = items
		.into_iter()
		.filter(|i| i.fund_id == fund)
		.map(|i| {
			let mut volume_bulan = i.volume_bulan;
			// Bila volume per bulan kosong tetapi ada rupiah, turunkan dari rupiah / harga.
			if volume_bulan.iter().sum::<f64>() == 0.0 && i.harga_satuan > 0 {
				for (v, rp) in volume_bulan.iter_mut().zip(i.bulan.iter()) {
					*v = *rp as f64 / i.harga_satuan as f64;
				}
			}
			DraftItem {
				id: String::new(),
				urutan: 0,
				kode_kegiatan: i.kode_kegiatan,
				kode_rekening: i.kode_rekening,
				uraian: i.uraian,
				satuan: i.satuan,
				harga_satuan: i.harga_satuan,
				volume_bulan,
				sumber_id_rapbs: Some(i.id_rapbs),
				rumus_volume: None,
			}
		})
		.collect();
	if items.is_empty() {
		return Err(AppError::InvalidInput(format!(
			"RKAS {sumber_tahun} sumber dana ini belum ada atau belum disahkan di ARKAS. \
			 Pakai RKAS tahun lain sebagai dasar, atau mulai dari draft kosong."
		)));
	}
	state.app_db().draft_create(year, fund, &nama, "awal", None, &items)
}

/// Draft "Awal" kosong, diisi item satu per satu (mis. rencana tahun depan dari nol).
#[tauri::command(async)]
pub fn rkas_draft_empty(state: State<'_, AppState>, year: i32, fund: i64, nama: String) -> AppResult<String> {
	let year = validate_year(year)?;
	let nama = clean_name(&nama)?;
	state.app_db().draft_create(year, fund, &nama, "awal", None, &[])
}

/// Salin draft menjadi versi Perubahan atau Pergeseran.
#[tauri::command(async)]
pub fn rkas_draft_copy(state: State<'_, AppState>, id: String, jenis: String, nama: String) -> AppResult<String> {
	let id = validate_id(&id)?;
	if jenis != "perubahan" && jenis != "pergeseran" {
		return Err(AppError::InvalidInput("jenis harus perubahan atau pergeseran".into()));
	}
	let nama = clean_name(&nama)?;
	let mut db = state.app_db();
	let source = db.draft_get(id)?.ok_or_else(|| AppError::InvalidInput("draft tidak ditemukan".into()))?;
	let items = db.draft_items(id)?;
	let baru = db.draft_create(source.tahun, source.sumber_dana, &nama, &jenis, Some(id), &items)?;
	db.draft_salin_data(id, &baru)?;
	Ok(baru)
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DraftDetail {
	pub draft: Draft,
	pub items: Vec<DraftItem>,
	pub parent: Option<Draft>,
	pub kode_names: HashMap<String, String>,
	pub rekening_names: HashMap<String, String>,
	/// Kegiatan dan rekening yang bisa dipilih di ARKAS untuk tahun draft (kosong = tidak terbaca).
	pub kegiatan_arkas: HashMap<String, String>,
	pub rekening_arkas: HashMap<String, String>,
	/// Hasil cek uraian dan harga tiap item (per id item) terhadap daftar ARKAS.
	pub cek_uraian: HashMap<String, CekUraian>,
	/// Tahun daftar uraian ARKAS yang dipakai untuk pengecekan.
	pub tahun_uraian: Option<i64>,
	pub fund_name: String,
	/// Pagu anggaran sumber dana ini di ARKAS untuk tahun draft (None = belum ada anggarannya).
	pub pagu_arkas: Option<PaguArkas>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PaguArkas {
	pub jumlah: i64,
	/// Anggaran sudah disetujui; bila belum, yang dipakai revisi terbaru.
	pub disetujui: bool,
	pub revisi: i64,
}

/// Pagu dari anggaran yang berlaku (disetujui, revisi tertinggi), atau revisi terbaru bila belum ada
/// yang disetujui. Sama dengan pagu di Dashboard.
fn pagu_dari_anggaran(list: &[rkas::AnggaranInfo], fund: i64) -> Option<PaguArkas> {
	let aktif = rkas::active_anggaran(list).into_iter().find(|a| a.fund_id == fund);
	let a = aktif.or_else(|| list.iter().filter(|a| a.fund_id == fund).max_by_key(|a| a.is_revisi))?;
	(a.jumlah > 0).then_some(PaguArkas { jumlah: a.jumlah, disetujui: a.is_approve, revisi: a.is_revisi })
}

/// Cocokkan semua item berekening dengan daftar uraian ARKAS; daftar tiap rekening disusun sekali.
fn cek_item(katalog: &KatalogBarang, tahun: i32, items: &[DraftItem]) -> HashMap<String, CekUraian> {
	if katalog.tahun_daftar(tahun).is_none() {
		return HashMap::new();
	}
	let mut daftar = HashMap::new();
	items
		.iter()
		.filter_map(|it| {
			let rekening = it.kode_rekening.as_deref()?;
			let pilihan = daftar.entry(rekening).or_insert_with(|| katalog.uraian(tahun, rekening));
			Some((it.id.clone(), rkas::cek_uraian(pilihan, &it.uraian, it.satuan.as_deref(), it.harga_satuan)))
		})
		.collect()
}

#[tauri::command(async)]
pub fn rkas_draft_detail(state: State<'_, AppState>, id: String) -> AppResult<DraftDetail> {
	let id = validate_id(&id)?;
	let (draft, items, parent) = {
		let db = state.app_db();
		let draft = db.draft_get(id)?.ok_or_else(|| AppError::InvalidInput("draft tidak ditemukan".into()))?;
		let parent = match &draft.dari {
			Some(p) => db.draft_get(p)?,
			None => None,
		};
		(draft.clone(), db.draft_items(id)?, parent)
	};
	let (kode_names, rekening_names, fund_name, pagu_arkas) = state
		.with_arkas(|db| {
			let funds = queries::fund_sources(db, draft.tahun)?;
			Ok((
				rkas::kode_names(db, draft.tahun)?,
				rkas::rekening_names(db, draft.tahun)?,
				funds.into_iter().find(|f| f.id == draft.sumber_dana).map(|f| f.name).unwrap_or_default(),
				pagu_dari_anggaran(&rkas::anggaran_list(db, draft.tahun)?, draft.sumber_dana),
			))
		})
		.unwrap_or_default();
	// Dibaca terpisah supaya draft tetap terbuka bila referensi ini tidak ada di versi ARKAS lain.
	let kegiatan_arkas = state.with_arkas(|db| rkas::kegiatan_berlaku(db, draft.tahun, draft.sumber_dana)).unwrap_or_default();
	let rekening_arkas = state.with_arkas(|db| rkas::rekening_berlaku(db, draft.tahun)).unwrap_or_default();
	let (cek_uraian, tahun_uraian) =
		state.with_arkas(rkas::katalog_barang).map(|k| (cek_item(&k, draft.tahun, &items), k.tahun_daftar(draft.tahun))).unwrap_or_default();
	Ok(DraftDetail {
		draft,
		items,
		parent,
		kode_names,
		rekening_names,
		kegiatan_arkas,
		rekening_arkas,
		cek_uraian,
		tahun_uraian,
		fund_name,
		pagu_arkas,
	})
}

#[tauri::command(async)]
pub fn rkas_draft_item_save(state: State<'_, AppState>, draft_id: String, item: DraftItem) -> AppResult<String> {
	state.app_db().draft_item_save(validate_id(&draft_id)?, &item)
}

#[tauri::command(async)]
pub fn rkas_draft_item_delete(state: State<'_, AppState>, draft_id: String, item_id: String) -> AppResult<()> {
	state.app_db().draft_item_delete(validate_id(&draft_id)?, validate_id(&item_id)?)
}

#[tauri::command(async)]
pub fn rkas_draft_rename(state: State<'_, AppState>, id: String, nama: String) -> AppResult<()> {
	state.app_db().draft_rename(validate_id(&id)?, &clean_name(&nama)?)
}

/// Jumlah siswa kelas 1..6 draft; volume item berumus dihitung ulang. Kembali: item yang berubah.
#[tauri::command(async)]
pub fn rkas_draft_set_siswa(state: State<'_, AppState>, id: String, siswa: Option<Vec<u32>>) -> AppResult<usize> {
	state.app_db().draft_set_siswa(validate_id(&id)?, siswa.as_deref())
}

/// Pagu manual draft; `pagu` kosong = kembali memakai pagu anggaran ARKAS.
#[tauri::command(async)]
pub fn rkas_draft_set_pagu(state: State<'_, AppState>, id: String, pagu: Option<i64>) -> AppResult<()> {
	state.app_db().draft_set_pagu(validate_id(&id)?, pagu)
}

#[tauri::command(async)]
pub fn rkas_draft_delete(state: State<'_, AppState>, id: String) -> AppResult<()> {
	state.app_db().draft_delete(validate_id(&id)?)
}

#[tauri::command(async)]
pub fn rkas_draft_export_xlsx(state: State<'_, AppState>, id: String, path: String) -> AppResult<String> {
	let detail = rkas_draft_detail(state.clone(), id)?;
	let mut target = std::path::PathBuf::from(path.trim());
	if target.extension().is_none_or(|e| !e.eq_ignore_ascii_case("xlsx")) {
		target.set_extension("xlsx");
	}
	let items = detail
		.items
		.iter()
		.map(|i| {
			let bulan = i.volume_bulan.map(|v| (v * i.harga_satuan as f64).round() as i64);
			rkas::RkasItem {
				id_rapbs: i.id.clone(),
				fund_id: detail.draft.sumber_dana,
				fund_name: detail.fund_name.clone(),
				kode_kegiatan: i.kode_kegiatan.clone(),
				kode_rekening: i.kode_rekening.clone(),
				uraian: i.uraian.clone(),
				satuan: i.satuan.clone(),
				volume: i.volume(),
				harga_satuan: i.harga_satuan,
				jumlah: i.jumlah(),
				bulan,
				volume_bulan: i.volume_bulan,
			}
		})
		.collect();
	let kk = KertasKerja {
		year: detail.draft.tahun,
		anggaran: Vec::new(),
		items,
		kode_names: detail.kode_names.clone(),
		rekening_names: detail.rekening_names.clone(),
	};
	let school = state.with_arkas(|db| queries::school_info(db, Some(detail.draft.tahun))).unwrap_or_default();
	let mut sheet = kertas_kerja_sheet(&kk, &school, &detail.fund_name);
	sheet.title = "DRAFT RKAS";
	sheet.subtitle = format!("{} — TAHUN ANGGARAN {}", detail.draft.nama.to_uppercase(), detail.draft.tahun);
	let mut wb = Workbook::new();
	add_table_sheet(&mut wb, &sheet)?;
	wb.save(&target)?;
	Ok(target.display().to_string())
}

/// Hasil baca kertas kerja RKAS dari Excel, beserta referensi ARKAS untuk mencocokkan kode.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ImporRkasExcel {
	pub berkas: String,
	pub lembar: Vec<LembarRkas>,
	/// Kode kegiatan → uraian dari ARKAS (tahun draft).
	pub kode_names: HashMap<String, String>,
	/// Kode rekening → nama rekening dari ARKAS (tahun draft).
	pub rekening_names: HashMap<String, String>,
	/// Jumlah siswa kelas 1..6 dari lembar data sekolah (baris "Kelas 1".."Kelas 6"), bila ada.
	pub siswa: Option<Vec<u32>>,
}

const BATAS_EXCEL: u64 = 30 * 1024 * 1024;

/// Baca semua lembar kertas kerja RKAS di file Excel. File tidak diubah.
#[tauri::command(async)]
pub fn rkas_draft_baca_excel(state: State<'_, AppState>, path: String, year: i32) -> AppResult<ImporRkasExcel> {
	let year = validate_year(year)?;
	if std::fs::metadata(&path)?.len() > BATAS_EXCEL {
		return Err(AppError::InvalidInput("file terlalu besar (maks. 30 MB)".into()));
	}
	let rkas_excel::BerkasRkas { lembar, siswa } = rkas_excel::baca_berkas(&path)?;
	if lembar.is_empty() {
		return Err(AppError::InvalidInput(
			"tidak ada lembar kertas kerja RKAS yang dikenali. Lembar harus punya judul kolom Uraian, Volume, Satuan, dan Harga".into(),
		));
	}
	let (kode_names, rekening_names) = state
		.with_arkas(|db| Ok((rkas::kode_names(db, year)?, rkas::rekening_names(db, year)?)))
		.unwrap_or_default();
	let berkas = std::path::Path::new(&path).file_stem().map(|s| s.to_string_lossy().to_string()).unwrap_or_default();
	Ok(ImporRkasExcel { berkas, lembar, kode_names, rekening_names, siswa })
}

/// Draft "Awal" dari item yang sudah dipilih dan dicocokkan di layar impor Excel.
#[tauri::command(async)]
pub fn rkas_draft_from_items(
	state: State<'_, AppState>,
	year: i32,
	fund: i64,
	nama: String,
	items: Vec<DraftItem>,
	siswa: Option<Vec<u32>>,
) -> AppResult<String> {
	let year = validate_year(year)?;
	let nama = clean_name(&nama)?;
	if items.is_empty() {
		return Err(AppError::InvalidInput("tidak ada item untuk dibuat draft".into()));
	}
	if items.len() > 5000 {
		return Err(AppError::InvalidInput("item terlalu banyak (maks. 5000)".into()));
	}
	for (i, it) in items.iter().enumerate() {
		it.validate().map_err(|e| AppError::InvalidInput(format!("item ke-{} ({}): {e}", i + 1, it.uraian)))?;
	}
	let mut db = state.app_db();
	let id = db.draft_create(year, fund, &nama, "awal", None, &items)?;
	if let Some(s) = siswa.filter(|s| s.iter().any(|n| *n > 0)) {
		db.draft_set_siswa(&id, Some(&s))?;
	}
	Ok(id)
}

#[cfg(test)]
mod tests {
	use super::*;

	fn anggaran(fund: i64, revisi: i64, approve: bool, jumlah: i64) -> rkas::AnggaranInfo {
		rkas::AnggaranInfo {
			id_anggaran: format!("{fund}-{revisi}"),
			fund_id: fund,
			fund_name: String::new(),
			is_revisi: revisi,
			is_approve: approve,
			is_pengesahan: approve,
			alasan_penolakan: None,
			jumlah,
			tanggal_pengesahan: None,
		}
	}

	#[test]
	fn pagu_dari_anggaran_arkas() {
		// Revisi 1 belum disetujui: yang berlaku tetap revisi 0 yang disetujui.
		let list = [anggaran(1, 0, true, 100_280_000), anggaran(1, 1, false, 101_200_000), anggaran(2, 0, false, 5_000_000)];
		let p = pagu_dari_anggaran(&list, 1).unwrap();
		assert_eq!((p.jumlah, p.disetujui, p.revisi), (100_280_000, true, 0));
		// Belum ada yang disetujui: pakai revisi terbaru, ditandai belum disetujui.
		let p = pagu_dari_anggaran(&list, 2).unwrap();
		assert_eq!((p.jumlah, p.disetujui), (5_000_000, false));
		assert!(pagu_dari_anggaran(&list, 3).is_none());
		assert!(pagu_dari_anggaran(&[anggaran(1, 0, true, 0)], 1).is_none(), "pagu 0 dianggap belum diisi");
	}
}
