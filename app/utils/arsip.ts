// Arsip dokumen: susunan folder `SiLajur/<Tahun>/<Jenis>/<Bulan>` untuk PDF dari pratinjau cetak.
// Fungsi murni (dites); penyimpanan & unggah ada di Rust (arsip.rs, gdrive.rs).

import type { BerkasDipilih } from "./api";
import type { NotaGroup } from "./types";
import { BULAN } from "./format";

export const JENIS_ARSIP = ["SPJ", "Surat Keluar", "Laporan", "Anggaran", "Lainnya"] as const;
export type JenisArsip = (typeof JENIS_ARSIP)[number];

/** Keterangan arsip pada pekerjaan cetak; yang kosong ditebak dari halaman & tahun anggaran. */
export interface ArsipCetak {
	jenis?: JenisArsip
	/** Tanggal dokumen (ISO): menentukan tahun dan, untuk SPJ, folder bulan. */
	tanggal?: string
	/** Nama berkas tanpa .pdf; bawaan = judul pratinjau. */
	nama?: string
}

/** Pengaturan arsip di komputer ini. */
export interface PengaturanArsip {
	/** Folder root di laptop; kosong = tidak disimpan di laptop. */
	folderLokal: string
	/** Unggah juga ke Google Drive (perlu Drive terhubung). */
	unggahDrive: boolean
	/** Folder arsip yang dibagikan operator; null = "Arsip Sekolah" di Drive akun ini. */
	folderDrive: BerkasDipilih | null
}
export const SETTING_ARSIP = "arsip";
export const arsipKosong = (): PengaturanArsip => ({ folderLokal: "", unggahDrive: true, folderDrive: null });

/** Buku Kas Umum & buku pembantu: laporan, bukan berkas SPJ. */
const POLA_BUKU = /^\/penatausahaan\/(?:bku|bank|tunai|pajak)\b/;

/** Jenis arsip dari alamat halaman yang membuka pratinjau. */
export const jenisDariHalaman = (path: string): JenisArsip => {
	if (path.startsWith("/bosp/surat") || path.startsWith("/generator/rekening-koran")) return "Surat Keluar";
	if (path.startsWith("/laporan") || POLA_BUKU.test(path)) return "Laporan";
	if (path.startsWith("/generator") || path.startsWith("/penatausahaan")) return "SPJ";
	if (path.startsWith("/penganggaran")) return "Anggaran";
	return "Lainnya";
};

const POLA_TANGGAL = /^\d{4}-\d{2}/;

/** Folder bulan, mis. "01 Januari" (urut benar di File Explorer & Drive). */
export const folderBulan = (iso: string) => {
	const m = Number(iso.slice(5, 7));
	return `${String(m).padStart(2, "0")} ${BULAN[m - 1] ?? ""}`.trim();
};

/**
 * Segmen folder di bawah `SiLajur/`: Tahun → Jenis → Bulan (bulan hanya untuk SPJ).
 * `tahunAnggaran` dipakai bila dokumen tidak membawa tanggal.
 */
export const segmenArsip = (jenis: JenisArsip, tanggal: string | undefined, tahunAnggaran: number, hariIni: string) => {
	const tgl = tanggal && POLA_TANGGAL.test(tanggal) ? tanggal : null;
	const tahun = tgl ? tgl.slice(0, 4) : String(tahunAnggaran);
	if (jenis !== "SPJ") return [tahun, jenis];
	// SPJ tanpa tanggal: bulan hari ini bila tahunnya sama, selain itu Desember tahun anggaran.
	const bulan = tgl ?? (hariIni.startsWith(tahun) ? hariIni : `${tahun}-12-01`);
	return [tahun, jenis, folderBulan(bulan)];
};

/** Arsip dokumen satu belanja BKU: bulan dari tanggal BKU, nama "BNU17 - <judul>". */
export const arsipBelanja = (g: Pick<NotaGroup, "tanggal" | "noBukti"> | null | undefined, judul: string, tanggal?: string): ArsipCetak => ({
	tanggal: g?.tanggal ?? tanggal,
	nama: [g?.noBukti, judul].filter(Boolean).join(" - ")
});

/** Arsip dokumen beberapa belanja sekaligus, mis. "Kwitansi A2 BNU01 sd BNU09". */
export const arsipDaftar = (list: Pick<NotaGroup, "tanggal" | "noBukti">[], judul: string): ArsipCetak =>
	list.length === 1 ? arsipBelanja(list[0], judul) : { tanggal: list[0]?.tanggal, nama: `${judul} ${list[0]?.noBukti ?? ""} sd ${list.at(-1)?.noBukti ?? ""}`.trim() };
