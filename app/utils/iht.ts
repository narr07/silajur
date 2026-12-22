// Generator konsumsi IHT / workshop / pelatihan di sekolah dengan narasumber:
// permohonan narasumber, undangan, jadwal, daftar hadir, berita acara, dan laporan kegiatan.

import { KEPADA_GURU } from "./jenisRapat";
import { geserTanggal } from "./rapat";

export interface NarasumberIht {
	id: string
	nama: string
	nip: string
	jabatan: string
	instansi: string
	/** Materi yang dibawakan; kosong = tema kegiatan. */
	materi: string
}

export interface BarisJadwal { mulai: string, selesai: string, kegiatan: string, pengisi: string }

export interface IhtData {
	/** Jenis kegiatan, mis. "In House Training (IHT)". */
	namaKegiatan: string
	tema: string
	tanggal: string
	waktuMulai: string
	waktuSelesai: string
	zona: string
	tempat: string
	narasumber: NarasumberIht[]
	nomorPermohonan: string
	nomorUndangan: string
	tanggalSurat: string
	kepada: string
	/** Id guru peserta. */
	peserta: string[]
	jadwal: BarisJadwal[]
	nomorBa: string
	/** Ketua pelaksana kegiatan (penanda tangan daftar hadir, BA, dan laporan). */
	ketua: string
	nipKetua: string
	latarBelakang: string
	/** Satu poin per baris. */
	tujuan: string
	hasil: string
	tindakLanjut: string
}

export type JenisDokumenIht = "permohonan" | "undangan" | "jadwal" | "hadir" | "hadirNarsum" | "ba" | "laporan";

export const DOKUMEN_IHT: { value: JenisDokumenIht, label: string }[] = [
	{ value: "permohonan", label: "Permohonan Narasumber" },
	{ value: "undangan", label: "Undangan Peserta" },
	{ value: "jadwal", label: "Jadwal Acara" },
	{ value: "hadir", label: "Daftar Hadir Peserta" },
	{ value: "hadirNarsum", label: "Daftar Hadir Narasumber" },
	{ value: "ba", label: "Berita Acara" },
	{ value: "laporan", label: "Laporan Kegiatan" }
];

export const settingIht = (year: number) => `iht.${year}`;

export const JENIS_KEGIATAN_IHT = [
	"In House Training (IHT)",
	"Workshop",
	"Pelatihan",
	"Bimbingan Teknis",
	"Lokakarya"
];

/** Tema yang lazim untuk pengembangan kompetensi guru SD. */
export const TEMA_IHT = [
	"Pembelajaran Mendalam",
	"Penyusunan Modul Ajar dan Perencanaan Pembelajaran",
	"Asesmen Pembelajaran",
	"Penguatan Literasi dan Numerasi",
	"Pembelajaran Berdiferensiasi",
	"Koding dan Kecerdasan Artifisial",
	"Pemanfaatan TIK dan Media Pembelajaran Digital",
	"Pembelajaran Bahasa Inggris di SD",
	"Penyusunan Kurikulum Operasional Satuan Pendidikan",
	"Perancangan Kegiatan Kokurikuler",
	"Disiplin Positif dan Pencegahan Perundungan",
	"Pemanfaatan Rapor Pendidikan untuk Perencanaan",
	"Penelitian Tindakan Kelas",
	"Pengelolaan Kinerja Guru"
];

const KATA_IHT = /\biht\b|in ?house|workshop|lokakarya|pelatihan|bimtek|bimbingan teknis|diklat|nara ?sumber|pengembangan (?:profesi|keprofesian|kompetensi)|peningkatan kompetensi|sosialisasi/i;

/** KKG/komunitas belajar dan pembinaan ekstrakurikuler bukan IHT/workshop, meski menyebut "pelatihan". */
const BUKAN_IHT = /\bkkg\b|kombel|komunitas belajar|ekstrakurikuler|ekskul|pramuka|\bpelatih\b/i;

/** Belanja yang kemungkinan untuk IHT/workshop, dilihat dari uraian BKU dan uraian item. */
export const isKegiatanIht = (g: { uraian?: string | null, items: { uraian?: string | null }[] }) => {
	const teks = [g.uraian, ...g.items.map((i) => i.uraian)].filter(Boolean).join(" ");
	return KATA_IHT.test(teks) && !BUKAN_IHT.test(teks);
};

/** Jenis kegiatan dari teks belanja; bawaan IHT. */
const POLA_JENIS_KEGIATAN: [RegExp, string][] = [
	[/workshop/i, "Workshop"],
	[/lokakarya/i, "Lokakarya"],
	[/bimtek|bimbingan teknis/i, "Bimbingan Teknis"],
	[/pelatihan|diklat/i, "Pelatihan"]
];
export const jenisKegiatanDari = (teks: string) =>
	POLA_JENIS_KEGIATAN.find(([pola]) => pola.test(teks))?.[1] ?? "In House Training (IHT)";

/** Kolom laporan yang mengikuti tema selama belum diubah manual. */
export const KOLOM_ISI_IHT = ["latarBelakang", "tujuan", "hasil", "tindakLanjut"] as const;

