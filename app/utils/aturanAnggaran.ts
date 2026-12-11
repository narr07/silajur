// Paket aturan & referensi anggaran untuk perencanaan RKAS.
//
// - Nasional: bawaan aplikasi (buku min. 10% Juknis BOSP + referensi kode kegiatan nasional), tidak bisa diubah.
// - Sekolah: aturan porsi buatan sendiri.
// - Kabupaten/provinsi/lainnya: diimpor dari Excel atau file paket JSON, bisa dihapus/dinonaktifkan.
//
// Paket aktif digabung untuk mengecek draft RKAS: aturan porsi (persen) dan daftar kode kegiatan pilihan.

import type { AturanPorsi, ItemPorsi, Pelanggaran } from "./pemetaanAnggaran";
import type { DraftItem } from "./types";
import { KODE_KEGIATAN_NASIONAL, KODE_KEGIATAN_NASIONAL_SUMBER } from "./aturan/kodeKegiatanNasional";
import { aturanBawaan, idBaru, kriteriaKosong, rapikanAturan } from "./pemetaanAnggaran";

export const SETTING_ATURAN_ANGGARAN = "aturan.anggaran";
export const PAKET_NASIONAL = "nasional";
export const PAKET_SEKOLAH = "sekolah";

export type TingkatPaket = "nasional" | "provinsi" | "kabupaten" | "sekolah" | "lainnya";

export const TINGKAT_LABEL: Record<TingkatPaket, string> = {
	nasional: "Nasional",
	provinsi: "Provinsi",
	kabupaten: "Kabupaten/Kota",
	sekolah: "Sekolah",
	lainnya: "Lainnya"
};

export interface KodeKegiatanRef {
	kode: string
	program: string
	subProgram: string
	uraian: string
}

export interface BarisMatriks {
	kelompok: string
	no: string
	nama: string
	induk: string | null
	harga: number | null
	penyedia: string
	/** Bulan belanja 1..12. */
	bulan: number[]
	keterangan: string
}

/** Cabang lomba (PMBK kecamatan) beserta peserta bawaan dan biaya kegiatan per cabang. */
export interface LombaRef {
	/** Kelompok lomba, mis. "FLSSN", "Sapta Lomba PAI", "O2SN". */
	kelompok: string
	nama: string
	peserta: number
	tarif: number
}

export interface PaketAturan {
	id: string
	nama: string
	tingkat: TingkatPaket
	/** Asal data: nama file/dokumen/peraturan. */
	sumber: string
	tahun: number | null
	aktif: boolean
	/** Sumber dana tempat cek kode kegiatan berlaku; kosong = semua. Aturan porsi punya daftarnya sendiri. */
	sumberDana: number[]
	porsi: AturanPorsi[]
	kodeKegiatan: KodeKegiatanRef[]
	/** Bila true, item draft yang memakai kode di luar `kodeKegiatan` diberi peringatan. */
	kodeWajib: boolean
	matriks: BarisMatriks[]
	/** Daftar cabang lomba kecamatan (PMBK); diimpor dari Excel atau diisi sendiri. */
	lomba: LombaRef[]
	/** Iuran/target lomba per siswa dari kecamatan (mis. Rp35.000); null = tidak ada. */
	iuranLombaPerSiswa: number | null
	/** Tanggal impor (ISO); kosong untuk paket bawaan. */
	diimpor: string
}

export interface PengaturanAturan {
	paket: PaketAturan[]
	/** Paket nasional bisa dimatikan, tapi isinya tetap dari aplikasi. */
	nasionalAktif: boolean
}

export const kodeNasional = (): KodeKegiatanRef[] =>
	KODE_KEGIATAN_NASIONAL.map(([kode, program, subProgram, uraian]) => ({ kode, program, subProgram, uraian }));

export const paketNasional = (sumberReguler: number[], aktif = true): PaketAturan => ({
	id: PAKET_NASIONAL,
	nama: "Nasional (Juknis BOSP)",
	tingkat: "nasional",
	sumber: `Juknis BOSP (buku min. 10%); ${KODE_KEGIATAN_NASIONAL_SUMBER}`,
	tahun: null,
	aktif,
	sumberDana: [...sumberReguler],
	porsi: aturanBawaan(sumberReguler),
	kodeKegiatan: kodeNasional(),
	kodeWajib: false,
	matriks: [],
	lomba: [],
	iuranLombaPerSiswa: null,
	diimpor: ""
});

