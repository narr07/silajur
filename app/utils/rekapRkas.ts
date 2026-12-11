// Rekap RKAS per jenis belanja dan semester untuk dokumen cetak kecamatan:
// Lembar Pengesahan, Rekapitulasi RKAS per semester, dan Formulir BOS K-1.

import type { Pengaturan } from "./api";
import type { DraftItem, Penandatangan } from "./types";

type ItemRekap = Pick<DraftItem, "kodeRekening" | "volumeBulan" | "hargaSatuan">;

/** Nilai per semester: [Semester I (Jan-Jun), Semester II (Jul-Des)]. */
export type PerSemester = [number, number];

export type JenisModal = "peralatan" | "asetLain" | "gedung" | "lainnya";

export interface RekapRkas {
	pegawai: PerSemester
	barangJasa: PerSemester
	modal: PerSemester
	modalRinci: Record<JenisModal, PerSemester>
	total: PerSemester
	/** Item tanpa kode rekening belanja (dihitung sebagai barang dan jasa). */
	tanpaKode: number
}

export const LABEL_MODAL: Record<JenisModal, string> = {
	peralatan: "Belanja Peralatan dan Mesin",
	asetLain: "Belanja Aset Tetap Lainnya",
	gedung: "Belanja Gedung dan Bangunan",
	lainnya: "Belanja Modal Lainnya"
};

export type JenisBelanjaRkas = "pegawai" | "barangJasa" | JenisModal;

/** Jenis belanja dari kode rekening (Permendagri 90): 5.1.01 pegawai, 5.1.02 barang/jasa, 5.2.xx modal. */
export const jenisBelanjaRkas = (kode: string | null): JenisBelanjaRkas | null => {
	if (!kode) return null;
	if (kode.startsWith("5.1.01")) return "pegawai";
	if (kode.startsWith("5.1.")) return "barangJasa";
	if (kode.startsWith("5.2.02")) return "peralatan";
	if (kode.startsWith("5.2.03")) return "gedung";
	if (kode.startsWith("5.2.05")) return "asetLain";
	if (kode.startsWith("5.2.")) return "lainnya";
	return null;
};

const nol = (): PerSemester => [0, 0];

export const rekapRkas = (items: ItemRekap[]): RekapRkas => {
	const r: RekapRkas = {
		pegawai: nol(),
		barangJasa: nol(),
		modal: nol(),
		modalRinci: { peralatan: nol(), asetLain: nol(), gedung: nol(), lainnya: nol() },
		total: nol(),
		tanpaKode: 0
	};
	for (const it of items) {
		const jenis = jenisBelanjaRkas(it.kodeRekening);
		if (!jenis) r.tanpaKode++;
		for (let b = 0; b < 12; b++) {
			const nilai = Math.round((it.volumeBulan[b] || 0) * it.hargaSatuan);
			if (!nilai) continue;
			const s = b < 6 ? 0 : 1;
			r.total[s] += nilai;
			if (jenis === "pegawai") {
				r.pegawai[s] += nilai;
			} else if (!jenis || jenis === "barangJasa") {
				r.barangJasa[s] += nilai;
			} else {
				r.modal[s] += nilai;
				r.modalRinci[jenis][s] += nilai;
			}
		}
	}
	return r;
};

export const jumlahSemester = (v: PerSemester) => v[0] + v[1];

/** Persen terhadap pagu, 2 desimal (mis. 22.64). */
export const persenPagu = (nilai: number, pagu: number) => (pagu > 0 ? Math.round((nilai / pagu) * 10_000) / 100 : 0);

// ---- Isian cetak yang disimpan di pengaturan Lajur ----

export const SETTING_CETAK_RKAS = "cetak.rkas";

export interface IsianCetakRkas {
	/** Dasar hukum di judul Lembar Pengesahan. */
	dasar: string
	/** Teks tanggal dokumen setelah nama kota, mis. "Januari 2027" (tanggal dikosongkan untuk ditulis tangan). */
	tanggal: string
	pengesah: { atasNama: string, jabatan: string, instansi: string, sebagai: string, nama: string, pangkat: string, nip: string }
	/** Kode rekening di Formulir BOS K-1 (kode daerah bisa berbeda per kabupaten). */
	kodeK1: { pegawai: string, barangJasa: string, modal: string, bosPusat: string }
}

export const isianCetakBawaan = (tahun: number): IsianCetakRkas => ({
	dasar: "",
	tanggal: `Januari ${tahun}`,
	pengesah: { atasNama: "An.", jabatan: "Kepala Dinas Pendidikan", instansi: "", sebagai: "Sekretaris,", nama: "", pangkat: "", nip: "" },
	kodeK1: { pegawai: "5.1.01", barangJasa: "5.1.02", modal: "5.2", bosPusat: "" }
});

/** Isian tersimpan digabung dengan bawaan; tanggal selalu mengikuti tahun dokumen bila tahunnya lain. */
export const rapikanIsianCetak = (simpanan: Partial<IsianCetakRkas> | null, tahun: number): IsianCetakRkas => {
	const bawaan = isianCetakBawaan(tahun);
	const teks = (v: unknown, b: string) => (typeof v === "string" ? v : b);
	const s = simpanan ?? {};
	const tanggal = teks(s.tanggal, bawaan.tanggal);
	return {
		dasar: teks(s.dasar, bawaan.dasar),
		tanggal: tanggal.includes(String(tahun)) ? tanggal : bawaan.tanggal,
		pengesah: Object.fromEntries(Object.entries(bawaan.pengesah).map(([k, v]) => [k, teks((s.pengesah as Record<string, unknown> | undefined)?.[k], v)])) as IsianCetakRkas["pengesah"],
		kodeK1: Object.fromEntries(Object.entries(bawaan.kodeK1).map(([k, v]) => [k, teks((s.kodeK1 as Record<string, unknown> | undefined)?.[k], v)])) as IsianCetakRkas["kodeK1"]
	};
};

/**
 * Tiga penanda tangan dokumen RKAS kecamatan: Komite (mengetahui), Kepala Sekolah (menyetujui),
 * dan Bendahara (dengan kota dan tanggal dokumen).
 */
export const signerRkas = (p: Pengaturan | null, tanggal: string, jabatan: { komite: string, kepala: string, bendahara: string }): Penandatangan[] => {
	const j = p?.pejabat;
	const tempat = [p?.cetak.kota, tanggal.trim()].filter(Boolean).join(", ");
	return [
		{ atas: "Mengetahui,", jabatan: jabatan.komite, nama: j?.komite, nip: j?.nipKomite },
		{ atas: "Menyetujui,", jabatan: jabatan.kepala, nama: j?.kepalaSekolah, nip: j?.nipKepalaSekolah },
		{ atas: tempat, jabatan: jabatan.bendahara, nama: j?.bendahara, nip: j?.nipBendahara }
	];
};
