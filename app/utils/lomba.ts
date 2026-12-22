// Generator lomba / jambore: surat tugas pendamping, daftar peserta, dan laporan hasil lomba.

import type { NotaGroup } from "./types";

export interface PesertaLomba { id: string, nama: string, kelas: string, cabang: string, hasil: string }

export interface LombaData {
	namaLomba: string
	tingkat: string
	penyelenggara: string
	tempat: string
	tanggalMulai: string
	tanggalSelesai: string
	nomorSuratTugas: string
	tanggalSurat: string
	/** Id guru pendamping. */
	pendamping: string[]
	peserta: PesertaLomba[]
	laporan: string
}

export type JenisDokumenLomba = "tugas" | "peserta" | "laporan";
export const DOKUMEN_LOMBA: { value: JenisDokumenLomba, label: string }[] = [
	{ value: "tugas", label: "Surat Tugas Pendamping" },
	{ value: "peserta", label: "Daftar Peserta" },
	{ value: "laporan", label: "Laporan Hasil Lomba" }
];

export const settingLomba = (year: number) => `lomba.${year}`;

/** Lomba yang lazim diikuti SD. */
export const JENIS_LOMBA: { nama: string, cocok: RegExp }[] = [
	{ nama: "Olimpiade Sains Nasional (OSN)", cocok: /\bosn\b|olimpiade/i },
	{ nama: "Festival Lomba Seni Siswa Nasional (FLS3N)", cocok: /fls[23]?s?n|lomba seni/i },
	{ nama: "Olimpiade Olahraga Siswa Nasional (O2SN)", cocok: /o2sn|olahraga/i },
	{ nama: "Festival Tunas Bahasa Ibu (FTBI)", cocok: /ftbi|bahasa ibu/i },
	{ nama: "Jambore Ranting (Jamran)", cocok: /jamran|jambore ranting/i },
	{ nama: "Jambore Nasional (Jamnas)", cocok: /jamnas|jambore/i },
	{ nama: "Lomba Keagamaan (MAPSI)", cocok: /mapsi|keagamaan|agama/i },
	{ nama: "Porseni", cocok: /porseni/i }
];

export const pesertaBaru = (): PesertaLomba => ({ id: crypto.randomUUID(), nama: "", kelas: "", cabang: "", hasil: "" });

export const laporanLomba = (namaLomba: string) =>
	`Sekolah telah mengirimkan murid untuk mengikuti ${namaLomba}. Murid didampingi guru pembimbing dan mengikuti seluruh rangkaian kegiatan dengan baik. Hasil yang diperoleh menjadi bahan pembinaan murid berbakat pada kegiatan berikutnya.`;

export const lombaBawaan = (g: Pick<NotaGroup, "tanggal" | "uraian" | "items">, guruIds: string[] = []): LombaData => {
	const teks = [g.uraian, ...g.items.map((i) => i.uraian)].join(" ");
	const namaLomba = JENIS_LOMBA.find((j) => j.cocok.test(teks))?.nama ?? "Lomba";
	const tanggal = g.tanggal.slice(0, 10);
	return {
		namaLomba,
		tingkat: "Kecamatan",
		penyelenggara: "",
		tempat: "",
		tanggalMulai: tanggal,
		tanggalSelesai: tanggal,
		nomorSuratTugas: "",
		tanggalSurat: tanggal,
		pendamping: guruIds.slice(0, 1),
		peserta: [pesertaBaru()],
		laporan: laporanLomba(namaLomba)
	};
};