export const paketSekolah = (): PaketAturan => ({
	id: PAKET_SEKOLAH,
	nama: "Aturan sekolah",
	tingkat: "sekolah",
	sumber: "Dibuat sendiri",
	tahun: null,
	aktif: true,
	sumberDana: [],
	porsi: [],
	kodeKegiatan: [],
	kodeWajib: false,
	matriks: [],
	lomba: [],
	iuranLombaPerSiswa: null,
	diimpor: ""
});

const teks = (v: unknown) => (typeof v === "string" ? v.trim() : v == null ? "" : String(v).trim());
const angkaAtauNull = (v: unknown) => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));
const TINGKAT = new Set<TingkatPaket>(["provinsi", "kabupaten", "sekolah", "lainnya"]);

/** Rapikan paket dari penyimpanan/file (data luar tidak dipercaya begitu saja). Paket nasional tidak diterima dari luar. */
export const rapikanPaket = (p: Partial<PaketAturan>): PaketAturan | null => {
	const tingkat = TINGKAT.has(p.tingkat as TingkatPaket) ? (p.tingkat as TingkatPaket) : "lainnya";
	const id = teks(p.id) || idBaru();
	if (id === PAKET_NASIONAL) return null;
	return {
		id,
		nama: teks(p.nama) || "Paket aturan",
		tingkat,
		sumber: teks(p.sumber),
		tahun: angkaAtauNull(p.tahun),
		aktif: p.aktif !== false,
		sumberDana: Array.isArray(p.sumberDana) ? p.sumberDana.map(Number).filter(Number.isFinite) : [],
		porsi: (Array.isArray(p.porsi) ? p.porsi : []).map((a) => rapikanAturan({ ...a, id: teks(a.id) || idBaru(), nama: teks(a.nama), aktif: a.aktif !== false, sumberDana: a.sumberDana ?? [], rincian: a.rincian ?? [], kriteria: a.kriteria ?? kriteriaKosong(), asal: undefined })),
		kodeKegiatan: (Array.isArray(p.kodeKegiatan) ? p.kodeKegiatan : [])
			.map((k) => ({ kode: teks(k.kode), program: teks(k.program), subProgram: teks(k.subProgram), uraian: teks(k.uraian) }))
			.filter((k) => k.kode),
		kodeWajib: !!p.kodeWajib,
		matriks: (Array.isArray(p.matriks) ? p.matriks : []).map((m) => ({
			kelompok: teks(m.kelompok),
			no: teks(m.no),
			nama: teks(m.nama),
			induk: teks(m.induk) || null,
			harga: angkaAtauNull(m.harga),
			penyedia: teks(m.penyedia),
			bulan: (Array.isArray(m.bulan) ? m.bulan : []).map(Number).filter((b) => b >= 1 && b <= 12),
			keterangan: teks(m.keterangan)
		})).filter((m) => m.nama),
		lomba: (Array.isArray(p.lomba) ? p.lomba : []).map((l) => ({
			kelompok: teks(l.kelompok) || "Lomba",
			nama: teks(l.nama),
			peserta: Math.max(0, angkaAtauNull(l.peserta) ?? 0),
			tarif: Math.max(0, Math.round(angkaAtauNull(l.tarif) ?? 0))
		})).filter((l) => l.nama),
		iuranLombaPerSiswa: angkaAtauNull(p.iuranLombaPerSiswa),
		diimpor: teks(p.diimpor)
	};
};

/** Semua paket: nasional dulu, lalu sekolah, lalu hasil impor. */
export const susunPaket = (simpanan: PengaturanAturan | null, sumberReguler: number[]): PaketAturan[] => {
	const lain = (simpanan?.paket ?? []).map(rapikanPaket).filter((p): p is PaketAturan => !!p);
	const sekolah = lain.find((p) => p.id === PAKET_SEKOLAH) ?? paketSekolah();
	return [
		paketNasional(sumberReguler, simpanan?.nasionalAktif !== false),
		{ ...sekolah, tingkat: "sekolah" },
		...lain.filter((p) => p.id !== PAKET_SEKOLAH)
	];
};

/** Aturan porsi dari semua paket aktif, id dibuat unik per paket dan diberi info asal. */
export const porsiGabungan = (paket: PaketAturan[]): AturanPorsi[] =>
	paket.filter((p) => p.aktif).flatMap((p) => p.porsi.map((a) => ({
		...a,
		id: `${p.id}:${a.id}`,
		asal: { paketId: p.id, paketNama: p.nama, tingkat: p.tingkat, aturanId: a.id }
	})));

