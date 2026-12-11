//! Baca aturan/referensi anggaran dari lembar Excel (kabupaten, provinsi, atau sumber lain).
//!
//! Tiga bentuk lembar dikenali dari baris judul kolomnya:
//! - Daftar kode kegiatan: kolom "Kode Kegiatan" + "Uraian" (opsional "Program", "Sub Program").
//! - Matriks kegiatan: kolom "Nama Barang/Kegiatan" + kolom bulan Jan..Des (sel terisi = bulan belanja).
//! - Aturan porsi: kolom "Nama", "Batas" (Minimal/Maksimal), "Persen", lalu kriteria
//!   "Kode Kegiatan", "Kode Rekening", "Kata", "Induk", "Catatan".
//! - Daftar lomba (PMBK kecamatan): kolom "Jenis Kegiatan" + "Peserta" + "Pagu"; baris judul
//!   tanpa pagu (mis. "Pelaksanaan Lomba FLSSN") menjadi kelompok lomba, baris "JUMLAH" menutupnya.
//!
//! Fungsi di sini murni (grid teks → data) supaya bisa dites tanpa file Excel.

use serde::Serialize;

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct KodeRef {
	pub kode: String,
	pub program: String,
	pub sub_program: String,
	pub uraian: String,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct BarisMatriks {
	/// Judul kelompok terakhir di atas baris ini (mis. "KEBIJAKAN PEMERINTAH DAERAH"); kosong = umum.
	pub kelompok: String,
	pub no: String,
	pub nama: String,
	/// Nama kegiatan induk untuk baris rincian (a., b., ...) tanpa nomor.
	pub induk: Option<String>,
	pub harga: Option<i64>,
	pub penyedia: String,
	/// Bulan yang ditandai, 1..=12.
	pub bulan: Vec<u8>,
	pub keterangan: String,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct BarisPorsi {
	pub nama: String,
	/// "min" atau "maks".
	pub jenis: String,
	pub persen: f64,
	pub kegiatan: Vec<String>,
	pub rekening: Vec<String>,
	pub kata: Vec<String>,
	/// Nama aturan induk bila baris ini rincian.
	pub induk: Option<String>,
	pub catatan: String,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct BarisLomba {
	/// Kelompok lomba, mis. "FLSSN", "Sapta Lomba PAI".
	pub kelompok: String,
	/// Cabang lomba, mis. "Menyanyi Solo".
	pub nama: String,
	/// Peserta per cabang (bawaan).
	pub peserta: f64,
	/// Biaya kegiatan per cabang yang diikuti.
	pub tarif: i64,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase", tag = "jenis")]
pub enum IsiLembar {
	#[serde(rename = "kode")]
	Kode { kode: Vec<KodeRef> },
	#[serde(rename = "matriks")]
	Matriks { baris: Vec<BarisMatriks> },
	#[serde(rename = "porsi")]
	Porsi { aturan: Vec<BarisPorsi> },
	#[serde(rename = "lomba")]
	Lomba { lomba: Vec<BarisLomba> },
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct LembarImpor {
	pub nama_lembar: String,
	/// Teks di atas baris judul kolom (mis. "MATRIK RANCANGAN ARKAS TAHUN ANGGARAN 2027").
	pub judul: String,
	#[serde(flatten)]
	pub isi: IsiLembar,
}

/// Rapikan teks sel: spasi ganda/baris baru jadi satu spasi.
fn rapi(s: &str) -> String {
	s.split_whitespace().collect::<Vec<_>>().join(" ")
}

fn kunci(s: &str) -> String {
	rapi(s).to_lowercase()
}

/// "05.02.03" / "05.02.03." → "05.02.03."; selain pola kode kegiatan → None.
pub fn kode_kegiatan(s: &str) -> Option<String> {
	let t = s.trim().trim_end_matches('.');
	let seg: Vec<&str> = t.split('.').collect();
	if seg.is_empty() || seg.len() > 4 || seg.iter().any(|x| x.is_empty() || x.len() > 3 || !x.chars().all(|c| c.is_ascii_digit())) {
		return None;
	}
	Some(format!("{t}."))
}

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
	&["nov", "nopember", "november"],
	&["des", "desember", "dec"],
];

fn bulan_ke(s: &str) -> Option<u8> {
	let k = kunci(s).trim_end_matches('.').to_string();
	BULAN.iter().position(|alias| alias.contains(&k.as_str())).map(|i| i as u8 + 1)
}

fn cari_kolom(baris: &[String], cocok: impl Fn(&str) -> bool) -> Option<usize> {
	baris.iter().position(|c| cocok(&kunci(c)))
}

/// Teks pertama yang terisi di atas baris judul kolom.
fn judul_di_atas(grid: &[Vec<String>], header: usize) -> String {
	grid[..header].iter().flat_map(|r| r.iter()).map(|c| rapi(c)).find(|c| !c.is_empty()).unwrap_or_default()
}

fn sel(grid_row: &[String], col: Option<usize>) -> String {
	col.and_then(|c| grid_row.get(c)).map(|s| rapi(s)).unwrap_or_default()
}

/// Angka rupiah dari teks sel ("50000", "50.000", "Rp 50.000", "50000.0"); None bila bukan angka.
fn rupiah(s: &str) -> Option<i64> {
	let t = s.trim().trim_start_matches("Rp").trim();
	if t.is_empty() {
		return None;
	}
	if let Ok(f) = t.parse::<f64>() {
		return Some(f.round() as i64);
	}
	let digit: String = t.chars().filter(|c| c.is_ascii_digit()).collect();
	if digit.is_empty() || t.chars().any(|c| c.is_alphabetic()) {
		return None;
	}
	digit.parse().ok()
}

fn persen(s: &str) -> Option<f64> {
	let t = s.trim().trim_end_matches('%').trim().replace(',', ".");
	let v: f64 = t.parse().ok()?;
	// Sel berformat persen di Excel tersimpan sebagai pecahan (0,1 = 10%).
	Some(if v > 0.0 && v <= 1.0 && !s.contains('%') { v * 100.0 } else { v })
}

fn daftar(s: &str) -> Vec<String> {
	s.split([',', ';', '\n']).map(|x| x.trim().to_string()).filter(|x| !x.is_empty()).collect()
}

fn baca_kode(grid: &[Vec<String>], header: usize) -> Vec<KodeRef> {
	let h = &grid[header];
	let c_kode = cari_kolom(h, |c| c == "kode kegiatan" || c == "kode");
	let c_sub = cari_kolom(h, |c| c.starts_with("sub program") || c == "komponen");
	let c_prog = cari_kolom(h, |c| c == "program" || c == "standar");
	let c_uraian = cari_kolom(h, |c| c.starts_with("uraian") || c == "nama kegiatan");
	let mut hasil: Vec<KodeRef> = Vec::new();
	for r in &grid[header + 1..] {
		let Some(kode) = kode_kegiatan(&sel(r, c_kode)) else { continue };
		if hasil.iter().any(|k| k.kode == kode) {
			continue;
		}
		hasil.push(KodeRef { kode, program: sel(r, c_prog), sub_program: sel(r, c_sub), uraian: sel(r, c_uraian) });
	}
	hasil
}

fn baca_matriks(grid: &[Vec<String>], header: usize) -> Vec<BarisMatriks> {
	let h = &grid[header];
	let c_no = cari_kolom(h, |c| c == "no" || c == "no." || c == "nomor");
	let c_nama = cari_kolom(h, |c| c.starts_with("nama barang") || c.starts_with("nama kegiatan") || c == "kegiatan" || c == "uraian");
	let c_harga = cari_kolom(h, |c| c.starts_with("harga"));
	let c_penyedia = cari_kolom(h, |c| c.starts_with("penyedia"));
	let c_ket = cari_kolom(h, |c| c.starts_with("keterangan"));
	// Baris nama bulan bisa di baris judul atau beberapa baris di bawahnya (judul kolom bertingkat).
	let (mulai, kolom_bulan) = (header..grid.len().min(header + 4))
		.map(|i| (i, grid[i].iter().enumerate().filter_map(|(c, s)| bulan_ke(s).map(|b| (c, b))).collect::<Vec<_>>()))
		.find(|(_, b)| b.len() >= 6)
		.map(|(i, b)| (i + 1, b))
		.unwrap_or((header + 1, Vec::new()));

	let mut hasil = Vec::new();
	let mut kelompok = String::new();
	let mut induk: Option<String> = None;
	for r in &grid[mulai..] {
		let no = sel(r, c_no);
		let nama = sel(r, c_nama);
		if nama.is_empty() {
			// Judul kelompok: teks di kolom nomor tanpa nama kegiatan.
			if !no.is_empty() && no.parse::<f64>().is_err() {
				kelompok = no;
				induk = None;
			}
			continue;
		}
		let bulan: Vec<u8> = kolom_bulan.iter().filter(|(c, _)| r.get(*c).is_some_and(|s| !s.trim().is_empty())).map(|(_, b)| *b).collect();
		let bernomor = !no.is_empty();
		hasil.push(BarisMatriks {
			kelompok: kelompok.clone(),
			no: no.clone(),
			nama: nama.clone(),
			induk: if bernomor { None } else { induk.clone() },
			harga: rupiah(&sel(r, c_harga)).filter(|v| *v > 0),
			penyedia: sel(r, c_penyedia),
			bulan,
			keterangan: sel(r, c_ket),
		});
		if bernomor {
			induk = Some(nama);
		}
	}
	hasil
}

fn baca_porsi(grid: &[Vec<String>], header: usize) -> Vec<BarisPorsi> {
	let h = &grid[header];
	let c_nama = cari_kolom(h, |c| c == "nama" || c == "nama aturan" || c == "aturan");
	let c_batas = cari_kolom(h, |c| c.starts_with("batas") || c == "jenis");
	let c_persen = cari_kolom(h, |c| c.starts_with("persen") || c == "%");
	let c_keg = cari_kolom(h, |c| c.starts_with("kode kegiatan"));
	let c_rek = cari_kolom(h, |c| c.starts_with("kode rekening"));
	let c_kata = cari_kolom(h, |c| c.starts_with("kata"));
	let c_induk = cari_kolom(h, |c| c.starts_with("induk"));
	let c_cat = cari_kolom(h, |c| c.starts_with("catatan") || c.starts_with("dasar"));
	grid[header + 1..]
		.iter()
		.filter_map(|r| {
			let nama = sel(r, c_nama);
			let p = persen(&sel(r, c_persen))?;
			if nama.is_empty() {
				return None;
			}
			let batas = kunci(&sel(r, c_batas));
			let jenis = if batas.starts_with("mak") || batas.starts_with("max") || batas.contains("paling banyak") { "maks" } else { "min" };
			let induk = sel(r, c_induk);
			Some(BarisPorsi {
				nama,
				jenis: jenis.into(),
				persen: p.clamp(0.0, 100.0),
				kegiatan: daftar(&sel(r, c_keg)).iter().map(|k| kode_kegiatan(k).unwrap_or_else(|| k.clone())).collect(),
				rekening: daftar(&sel(r, c_rek)),
				kata: daftar(&sel(r, c_kata)),
				induk: (!induk.is_empty()).then_some(induk),
				catatan: sel(r, c_cat),
			})
		})
		.collect()
}

/// "Pelaksanaan Lomba FLSSN" → "FLSSN"; "Pelaksanaan Sapta Lomba PAI" → "Sapta Lomba PAI".
fn nama_kelompok_lomba(s: &str) -> String {
	let mut t = rapi(s);
	for awalan in ["pelaksanaan ", "lomba "] {
		if t.to_lowercase().starts_with(awalan) {
			t = t[awalan.len()..].trim().to_string();
		}
	}
	t
}

fn baca_lomba(grid: &[Vec<String>], header: usize) -> Vec<BarisLomba> {
	let h = &grid[header];
	let Some(c_nama) = cari_kolom(h, |c| c == "jenis kegiatan" || c == "cabang" || c == "cabang lomba") else { return Vec::new() };
	let c_peserta = cari_kolom(h, |c| c.starts_with("peserta"));
	let c_pagu = cari_kolom(h, |c| c == "pagu" || c.starts_with("tarif") || c.starts_with("harga"));
	let mut hasil = Vec::new();
	let mut kelompok: Option<String> = None;
	let mut tanpa_judul = 0;
	for r in &grid[header + 1..] {
		if r.iter().take(c_nama + 1).any(|v| kunci(v) == "jumlah") {
			kelompok = None;
			continue;
		}
		let nama = sel(r, Some(c_nama));
		if nama.is_empty() {
			continue;
		}
		let Some(tarif) = rupiah(&sel(r, c_pagu)).filter(|v| *v > 0) else {
			kelompok = Some(nama_kelompok_lomba(&nama));
			continue;
		};
		// Cabang setelah JUMLAH tanpa judul baru (di Excel kadang judulnya tidak ditulis): beri nama sementara.
		let k = kelompok.get_or_insert_with(|| {
			tanpa_judul += 1;
			format!("Kelompok lomba {tanpa_judul}")
		});
		let peserta = sel(r, c_peserta).replace(',', ".").parse::<f64>().ok().filter(|v| v.is_finite() && *v >= 0.0).unwrap_or(0.0);
		hasil.push(BarisLomba { kelompok: k.clone(), nama, peserta, tarif });
	}
	hasil
}

/// Kenali isi satu lembar. None bila tidak ada judul kolom yang dikenal.
pub fn baca_lembar(nama_lembar: &str, grid: &[Vec<String>]) -> Option<LembarImpor> {
	for (i, baris) in grid.iter().take(20).enumerate() {
		let ada = |f: &dyn Fn(&str) -> bool| cari_kolom(baris, f).is_some();
		let isi = if ada(&|c| c == "batas" || c.starts_with("batas ")) && ada(&|c| c.starts_with("persen")) {
			IsiLembar::Porsi { aturan: baca_porsi(grid, i) }
		} else if ada(&|c| c == "jenis kegiatan" || c.starts_with("cabang")) && ada(&|c| c.starts_with("peserta")) && ada(&|c| c == "pagu" || c.starts_with("tarif")) {
			IsiLembar::Lomba { lomba: baca_lomba(grid, i) }
		} else if ada(&|c| c == "kode kegiatan") && ada(&|c| c.starts_with("uraian")) {
			IsiLembar::Kode { kode: baca_kode(grid, i) }
		} else if ada(&|c| c.starts_with("nama barang") || c.starts_with("nama kegiatan")) {
			IsiLembar::Matriks { baris: baca_matriks(grid, i) }
		} else {
			continue;
		};
		let kosong = match &isi {
			IsiLembar::Kode { kode } => kode.is_empty(),
			IsiLembar::Matriks { baris } => baris.is_empty(),
			IsiLembar::Porsi { aturan } => aturan.is_empty(),
			IsiLembar::Lomba { lomba } => lomba.is_empty(),
		};
		if kosong {
			return None;
		}
		return Some(LembarImpor { nama_lembar: nama_lembar.to_string(), judul: judul_di_atas(grid, i), isi });
	}
	None
}

#[cfg(test)]
mod tests {
	use super::*;

	fn g(rows: &[&[&str]]) -> Vec<Vec<String>> {
		rows.iter().map(|r| r.iter().map(|s| s.to_string()).collect()).collect()
	}

	#[test]
	fn kode_kegiatan_dinormalkan() {
		assert_eq!(kode_kegiatan("05.02.03"), Some("05.02.03.".into()));
		assert_eq!(kode_kegiatan(" 05.02.03. "), Some("05.02.03.".into()));
		assert_eq!(kode_kegiatan("Kode Kegiatan"), None);
		assert_eq!(kode_kegiatan("5.2.05.01.01.0001"), None);
		assert_eq!(kode_kegiatan(""), None);
	}

	#[test]
	fn lembar_kode_kegiatan() {
		let grid = g(&[
			&["Referensi Kode - Reguler - SMP"],
			&["Kode Kegiatan", "Program", "Sub Program", "Uraian", "Aktifitas kegiatan"],
			&["05.02.03.", "Standar Sarana dan Prasarana", "Pengembangan  Perpustakaan", "Pengadaan Buku Teks"],
			&["05.02.03.", "duplikat", "", ""],
			&["", "", "", "baris kosong"],
			&["07.12.01", "Pembiayaan", "Pembayaran Honor", "Honor guru"],
		]);
		let l = baca_lembar("Kode Kegiatan Pilihan", &grid).unwrap();
		assert_eq!(l.judul, "Referensi Kode - Reguler - SMP");
		let IsiLembar::Kode { kode } = l.isi else { panic!("bukan lembar kode") };
		assert_eq!(kode.len(), 2);
		assert_eq!(kode[0].sub_program, "Pengembangan Perpustakaan");
		assert_eq!(kode[1].kode, "07.12.01.");
	}

	#[test]
	fn lembar_matriks_dengan_kelompok_dan_rincian() {
		let grid = g(&[
			&["MATRIK RANCANGAN ARKAS TAHUN ANGGARAN 2027"],
			&[],
			&["NO", "NAMA BARANG/KEGIATAN", "HARGA", "PENYEDIA", "WAKTU BELANJA/KEGIATAN", "", "", "", "", "", "", "", "", "", "", "", "KETERANGAN"],
			&["", "", "", "", "BULAN"],
			&["", "", "", "", "Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"],
			&["1", "SAMPUL RAPORT", "50000", "KPR", "", "", "", "", "", "", "", "", "", "√"],
			&["KEBIJAKAN PEMERINTAH DAERAH"],
			&["2", "Penataan Lingkungan", "", "", "", "", "√", "√"],
			&["", "a. Pengecatan Gedung", "Rp 1.500.000"],
		]);
		let l = baca_lembar("Matrik_RKAS 2027", &grid).unwrap();
		assert_eq!(l.judul, "MATRIK RANCANGAN ARKAS TAHUN ANGGARAN 2027");
		let IsiLembar::Matriks { baris } = l.isi else { panic!("bukan matriks") };
		assert_eq!(baris.len(), 3);
		assert_eq!(baris[0].bulan, vec![10]);
		assert_eq!(baris[0].harga, Some(50000));
		assert_eq!(baris[0].kelompok, "");
		assert_eq!(baris[1].kelompok, "KEBIJAKAN PEMERINTAH DAERAH");
		assert_eq!(baris[1].bulan, vec![3, 4]);
		assert_eq!(baris[2].induk.as_deref(), Some("Penataan Lingkungan"));
		assert_eq!(baris[2].harga, Some(1_500_000));
	}

	#[test]
	fn lembar_aturan_porsi() {
		let grid = g(&[
			&["Aturan Porsi Kabupaten"],
			&["Nama", "Batas", "Persen", "Kode Kegiatan", "Kode Rekening", "Kata", "Induk", "Catatan"],
			&["Buku", "Minimal", "10", "", "5.2.05.01.01", "", "", "Juknis"],
			&["Buku teks", "minimal", "0.05", "05.02.03, 05.02.04", "", "", "Buku", ""],
			&["Honor", "Paling banyak", "20%", "*.12.", "", "", "", ""],
			&["Tanpa persen", "Minimal", "", "", "", "", "", ""],
		]);
		let l = baca_lembar("Aturan Porsi", &grid).unwrap();
		let IsiLembar::Porsi { aturan } = l.isi else { panic!("bukan porsi") };
		assert_eq!(aturan.len(), 3);
		assert_eq!(aturan[0].rekening, vec!["5.2.05.01.01"]);
		assert_eq!(aturan[1].persen, 5.0);
		assert_eq!(aturan[1].kegiatan, vec!["05.02.03.", "05.02.04."]);
		assert_eq!(aturan[1].induk.as_deref(), Some("Buku"));
		assert_eq!(aturan[2].jenis, "maks");
		assert_eq!(aturan[2].persen, 20.0);
		assert_eq!(aturan[2].kegiatan, vec!["*.12."]);
	}

	#[test]
	fn lembar_lomba_pmbk() {
		let grid = g(&[
			&["DAFTAR KEGIATAN DAN PAGU PMBK TAHUN 2027"],
			&[],
			&["NO", "", "JENIS KEGIATAN", "PESERTA", "Kegiatan", "PAGU", "JUMLAH"],
			&["I", "", "Pelaksanaan Lomba FLSSN"],
			&["", "1", "Menyanyi Solo", "1", "1", "160000", "160000"],
			&["", "2", "Tari Kreasi", "3", "", "195000", "0"],
			&["JUMLAH", "", "", "4", "1", "", "160000", "1250000"],
			&["III", "", "Pelaksanaan Sapta Lomba PAI"],
			&["", "1", "CCPAI", "3", "1", "237500"],
			&["JUMLAH"],
			&["", "1", "Gobak Sodor", "5", "1", "372500"],
			&["JUMLAH"],
		]);
		let l = baca_lembar("PMBK SD", &grid).unwrap();
		assert_eq!(l.judul, "DAFTAR KEGIATAN DAN PAGU PMBK TAHUN 2027");
		let IsiLembar::Lomba { lomba } = l.isi else { panic!("bukan lembar lomba") };
		assert_eq!(lomba.len(), 4);
		assert_eq!(lomba[0], BarisLomba { kelompok: "FLSSN".into(), nama: "Menyanyi Solo".into(), peserta: 1.0, tarif: 160_000 });
		assert_eq!((lomba[1].nama.as_str(), lomba[1].peserta), ("Tari Kreasi", 3.0));
		assert_eq!(lomba[2].kelompok, "Sapta Lomba PAI");
		assert_eq!(lomba[3].kelompok, "Kelompok lomba 1", "cabang tanpa judul kelompok");
	}

	#[test]
	fn lembar_tak_dikenal_diabaikan() {
		assert!(baca_lembar("Lain", &g(&[&["Daftar hadir"], &["Nama", "Tanda tangan"]])).is_none());
	}
}
