//! Arsip dokumen: PDF dari pratinjau cetak disimpan ke `<root>/SiLajur/<tahun>/<jenis>/<bulan>/<nama>.pdf`
//! di laptop, dan (lewat gdrive.rs) ke susunan yang sama di Google Drive.
//!
//! - PDF dibuat mesin cetak WebView2 (Chromium `Page.printToPDF`) dari halaman yang sedang tampil, jadi
//!   hasilnya sama dengan "Cetak", termasuk ukuran kertas & arah halaman dari `@page` tiap lembar.
//! - Nama folder & berkas dari frontend dibersihkan di sini; jalur akhir dipastikan tetap di dalam root.

use std::path::{Path, PathBuf};

/// Folder aplikasi di dalam root arsip (laptop & Drive); NIDATA memakai "NIDATA".
pub const FOLDER_APLIKASI: &str = "SiLajur";
const MAKS_PANJANG: usize = 120;
const NAMA_TERLARANG: [&str; 22] = [
	"CON", "PRN", "AUX", "NUL", "COM1", "COM2", "COM3", "COM4", "COM5", "COM6", "COM7", "COM8", "COM9", "LPT1", "LPT2", "LPT3", "LPT4",
	"LPT5", "LPT6", "LPT7", "LPT8", "LPT9",
];

