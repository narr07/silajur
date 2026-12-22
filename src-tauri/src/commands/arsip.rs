//! Simpan dokumen dari pratinjau cetak ke arsip (laptop + Google Drive), lihat arsip.rs & gdrive.rs.

use std::path::PathBuf;

use serde::Serialize;
use tauri_plugin_opener::OpenerExt;

use crate::arsip;
use crate::error::{AppError, AppResult};
use crate::gdrive::{self, BerkasDipilih};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HasilArsip {
	/// Jalur PDF di laptop, bila folder arsip laptop diisi.
	pub lokal: Option<String>,
	/// Tautan PDF di Google Drive, bila berhasil diunggah.
	pub drive: Option<String>,
	/// Unggah ke Drive gagal; PDF di laptop tetap tersimpan.
	pub galat_drive: Option<String>,
}

fn galat(e: String) -> AppError {
	AppError::Drive(e)
}

/// Buat PDF dari pratinjau cetak yang sedang tampil, lalu simpan ke `<root>/SiLajur/<segmen...>/<nama>.pdf`
/// di laptop dan/atau Google Drive. `folder_drive` = ID folder arsip yang dibagikan operator.
#[tauri::command]
pub async fn arsip_simpan(
	window: tauri::WebviewWindow,
	root_lokal: Option<String>,
	unggah_drive: bool,
	folder_drive: Option<String>,
	segmen: Vec<String>,
	nama: String,
) -> AppResult<HasilArsip> {
	let root = root_lokal.filter(|r| !r.trim().is_empty()).map(PathBuf::from);
	if root.is_none() && !unggah_drive {
		return Err(AppError::InvalidInput("Folder arsip belum diatur. Buka Pengaturan > Lainnya > Arsip dokumen.".into()));
	}
	let segmen = arsip::segmen_arsip(&segmen).map_err(AppError::InvalidInput)?;
	let nama = arsip::nama_pdf(&nama).map_err(AppError::InvalidInput)?;
	let pdf = arsip::cetak_pdf(&window).await.map_err(galat)?;

	let lokal = match &root {
		Some(r) => Some(arsip::simpan_lokal(r, &segmen, &nama, &pdf).map_err(galat)?.display().to_string()),
		None => None,
	};
	let (drive, galat_drive) = if unggah_drive {
		match gdrive::simpan_arsip(folder_drive.as_deref(), &segmen, &nama, pdf).await {
			Ok(t) => (Some(t), None),
			Err(e) if lokal.is_some() => (None, Some(e)),
			Err(e) => return Err(galat(e)),
		}
	} else {
		(None, None)
	};
	Ok(HasilArsip { lokal, drive, galat_drive })
}

/// Buka folder arsip di laptop (root, atau sub-folder `segmen` bila sudah ada) di File Explorer.
#[tauri::command]
pub async fn arsip_buka_lokal(app: tauri::AppHandle, root: String, segmen: Vec<String>) -> AppResult<()> {
	let root = PathBuf::from(root);
	let mut p = root.clone();
	if !segmen.is_empty() {
		for s in arsip::segmen_arsip(&segmen).map_err(AppError::InvalidInput)? {
			p.push(s);
		}
	}
	if !p.starts_with(&root) || !root.is_dir() {
		return Err(AppError::InvalidInput("Folder arsip di laptop tidak ditemukan.".into()));
	}
	while !p.is_dir() && p != root {
		p.pop();
	}
	app.opener()
		.open_path(p.display().to_string(), None::<&str>)
		.map_err(|e| galat(format!("Gagal membuka folder arsip: {e}")))
}

/// Pilih folder arsip yang dibagikan operator lewat Google Picker.
#[tauri::command]
pub async fn arsip_pilih_folder_drive(app: tauri::AppHandle) -> AppResult<BerkasDipilih> {
	gdrive::pilih_folder_arsip(&app).await.map_err(galat)
}

/// Buka root arsip di Google Drive (folder operator atau "Arsip Sekolah" milik akun ini).
#[tauri::command]
pub async fn arsip_buka_drive(app: tauri::AppHandle, folder_drive: Option<String>) -> AppResult<()> {
	let url = gdrive::url_root_arsip(folder_drive.as_deref()).await.map_err(galat)?;
	app.opener()
		.open_url(url, None::<&str>)
		.map_err(|e| galat(format!("Gagal membuka Google Drive di browser: {e}")))
}