/** Cabang lomba dari semua paket aktif (paket kecamatan/kabupaten dan aturan sekolah). */
export const lombaGabungan = (paket: PaketAturan[]): LombaRef[] => paket.filter((p) => p.aktif).flatMap((p) => p.lomba);

/** Iuran lomba per siswa dari paket aktif pertama yang mengisinya. */
export const iuranLombaAktif = (paket: PaketAturan[]): number | null =>
	paket.find((p) => p.aktif && p.iuranLombaPerSiswa && p.iuranLombaPerSiswa > 0)?.iuranLombaPerSiswa ?? null;

export interface KodeDiLuarDaftar {
	paketId: string
	paketNama: string
	item: ItemPorsi[]
}

/** Item draft yang memakai kode kegiatan di luar daftar pilihan setiap paket aktif yang mewajibkannya. */
export const cekKodePilihan = (paket: PaketAturan[], sumberDana: number, items: ItemPorsi[]): KodeDiLuarDaftar[] =>
	paket
		.filter((p) => p.aktif && p.kodeWajib && p.kodeKegiatan.length && (!p.sumberDana.length || p.sumberDana.includes(sumberDana)))
		.map((p) => {
			const boleh = new Set(p.kodeKegiatan.map((k) => k.kode));
			return { paketId: p.id, paketNama: p.nama, item: items.filter((i) => i.kodeKegiatan && !boleh.has(i.kodeKegiatan)) };
		})
		.filter((h) => h.item.length);

export const pelanggaranKode = (hasil: KodeDiLuarDaftar[]): Pelanggaran[] => hasil.map((h) => {
	const kode = [...new Set(h.item.map((i) => i.kodeKegiatan))].slice(0, 5).join(", ");
	return { id: `kode:${h.paketId}`, nama: `Kode kegiatan (${h.paketNama})`, pesan: `${h.item.length} item memakai kode di luar daftar pilihan: ${kode}${h.item.length > 5 ? ", ..." : ""}` };
});

/** Satu kode bisa muncul di beberapa paket (mis. nasional dan pilihan kabupaten). */
export interface KodeGabungan extends KodeKegiatanRef {
	paket: { id: string, nama: string, tingkat: TingkatPaket, wajib: boolean }[]
}

export const kodeGabungan = (paket: PaketAturan[]): KodeGabungan[] => {
	const peta = new Map<string, KodeGabungan>();
	for (const p of paket) {
		for (const k of p.kodeKegiatan) {
			const ada = peta.get(k.kode);
			const tanda = { id: p.id, nama: p.nama, tingkat: p.tingkat, wajib: p.kodeWajib };
			if (ada) {
				ada.paket.push(tanda);
				if (!ada.uraian && k.uraian) Object.assign(ada, { uraian: k.uraian, program: k.program, subProgram: k.subProgram });
			} else {
				peta.set(k.kode, { ...k, paket: [tanda] });
			}
		}
	}
	return [...peta.values()].sort((a, b) => a.kode.localeCompare(b.kode, undefined, { numeric: true }));
};

// ---- Impor Excel ----

export interface KodeImpor { kode: string, program: string, subProgram: string, uraian: string }
export interface PorsiImpor { nama: string, jenis: "min" | "maks", persen: number, kegiatan: string[], rekening: string[], kata: string[], induk: string | null, catatan: string }

export type LembarImpor = { namaLembar: string, judul: string } & (
	| { jenis: "kode", kode: KodeImpor[] }
	| { jenis: "matriks", baris: BarisMatriks[] }
	| { jenis: "porsi", aturan: PorsiImpor[] }
	| { jenis: "lomba", lomba: LombaRef[] }
);

export interface ImporExcel {
	berkas: string
	lembar: LembarImpor[]
	dilewati: string[]
}

/** Lembar kode yang isinya sudah ada di referensi nasional (mis. "Kode Kegiatan lengkap"). */
export const samaDenganNasional = (kode: KodeImpor[]) => {
	const nasional = new Set(KODE_KEGIATAN_NASIONAL.map(([k]) => k));
	return kode.length >= nasional.size * 0.9 && kode.every((k) => nasional.has(k.kode));
};