/// Nama folder/berkas yang aman di Windows & Drive: tanpa `<>:"/\|?*` dan karakter kontrol, tidak diakhiri
/// titik/spasi, bukan nama perangkat Windows, maks. 120 karakter.
pub fn segmen_aman(s: &str) -> Result<String, String> {
	let bersih: String = s
		.chars()
		.map(|c| if c.is_control() || r#"<>:"/\|?*"#.contains(c) { ' ' } else { c })
		.collect::<String>()
		.split_whitespace()
		.collect::<Vec<_>>()
		.join(" ");
	let mut bersih: String = bersih.chars().take(MAKS_PANJANG).collect();
	while bersih.ends_with(['.', ' ']) {
		bersih.pop();
	}
	let dasar = bersih.split('.').next().unwrap_or("").to_ascii_uppercase();
	if bersih.is_empty() || bersih.chars().all(|c| c == '.') || NAMA_TERLARANG.contains(&dasar.as_str()) {
		return Err(format!("Nama folder/berkas arsip tidak valid: \"{s}\"."));
	}
	Ok(bersih)
}

/// Segmen folder arsip (tahun, jenis, bulan) yang sudah dibersihkan, diawali folder aplikasi.
pub fn segmen_arsip(segmen: &[String]) -> Result<Vec<String>, String> {
	if segmen.is_empty() || segmen.len() > 4 {
		return Err("Susunan folder arsip tidak valid.".to_string());
	}
	std::iter::once(Ok(FOLDER_APLIKASI.to_string())).chain(segmen.iter().map(|s| segmen_aman(s))).collect()
}

/// Nama berkas PDF arsip: dibersihkan dan berakhiran `.pdf`.
pub fn nama_pdf(nama: &str) -> Result<String, String> {
	let dasar = nama.trim().strip_suffix(".pdf").unwrap_or(nama.trim());
	Ok(format!("{}.pdf", segmen_aman(dasar)?))
}

/// Jalur berkas di laptop: `<root>/<segmen...>/<nama>`. Root harus folder yang sudah ada.
pub fn jalur_lokal(root: &Path, segmen: &[String], nama: &str) -> Result<PathBuf, String> {
	if !root.is_absolute() || !root.is_dir() {
		return Err("Folder arsip di laptop tidak ditemukan. Pilih ulang di Pengaturan > Lainnya > Arsip dokumen.".to_string());
	}
	let mut p = root.to_path_buf();
	for s in segmen {
		p.push(s);
	}
	p.push(nama);
	// Segmen sudah dibersihkan (tanpa pemisah jalur), jadi ini hanya pengaman terakhir.
	if !p.starts_with(root) {
		return Err("Jalur arsip keluar dari folder root.".to_string());
	}
	Ok(p)
}

/// Tulis PDF ke laptop; folder dibuat bila belum ada, berkas bernama sama ditimpa.
pub fn simpan_lokal(root: &Path, segmen: &[String], nama: &str, isi: &[u8]) -> Result<PathBuf, String> {
	let p = jalur_lokal(root, segmen, nama)?;
	if let Some(induk) = p.parent() {
		std::fs::create_dir_all(induk).map_err(|e| format!("Gagal membuat folder arsip: {e}"))?;
	}
	std::fs::write(&p, isi).map_err(|e| format!("Gagal menyimpan PDF arsip (berkas sedang dibuka?): {e}"))?;
	Ok(p)
}

/// Cetak halaman yang sedang tampil di jendela menjadi PDF (mesin cetak WebView2).
#[cfg(windows)]
pub async fn cetak_pdf(window: &tauri::WebviewWindow) -> Result<Vec<u8>, String> {
	use base64::Engine;
	use webview2_com::CallDevToolsProtocolMethodCompletedHandler;
	use windows_core::{HSTRING, PCWSTR};

	let (tx, rx) = tokio::sync::oneshot::channel::<Result<String, String>>();
	window
		.with_webview(move |pw| {
			let kirim = |r: Result<String, String>, tx: tokio::sync::oneshot::Sender<_>| {
				let _ = tx.send(r);
			};
			// SAFETY: dipanggil di thread UI WebView2 lewat with_webview; COM objek dipakai sesuai API-nya.
			let core = match unsafe { pw.controller().CoreWebView2() } {
				Ok(c) => c,
				Err(e) => return kirim(Err(format!("WebView tidak siap: {e}")), tx),
			};
			let tx = std::sync::Mutex::new(Some(tx));
			let handler = CallDevToolsProtocolMethodCompletedHandler::create(Box::new(move |hasil, json| {
				if let Some(tx) = tx.lock().ok().and_then(|mut t| t.take()) {
					let _ = tx.send(hasil.map(|_| json).map_err(|e| format!("Mesin cetak gagal membuat PDF: {e}")));
				}
				Ok(())
			}));
			let metode = HSTRING::from("Page.printToPDF");
			let param = HSTRING::from(r#"{"printBackground":true,"preferCSSPageSize":true,"displayHeaderFooter":false}"#);
			// SAFETY: string HSTRING hidup sampai panggilan selesai; handler dipegang WebView2 sampai dipanggil.
			let _ = unsafe { core.CallDevToolsProtocolMethod(PCWSTR(metode.as_ptr()), PCWSTR(param.as_ptr()), &handler) };
		})
		.map_err(|e| format!("Gagal mengakses jendela untuk membuat PDF: {e}"))?;

	let json = tokio::time::timeout(std::time::Duration::from_secs(120), rx)
		.await
		.map_err(|_| "Membuat PDF terlalu lama (lebih dari 2 menit).".to_string())?
		.map_err(|_| "Mesin cetak berhenti sebelum PDF selesai.".to_string())??;
	let v: serde_json::Value = serde_json::from_str(&json).map_err(|e| format!("Hasil PDF tidak dikenali: {e}"))?;
	let data = v["data"].as_str().ok_or_else(|| "Hasil PDF kosong.".to_string())?;
	base64::engine::general_purpose::STANDARD
		.decode(data)
		.map_err(|e| format!("Hasil PDF rusak: {e}"))
}

#[cfg(not(windows))]
pub async fn cetak_pdf(_window: &tauri::WebviewWindow) -> Result<Vec<u8>, String> {
	Err("Simpan ke arsip hanya tersedia di Windows.".to_string())
}

#[cfg(test)]
mod tests {
	use super::*;

	#[test]
	fn nama_dibersihkan_untuk_windows_dan_drive() {
		assert_eq!(segmen_aman("BNU17 - Konsumsi: rapat/komite?").unwrap(), "BNU17 - Konsumsi rapat komite");
		assert_eq!(segmen_aman("  01  Januari.. ").unwrap(), "01 Januari");
		assert!(segmen_aman("..").is_err());
		assert!(segmen_aman("con").is_err());
		assert!(segmen_aman("  ").is_err());
		assert_eq!(nama_pdf("005/BA.12/SDN/2027 Berita Acara").unwrap(), "005 BA.12 SDN 2027 Berita Acara.pdf");
		assert_eq!(nama_pdf("Laporan.pdf").unwrap(), "Laporan.pdf");
		assert_eq!(segmen_arsip(&["2027".into(), "SPJ".into()]).unwrap(), ["SiLajur", "2027", "SPJ"]);
		assert!(segmen_arsip(&[]).is_err());
	}

	#[test]
	fn pdf_disimpan_di_dalam_root() {
		let dir = tempfile::tempdir().unwrap();
		let seg = segmen_arsip(&["2027".into(), "SPJ".into(), "01 Januari".into()]).unwrap();
		let p = simpan_lokal(dir.path(), &seg, "BNU01.pdf", b"%PDF-1.7").unwrap();
		assert!(p.ends_with("SiLajur/2027/SPJ/01 Januari/BNU01.pdf"));
		assert_eq!(std::fs::read(&p).unwrap(), b"%PDF-1.7");
		assert!(jalur_lokal(Path::new("relatif"), &seg, "a.pdf").is_err());
	}
}
