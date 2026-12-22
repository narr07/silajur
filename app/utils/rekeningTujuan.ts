// Daftar rekening tujuan SI yang pernah diisi, untuk saran saat mengetik nama penerima.

export interface RekeningTujuan { nama: string, bank: string, noRekening: string }

const BUKAN_DIGIT = /\D/g;
const SPASI = /\s+/g;
const rapikan = (nama: string) => nama.trim().replace(SPASI, " ");
const kunci = (nama: string) => rapikan(nama).toUpperCase();

/**
 * Gabungkan rekening `baru` ke `lama`. Nama sama (tanpa beda huruf besar/spasi) = satu penerima,
 * rekening dari `baru` yang menang. Baris tanpa nama atau nomor rekening, atau yang nomornya ada di
 * `buang` (VA SIPLah), diabaikan.
 */
export const gabungRekeningTujuan = (lama: RekeningTujuan[], baru: RekeningTujuan[], buang: Set<string> = new Set()): RekeningTujuan[] => {
	const hasil = new Map<string, RekeningTujuan>();
	for (const r of [...baru, ...lama]) {
		const nama = rapikan(r.nama);
		const noRekening = r.noRekening.replace(BUKAN_DIGIT, "");
		if (!nama || !noRekening || buang.has(noRekening) || hasil.has(kunci(nama))) continue;
		hasil.set(kunci(nama), { nama, bank: r.bank.trim() || "BJB", noRekening });
	}
	return [...hasil.values()].sort((a, b) => a.nama.localeCompare(b.nama, "id"));
};

/** Baris SI. Baris dari "Impor Invoice PDF" (id "invoice-...") memakai VA SIPLah satu pesanan. */
export interface BarisSi { id: string, namaPenerima: string, namaBank: string, noRekening: string }
const dariInvoice = (b: BarisSi) => b.id.startsWith("invoice-");

/** Rekening tetap penerima dari baris SI; VA dari invoice tidak ikut disimpan. */
export const rekeningDariBaris = (baris: BarisSi[]): RekeningTujuan[] =>
	baris.filter((b) => !dariInvoice(b)).map((b) => ({ nama: b.namaPenerima, bank: b.namaBank, noRekening: b.noRekening }));

/** Nomor VA dari baris invoice, untuk membuang VA yang terlanjur tersimpan sebagai rekening. */
export const nomorVa = (baris: BarisSi[]): Set<string> =>
	new Set(baris.filter(dariInvoice).map((b) => b.noRekening.replace(BUKAN_DIGIT, "")).filter(Boolean));

/** Rekening tersimpan untuk nama persis ini (tanpa beda huruf besar/spasi). */
export const cariRekeningTujuan = (daftar: RekeningTujuan[], nama: string): RekeningTujuan | undefined =>
	daftar.find((r) => kunci(r.nama) === kunci(nama));

/** Pilihan "Uraian Debet Rekening" di SI. Nilai lama di luar daftar tetap ikut ditampilkan. */
export const URAIAN_DEBET_SI = ["Belanja Barang dan Jasa", "Belanja Modal", "Honorarium"];
export const pilihanUraianDebet = (sekarang?: string) =>
	sekarang && !URAIAN_DEBET_SI.includes(sekarang) ? [...URAIAN_DEBET_SI, sekarang] : URAIAN_DEBET_SI;