/** Baris aturan porsi dari Excel → aturan dengan rincian (baris ber-Induk dipasang ke aturan induknya). */
export const porsiDariImpor = (baris: PorsiImpor[], sumberDana: number[]): AturanPorsi[] => {
	const induk: AturanPorsi[] = [];
	const kriteria = (b: PorsiImpor) => ({ kegiatan: b.kegiatan, rekening: b.rekening, kata: b.kata });
	for (const b of baris.filter((x) => !x.induk)) {
		induk.push({ id: idBaru(), nama: b.nama, jenis: b.jenis, persen: b.persen, aktif: true, sumberDana: [...sumberDana], kriteria: kriteria(b), rincian: [], catatan: b.catatan });
	}
	for (const b of baris.filter((x) => x.induk)) {
		const target = induk.find((a) => a.nama.toLowerCase() === b.induk?.toLowerCase());
		const r = { id: idBaru(), nama: b.nama, jenis: b.jenis, persen: b.persen, kriteria: kriteria(b) };
		if (target) target.rincian.push(r);
		// Induk tidak ditemukan: jadikan aturan sendiri supaya tidak hilang diam-diam.
		else induk.push({ ...r, aktif: true, sumberDana: [...sumberDana], rincian: [], catatan: `${b.catatan} (induk "${b.induk}" tidak ditemukan)`.trim() });
	}
	return induk.map(rapikanAturan);
};

/** Tahun 20xx pertama yang muncul di teks (judul lembar/nama file). */
const POLA_TAHUN = /\b(20\d{2})\b/;

export const tahunDariTeks = (...xs: string[]) => {
	for (const x of xs) {
		const m = x.match(POLA_TAHUN);
		if (m) return Number(m[1]);
	}
	return null;
};

// ---- Matriks kegiatan kabupaten vs draft ----

/** Kegiatan bernomor di matriks beserta rinciannya (a., b., ...). */
export interface KegiatanMatriks {
	paketId: string
	paketNama: string
	kegiatan: BarisMatriks
	rincian: BarisMatriks[]
}

export interface CekMatriks extends KegiatanMatriks {
	/** Id item draft yang namanya cocok dengan kegiatan atau salah satu rinciannya. */
	itemCocok: string[]
}

// Kata umum & jenis biaya (mamin, atk, ...) tidak membedakan kegiatan.
const KATA_UMUM = new Set([
	"dan",
	"atau",
	"yang",
	"untuk",
	"bagi",
	"dari",
	"dengan",
	"pada",
	"dalam",
	"serta",
	"sesuai",
	"dll",
	"dsb",
	"lainnya",
	"kebutuhan",
	"kegiatan",
	"pelaksanaan",
	"pengadaan",
	"penyelenggaraan",
	"penyediaan",
	"sekolah",
	"satuan",
	"pendidikan",
	"kelas",
	"tahun",
	"mamin",
	"atk",
	"fotokopi",
	"penggandaan",
	"narsum",
	"spanduk",
	"cetak",
	"biaya",
	"belanja",
	"jika",
	"ada"
]);
// Isi kurung berupa daftar (mamin, atk, ...) dibuang; satu kata dalam kurung, mis. "(TKA)", dipertahankan sebagai singkatan.
const POLA_KURUNG = /\(([^)]*)\)/g;
const POLA_SATU_KATA = /^\s*[a-z0-9]+\s*$/i;
const POLA_KAPITAL = /\b[A-Z][A-Z0-9]{2,7}\b/g;
const POLA_HURUF_KECIL = /[a-z]/;
const POLA_BUKAN_HURUF = /[^a-z0-9]+/;
const POLA_ANGKA_SAJA = /^\d+$/;
const POLA_PENANDA = /^\s*(?:[a-z]|\d+)[.)]\s+/i;

const buangKurung = (teks: string) => teks.replace(POLA_KURUNG, (_, isi: string) => (POLA_SATU_KATA.test(isi) ? ` ${isi} ` : " "));

export const kataKunci = (teks: string) => [...new Set(buangKurung(teks).toLowerCase().split(POLA_BUKAN_HURUF).filter((k) => k.length >= 3 && !KATA_UMUM.has(k) && !POLA_ANGKA_SAJA.test(k)))];

/**
 * Singkatan khas kegiatan (PPKSP, TPPK, TKA): satu kata dalam kurung, atau kata berhuruf kapital
 * di nama yang tidak seluruhnya kapital. Item yang memuat singkatan ini dianggap cocok.
 */
export const singkatan = (teks: string) => {
	const hasil = new Set<string>();
	for (const [, isi] of teks.matchAll(POLA_KURUNG)) {
		if (isi && POLA_SATU_KATA.test(isi) && isi.trim().length >= 3) hasil.add(isi.trim().toLowerCase());
	}
	if (POLA_HURUF_KECIL.test(buangKurung(teks))) {
		for (const [k] of buangKurung(teks).matchAll(POLA_KAPITAL)) {
			if (!KATA_UMUM.has(k.toLowerCase())) hasil.add(k.toLowerCase());
		}
	}
	return hasil;
};

