//! Volume item RKAS dari jumlah siswa per kelas, seperti rumus `=DATA!C23` (siswa kelas 1)
//! atau `=DATA!D28*10*2` (seluruh siswa x 20) di kertas kerja Excel.

use serde::{Deserialize, Serialize};

use crate::error::{AppError, AppResult};

/// Jumlah kelas yang disimpan (SD: kelas 1-6).
pub const JUMLAH_KELAS: usize = 6;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct RumusVolume {
	/// Kelas yang dihitung (1..=6), mis. [1] atau [3, 4, 5, 6].
	pub kelas: Vec<u8>,
	/// Pengali, mis. 3 lembar per siswa.
	pub faktor: f64,
}

impl RumusVolume {
	pub fn validate(&self) -> AppResult<()> {
		if self.kelas.is_empty() || self.kelas.iter().any(|k| *k == 0 || *k as usize > JUMLAH_KELAS) {
			return Err(AppError::InvalidInput(format!("rumus volume: pilih kelas 1 sampai {JUMLAH_KELAS}")));
		}
		if !(self.faktor.is_finite() && self.faktor > 0.0) {
			return Err(AppError::InvalidInput("rumus volume: pengali harus lebih dari 0".into()));
		}
		Ok(())
	}

	/// Volume = jumlah siswa kelas terpilih x pengali (dibulatkan 2 desimal).
	pub fn hitung(&self, siswa: &[u32]) -> f64 {
		let n: u32 = self.kelas.iter().filter_map(|k| siswa.get(*k as usize - 1)).sum();
		((n as f64 * self.faktor) * 100.0).round() / 100.0
	}
}

/// Validasi data siswa per kelas (indeks 0 = kelas 1).
pub fn validate_siswa(siswa: &[u32]) -> AppResult<()> {
	if siswa.len() != JUMLAH_KELAS {
		return Err(AppError::InvalidInput(format!("data siswa harus berisi {JUMLAH_KELAS} kelas")));
	}
	if siswa.iter().any(|n| *n > 5_000) {
		return Err(AppError::InvalidInput("jumlah siswa per kelas tidak wajar (maks. 5000)".into()));
	}
	Ok(())
}

/// Bagi `total` ke 12 bulan mengikuti pola volume lama. Bila pola kosong, semua masuk Januari.
/// Volume bulat dibagi dengan sisa terbesar supaya hasilnya tetap bulat dan jumlahnya tepat.
pub fn sebar_volume(lama: &[f64; 12], total: f64) -> [f64; 12] {
	let mut hasil = [0.0; 12];
	let s: f64 = lama.iter().filter(|v| **v > 0.0).sum();
	if total <= 0.0 {
		return hasil;
	}
	if s <= 0.0 {
		hasil[0] = total;
		return hasil;
	}
	let bulat = total.fract() == 0.0;
	if bulat {
		let mut sisa_pecahan: Vec<(f64, usize)> = Vec::new();
		let mut terpakai = 0.0;
		for (i, v) in lama.iter().enumerate() {
			if *v > 0.0 {
				let bagian = total * v / s;
				hasil[i] = bagian.floor();
				terpakai += hasil[i];
				sisa_pecahan.push((bagian - bagian.floor(), i));
			}
		}
		// Urut sisa terbesar; seri → bulan lebih awal dulu.
		sisa_pecahan.sort_by(|a, b| b.0.total_cmp(&a.0).then(a.1.cmp(&b.1)));
		let kurang = (total - terpakai).round() as usize;
		for (_, i) in sisa_pecahan.iter().take(kurang) {
			hasil[*i] += 1.0;
		}
	} else {
		let mut terakhir = 0;
		let mut terpakai = 0.0;
		for (i, v) in lama.iter().enumerate() {
			if *v > 0.0 {
				hasil[i] = ((total * v / s) * 100.0).round() / 100.0;
				terpakai += hasil[i];
				terakhir = i;
			}
		}
		hasil[terakhir] = ((hasil[terakhir] + total - terpakai) * 100.0).round() / 100.0;
	}
	hasil
}

#[cfg(test)]
mod tests {
	use super::*;

	const SISWA: [u32; 6] = [18, 23, 25, 17, 33, 31];

	fn bulan(isi: &[(usize, f64)]) -> [f64; 12] {
		let mut v = [0.0; 12];
		for &(i, x) in isi {
			v[i] = x;
		}
		v
	}

	#[test]
	fn hitung_dari_siswa() {
		let r = |kelas: &[u8], faktor: f64| RumusVolume { kelas: kelas.to_vec(), faktor }.hitung(&SISWA);
		assert_eq!(r(&[1], 1.0), 18.0, "sampul rapor kelas 1");
		assert_eq!(r(&[3, 4, 5, 6], 1.0), 106.0, "buku Romadhon kelas 3-6");
		assert_eq!(r(&[1, 2, 3, 4, 5, 6], 20.0), 2940.0, "fotokopi ulangan harian");
	}

	#[test]
	fn validasi() {
		assert!(RumusVolume { kelas: vec![], faktor: 1.0 }.validate().is_err());
		assert!(RumusVolume { kelas: vec![7], faktor: 1.0 }.validate().is_err());
		assert!(RumusVolume { kelas: vec![1], faktor: 0.0 }.validate().is_err());
		assert!(validate_siswa(&[1, 2, 3]).is_err());
		assert!(validate_siswa(&SISWA).is_ok());
	}

	#[test]
	fn sebar_mengikuti_pola() {
		// Fotokopi 1480 Jan + 1460 Jul (= 2940); siswa bertambah jadi 3000.
		let v = sebar_volume(&bulan(&[(0, 1480.0), (6, 1460.0)]), 3000.0);
		assert_eq!(v.iter().sum::<f64>(), 3000.0);
		assert_eq!((v[0], v[6]), (1510.0, 1490.0));
		// Satu bulan saja.
		assert_eq!(sebar_volume(&bulan(&[(4, 18.0)]), 20.0)[4], 20.0);
		// Pola kosong → Januari.
		assert_eq!(sebar_volume(&[0.0; 12], 7.0)[0], 7.0);
		// Total sama → pola tidak berubah.
		let pola = bulan(&[(1, 3.0), (9, 9.0)]);
		assert_eq!(sebar_volume(&pola, 12.0), pola);
		// Sisa pembagian ke bulan dengan pecahan terbesar.
		let v = sebar_volume(&bulan(&[(0, 1.0), (1, 1.0), (2, 1.0)]), 10.0);
		assert_eq!(&v[..3], &[4.0, 3.0, 3.0]);
		assert_eq!(sebar_volume(&bulan(&[(0, 1.0)]), 0.0), [0.0; 12]);
	}

	#[test]
	fn sebar_pecahan() {
		let v = sebar_volume(&bulan(&[(0, 1.0), (6, 1.0)]), 2.5);
		assert_eq!(v.iter().sum::<f64>(), 2.5);
	}
}
