// Generator kegiatan ekstrakurikuler per bulan: daftar hadir pembina & murid, jurnal, dan laporan.

import type { NotaGroup } from "./types";
import { BULAN } from "./format";
import { tanggalHariDalamBulan } from "./tanggalKegiatan";

export interface PertemuanEkskul { tanggal: string, materi: string }
export interface PembinaEkskul { id: string, nama: string, nip: string }

export interface EkskulData {
	namaEkskul: string
	/** 0 = Minggu ... 6 = Sabtu. */
	hariLatihan: number
	jamLatihan: string
	tempat: string
	pembina: PembinaEkskul[]
	pertemuan: PertemuanEkskul[]
	/** Baris kosong daftar hadir murid (diisi tangan). */
	barisMurid: number
	laporan: string
}

export type JenisDokumenEkskul = "hadir-pembina" | "hadir-murid" | "jurnal" | "laporan";
export const DOKUMEN_EKSKUL: { value: JenisDokumenEkskul, label: string }[] = [
	{ value: "hadir-pembina", label: "Daftar Hadir Pembina" },
	{ value: "hadir-murid", label: "Daftar Hadir Murid" },
	{ value: "jurnal", label: "Jurnal Kegiatan" },
	{ value: "laporan", label: "Laporan Bulanan" }
];

export const settingEkskul = (year: number) => `ekskul.${year}`;

/** Jenis ekskul yang lazim di SD beserta contoh materi per pertemuan. */
export const JENIS_EKSKUL: { nama: string, cocok: RegExp, materi: string[] }[] = [
	{ nama: "Pramuka", cocok: /pramuka|penggalang|siaga/i, materi: ["Upacara pembukaan dan baris-berbaris", "Tali-temali dan simpul", "Sandi dan morse", "Pionering sederhana", "Semaphore", "Permainan dan lagu pramuka", "Pertolongan pertama (P3K)", "Penjelajahan dan kompas"] },
	{ nama: "Olahraga", cocok: /olah ?raga|sepak|futsal|voli|bulu tangkis|atletik|senam|bola/i, materi: ["Pemanasan dan latihan fisik", "Teknik dasar", "Latihan kerja sama tim", "Permainan dan pertandingan kecil", "Latihan ketangkasan", "Evaluasi teknik"] },
	{ nama: "Kesenian", cocok: /seni|tari|musik|angklung|vokal|lukis|gambar|karawitan/i, materi: ["Pengenalan materi dan pemanasan", "Latihan gerak/teknik dasar", "Latihan bagian lagu/tarian", "Latihan bersama", "Gladi penampilan", "Penampilan dan evaluasi"] },
	{ nama: "Keagamaan", cocok: /agama|keagamaan|tilawah|qiro|tahfiz|tahfidz|btq|baca tulis|hadroh|rebana|kaligrafi/i, materi: ["Tadarus dan tajwid", "Hafalan surat pendek", "Praktik ibadah", "Kaligrafi", "Kisah teladan", "Evaluasi hafalan"] }
];

export const jenisEkskulDari = (teks: string) => JENIS_EKSKUL.find((j) => j.cocok.test(teks));

export const pembinaBaru = (): PembinaEkskul => ({ id: crypto.randomUUID(), nama: "", nip: "" });

/** Pertemuan di bulan belanja pada hari latihan; materi diambil bergiliran dari jenis ekskul. */
export const susunPertemuan = (tanggalBulan: string, hariLatihan: number, namaEkskul: string): PertemuanEkskul[] => {
	const materi = jenisEkskulDari(namaEkskul)?.materi ?? ["Latihan rutin"];
	return tanggalHariDalamBulan(tanggalBulan, hariLatihan).map((tanggal, i) => ({ tanggal, materi: materi[i % materi.length] ?? "" }));
};

export const laporanEkskul = (namaEkskul: string) =>
	`Kegiatan ekstrakurikuler ${namaEkskul} dilaksanakan sesuai jadwal dan diikuti murid dengan antusias. Murid menunjukkan kemajuan keterampilan, kedisiplinan, dan kerja sama. Kegiatan akan dilanjutkan pada bulan berikutnya dengan materi lanjutan.`;

export const ekskulBawaan = (g: Pick<NotaGroup, "tanggal" | "uraian" | "items">): EkskulData => {
	const teks = [g.uraian, ...g.items.map((i) => i.uraian)].join(" ");
	const namaEkskul = jenisEkskulDari(teks)?.nama ?? "Ekstrakurikuler";
	const hariLatihan = namaEkskul === "Pramuka" ? 6 : 5;
	return {
		namaEkskul,
		hariLatihan,
		jamLatihan: "13:00",
		tempat: "Lapangan sekolah",
		pembina: [pembinaBaru()],
		pertemuan: susunPertemuan(g.tanggal.slice(0, 10), hariLatihan, namaEkskul),
		barisMurid: 20,
		laporan: laporanEkskul(namaEkskul)
	};
};

/** "Juli 2027" dari pertemuan pertama. */
export const bulanTahun = (d: Pick<EkskulData, "pertemuan">) => {
	const iso = d.pertemuan[0]?.tanggal ?? "";
	const bulan = BULAN[Number(iso.slice(5, 7)) - 1];
	return bulan ? `${bulan} ${iso.slice(0, 4)}` : "";
};
