use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex, MutexGuard};

use crate::error::{AppError, AppResult};
use crate::repo::app::AppDb;
use crate::repo::arkas::ArkasDb;

pub struct AppState {
	pub arkas: Arc<Mutex<Option<ArkasDb>>>,
	/// Koneksi ARKAS baru sedang disiapkan di latar belakang.
	menyegarkan: Arc<AtomicBool>,
	pub app_db: Mutex<AppDb>,
	/// Folder data aplikasi (%APPDATA%\id.sibos.app).
	pub data_dir: PathBuf,
	/// Diset oleh `siplah_sync_cancel`; diperiksa sinkronisasi SIPLah di tiap halaman.
	pub siplah_cancel: AtomicBool,
}

impl AppState {
	pub fn new(app_db: AppDb, data_dir: PathBuf) -> Self {
		Self { arkas: Arc::default(), menyegarkan: Arc::default(), app_db: Mutex::new(app_db), data_dir, siplah_cancel: AtomicBool::new(false) }
	}

	pub fn nota_dir(&self) -> PathBuf {
		self.data_dir.join("nota")
	}

	pub fn db_path(&self) -> PathBuf {
		if self.data_dir.join("silajur.db").exists() || !self.data_dir.join("sibos.db").exists() { self.data_dir.join("silajur.db") } else { self.data_dir.join("sibos.db") }
	}

	pub fn app_db(&self) -> MutexGuard<'_, AppDb> {
		self.app_db.lock().unwrap_or_else(|e| e.into_inner())
	}

	pub fn arkas_guard(&self) -> MutexGuard<'_, Option<ArkasDb>> {
		self.arkas.lock().unwrap_or_else(|e| e.into_inner())
	}

	/// Jalankan fungsi dengan koneksi ARKAS yang aktif.
	pub fn with_arkas<T>(&self, f: impl FnOnce(&ArkasDb) -> AppResult<T>) -> AppResult<T> {
		let guard = self.arkas_guard();
		let db = guard.as_ref().ok_or(AppError::ArkasNotConnected)?;
		if db.berubah() {
			self.segarkan_arkas(db);
		}
		f(db)
	}

	/// File ARKAS berubah: buka koneksi baru (dan muat katalognya) di latar belakang, lalu tukar.
	/// Sampai siap, koneksi lama tetap dipakai, jadi tidak ada yang menunggu.
	fn segarkan_arkas(&self, db: &ArkasDb) {
		if self.menyegarkan.swap(true, Ordering::SeqCst) {
			return;
		}
		let (arkas, menyegarkan) = (self.arkas.clone(), self.menyegarkan.clone());
		let (path, key, ada_katalog) = (db.source_path.clone(), db.key.clone(), db.katalog.get().is_some());
		std::thread::spawn(move || {
			if let Ok(baru) = ArkasDb::open(&path, &key) {
				if ada_katalog {
					let _ = crate::repo::arkas::rkas::katalog_barang(&baru);
				}
				let mut guard = arkas.lock().unwrap_or_else(|e| e.into_inner());
				// Pengguna bisa saja sudah memutus atau pindah file selama koneksi baru disiapkan.
				if guard.as_ref().is_some_and(|d| d.source_path == path) {
					*guard = Some(baru);
				}
			}
			menyegarkan.store(false, Ordering::SeqCst);
		});
	}
}