export const isiIht = (tema: string): Pick<IhtData, typeof KOLOM_ISI_IHT[number]> => {
	const t = tema.trim() || "peningkatan kompetensi guru";
	return {
		latarBelakang: `Guru dituntut terus meningkatkan kompetensinya agar mampu memberikan layanan pembelajaran yang bermutu. Berdasarkan hasil refleksi dan rapor pendidikan sekolah, guru memerlukan penguatan pemahaman dan keterampilan tentang ${t}. Oleh karena itu, sekolah menyelenggarakan kegiatan pengembangan kompetensi dengan menghadirkan narasumber yang kompeten di bidangnya, dibiayai dari dana BOSP.`,
		tujuan: [
			`Meningkatkan pemahaman guru tentang ${t}.`,
			`Meningkatkan keterampilan guru dalam menerapkan ${t} di kelas.`,
			"Menghasilkan produk atau rencana tindak lanjut yang dapat langsung digunakan dalam pembelajaran."
		].join("\n"),
		hasil: [
			"Kegiatan berjalan lancar sesuai jadwal dan diikuti oleh seluruh peserta yang diundang.",
			`Peserta memperoleh pemahaman baru tentang ${t} dari narasumber.`,
			"Peserta aktif berdiskusi dan mempraktikkan materi yang disampaikan.",
			"Setiap peserta menyusun rencana penerapan di kelas masing-masing."
		].join("\n"),
		tindakLanjut: [
			"Guru menerapkan hasil kegiatan dalam pembelajaran di kelas masing-masing.",
			"Hasil penerapan dibagikan dan direfleksikan bersama dalam kegiatan komunitas belajar sekolah.",
			"Kepala sekolah memantau penerapan hasil kegiatan melalui supervisi akademik."
		].join("\n")
	};
};

export const narasumberKosong = (): NarasumberIht => ({ id: crypto.randomUUID(), nama: "", nip: "", jabatan: "", instansi: "", materi: "" });

const keMenit = (hhmm: string) => {
	const [h, m] = hhmm.split(":").map(Number);
	return (h ?? 0) * 60 + (m ?? 0);
};
const keJam = (menit: number) => `${String(Math.floor(menit / 60)).padStart(2, "0")}:${String(menit % 60).padStart(2, "0")}`;
const bulat5 = (menit: number) => Math.max(5, Math.round(menit / 5) * 5);

/**
 * Susunan acara dari jam mulai-selesai: pembukaan, materi tiap narasumber, praktik/diskusi, penutup.
 * Bila kegiatan melewati pukul 12.00 dan lebih dari 4 jam, disisipkan ISHOMA satu jam.
 */
export const susunJadwal = (d: Pick<IhtData, "waktuMulai" | "waktuSelesai" | "tema" | "narasumber" | "ketua">, kepalaSekolah = ""): BarisJadwal[] => {
	const mulai = keMenit(d.waktuMulai);
	const selesai = keMenit(d.waktuSelesai);
	const ishoma = selesai - mulai > 240 && mulai < 12 * 60 && selesai > 13 * 60;
	const narsum = d.narasumber.filter((n) => n.nama.trim());
	const daftar = narsum.length ? narsum : [narasumberKosong()];
	const inti = Math.max(30, selesai - mulai - 30 - (ishoma ? 60 : 0));
	const materi = bulat5((inti * 0.6) / daftar.length);
	const praktik = Math.max(5, inti - materi * daftar.length);

	const segmen: Omit<BarisJadwal, "mulai" | "selesai">[] = [];
	const durasi: number[] = [];
	const tambah = (menit: number, kegiatan: string, pengisi: string) => {
		segmen.push({ kegiatan, pengisi });
		durasi.push(menit);
	};
	tambah(15, "Pembukaan dan pengarahan", kepalaSekolah || "Kepala Sekolah");
	for (const n of daftar) tambah(materi, `Penyampaian materi: ${n.materi.trim() || d.tema.trim() || "..."}`, n.nama.trim() || "Narasumber");
	tambah(praktik, "Diskusi, tanya jawab, dan praktik", daftar.map((n) => n.nama.trim()).filter(Boolean).join(", ") || "Narasumber");
	tambah(15, "Refleksi, rencana tindak lanjut, dan penutup", d.ketua.trim() || "Panitia");

	const hasil: BarisJadwal[] = [];
	let t = mulai;
	segmen.forEach((s, i) => {
		// ISHOMA di batas segmen pertama yang sudah lewat pukul 11.30.
		if (ishoma && t >= 11 * 60 + 30 && !hasil.some((h) => h.kegiatan === "ISHOMA")) {
			hasil.push({ mulai: keJam(t), selesai: keJam(t + 60), kegiatan: "ISHOMA", pengisi: "Panitia" });
			t += 60;
		}
		const akhir = i === segmen.length - 1 ? Math.max(selesai, t + 5) : t + (durasi[i] ?? 0);
		hasil.push({ mulai: keJam(t), selesai: keJam(akhir), ...s });
		t = akhir;
	});
	return hasil;
};

/** Isian awal untuk satu belanja konsumsi IHT. */
export const ihtBawaan = (
	g: { tanggal: string, uraian?: string | null, items: { uraian?: string | null }[] },
	ctx: { kepalaSekolah?: string | null, nipKepalaSekolah?: string | null, guruIds: string[] }
): IhtData => {
	const tanggal = g.tanggal.slice(0, 10);
	const teks = [g.uraian, ...g.items.map((i) => i.uraian)].filter(Boolean).join(" ");
	const tema = TEMA_IHT[0] ?? "";
	const dasar = {
		namaKegiatan: jenisKegiatanDari(teks),
		tema,
		tanggal,
		waktuMulai: "08:00",
		waktuSelesai: "14:00",
		zona: "WIB",
		tempat: "Ruang Guru",
		narasumber: [narasumberKosong()],
		nomorPermohonan: "",
		nomorUndangan: "",
		tanggalSurat: geserTanggal(tanggal, -7),
		kepada: KEPADA_GURU,
		peserta: ctx.guruIds,
		nomorBa: "",
		ketua: "",
		nipKetua: "",
		...isiIht(tema)
	};
	return { ...dasar, jadwal: susunJadwal(dasar, ctx.kepalaSekolah ?? "") };
};