/**
 * Nama kegiatan matriks cocok dengan uraian item draft bila item memuat singkatannya (PPKSP), atau kata kuncinya sama:
 * kegiatan pendek (≤ 2 kata kunci) harus sama semua; lebih panjang cukup 2 kata dan
 * menutup separuh kata kegiatan atau sebagian besar kata item.
 */
export const namaCocok = (namaMatriks: string, uraianItem: string) => {
	const a = kataKunci(namaMatriks);
	const b = kataKunci(uraianItem);
	if (!a.length || !b.length) return false;
	const set = new Set(b);
	if ([...singkatan(namaMatriks)].some((k) => set.has(k))) return true;
	const sama = a.filter((k) => set.has(k)).length;
	if (a.length <= 2) return sama === a.length;
	return sama >= 2 && (sama / a.length >= 0.5 || sama / b.length >= 0.6);
};

/** "a. Pengecatan Gedung" → "Pengecatan Gedung". */
export const tanpaPenanda = (nama: string) => nama.replace(POLA_PENANDA, "").trim();

/** Kelompokkan baris matriks: kegiatan bernomor + rincian di bawahnya. */
export const kegiatanMatriks = (p: PaketAturan): KegiatanMatriks[] => {
	const hasil: KegiatanMatriks[] = [];
	for (const b of p.matriks) {
		const induk = hasil.at(-1);
		if (b.induk && induk && induk.kegiatan.nama === b.induk) induk.rincian.push(b);
		else hasil.push({ paketId: p.id, paketNama: p.nama, kegiatan: b, rincian: [] });
	}
	return hasil;
};

/** Cek kegiatan matriks paket aktif (tahun & sumber dana sesuai) terhadap item draft. */
export const cekMatriks = (paket: PaketAturan[], draft: { tahun: number, sumberDana: number }, items: ItemPorsi[]): CekMatriks[] =>
	paket
		.filter((p) => p.aktif && p.matriks.length && (!p.tahun || p.tahun === draft.tahun) && (!p.sumberDana.length || p.sumberDana.includes(draft.sumberDana)))
		.flatMap(kegiatanMatriks)
		.map((k) => {
			const nama = [k.kegiatan.nama, ...k.rincian.map((r) => r.nama)];
			return { ...k, itemCocok: items.filter((i) => nama.some((n) => namaCocok(n, i.uraian))).map((i) => i.id) };
		});

export const pelanggaranMatriks = (hasil: CekMatriks[]): Pelanggaran[] => {
	const perPaket = new Map<string, { nama: string, belum: string[] }>();
	for (const h of hasil.filter((x) => !x.itemCocok.length)) {
		const p = perPaket.get(h.paketId) ?? { nama: h.paketNama, belum: [] };
		p.belum.push(tanpaPenanda(h.kegiatan.nama));
		perPaket.set(h.paketId, p);
	}
	return Array.from(perPaket.entries(), ([id, p]) => ({
		id: `matriks:${id}`,
		nama: `Matriks kegiatan (${p.nama})`,
		pesan: `${p.belum.length} kegiatan belum terlihat di draft: ${p.belum.slice(0, 3).join(", ")}${p.belum.length > 3 ? ", ..." : ""}`
	}));
};

/** Baris matriks → item draft baru: harga dari matriks, volume 1 di bulan yang ditandai (rincian ikut bulan kegiatannya). */
export const itemDariMatriks = (b: BarisMatriks, bulanInduk: number[] = []): Omit<DraftItem, "id" | "urutan"> => {
	const bulan = b.bulan.length ? b.bulan : bulanInduk;
	return {
		kodeKegiatan: null,
		kodeRekening: null,
		uraian: tanpaPenanda(b.nama),
		satuan: null,
		hargaSatuan: b.harga ?? 0,
		volumeBulan: Array.from({ length: 12 }, (_, i) => (bulan.includes(i + 1) ? 1 : 0)),
		sumberIdRapbs: null
	};
};

/** Item yang ditambahkan untuk satu kegiatan: rinciannya bila ada, selain itu kegiatannya sendiri. */
export const itemKegiatan = (k: KegiatanMatriks) =>
	k.rincian.length ? k.rincian.map((r) => itemDariMatriks(r, k.kegiatan.bulan)) : [itemDariMatriks(k.kegiatan)];
