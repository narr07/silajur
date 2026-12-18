// Daftar rekening tujuan SI yang pernah diisi, untuk saran saat mengetik nama penerima.

export interface RekeningTujuan { nama: string, bank: string, noRekening: string }

const BUKAN_DIGIT = /\D/g;
const SPASI = /\s+/g;
const rapikan = (nama: string) => nama.trim().replace(SPASI, " ");
const kunci = (nama: string) => rapikan(nama).toUpperCase();

/**
 * Gabungkan rekening `baru` ke `lama`. Nama sama (tanpa beda huruf besar/spasi) = satu penerima,
 * rekening dari `baru` yang menang. Baris tanpa nama atau nomor rekening diabaikan.
 */
export const gabungRekeningTujuan = (lama: RekeningTujuan[], baru: RekeningTujuan[]): RekeningTujuan[] => {
	const hasil = new Map<string, RekeningTujuan>();
	for (const r of [...baru, ...lama]) {
		const nama = rapikan(r.nama);
		const noRekening = r.noRekening.replace(BUKAN_DIGIT, "");
		if (!nama || !noRekening || hasil.has(kunci(nama))) continue;
		hasil.set(kunci(nama), { nama, bank: r.bank.trim() || "BJB", noRekening });
	}
	return [...hasil.values()].sort((a, b) => a.nama.localeCompare(b.nama, "id"));
};

/** Rekening tersimpan untuk nama persis ini (tanpa beda huruf besar/spasi). */
export const cariRekeningTujuan = (daftar: RekeningTujuan[], nama: string): RekeningTujuan | undefined =>
	daftar.find((r) => kunci(r.nama) === kunci(nama));
