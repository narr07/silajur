// Pemetaan porsi anggaran pada draft RKAS: cek batas porsi (bawaan: buku min. 10%)
// dan aturan buatan pengguna, termasuk rincian (mis. buku 10% = teks 5% + nonteks 5%).
//
// Kode kegiatan ARKAS berbentuk "SNP.KOMPONEN.KEGIATAN." (mis. "05.02.03." = Standar Sarpras,
// komponen 02 Pengembangan Perpustakaan, kegiatan 03 Pengadaan Buku Teks Utama/Pendamping).
// Pola kegiatan boleh memakai "*" untuk satu segmen: "*.12." = komponen Pembayaran Honor di SNP mana pun.

import type { DraftItem } from "./types";
import { rupiah } from "./format";

/** Nama sumber dana BOS Reguler (tempat batas buku Juknis berlaku). */
export const POLA_REGULER = /reguler/i;

export type JenisBatas = "min" | "maks";

export interface KriteriaPorsi {
	/** Pola kode kegiatan (awalan, "*" = satu segmen bebas), mis. "*.02." atau "05.02.03.". */
	kegiatan: string[]
	/** Awalan kode rekening, mis. "5.2.05.01.01". */
	rekening: string[]
	/** Kata yang dicari di uraian item (tanpa beda huruf besar/kecil). */
	kata: string[]
}

export interface RincianPorsi {
	id: string
	nama: string
	jenis: JenisBatas
	/** Persen dari total draft (bukan dari induk), supaya mudah dibaca: "buku 10% = 5% + 5%". */
	persen: number
	kriteria: KriteriaPorsi
}

export interface AturanPorsi {
	id: string
	nama: string
	jenis: JenisBatas
	persen: number
	aktif: boolean
	/** Sumber dana tempat aturan berlaku; kosong = semua sumber dana. */
	sumberDana: number[]
	kriteria: KriteriaPorsi
	/** Pecahan aturan. Dicari hanya di antara item yang cocok dengan aturan induk. */
	rincian: RincianPorsi[]
	catatan?: string
	/** Paket asal aturan (Nasional, Kabupaten, Sekolah, ...); diisi saat paket digabung. */
	asal?: AsalAturan
}

export interface AsalAturan {
	paketId: string
	paketNama: string
	tingkat: string
	/** Id aturan di dalam paketnya (id gabungan = "paket:aturan"). */
	aturanId: string
}

export type StatusPorsi = "aman" | "kurang" | "lebih";

export interface HasilPorsi {
	id: string
	nama: string
	jenis: JenisBatas
	persen: number
	/** Jumlah rupiah item yang cocok. */
	nilai: number
	/** Porsi aktual terhadap total draft, dalam persen. */
	persenAktual: number
	/** Batas dalam rupiah (persen × total). */
	batas: number
	status: StatusPorsi
	/** Rupiah yang perlu ditambah (min) atau dikurangi (maks) supaya aman; 0 bila sudah aman. */
	selisih: number
	itemIds: string[]
}

export interface HasilAturan extends HasilPorsi {
	catatan?: string
	asal?: AsalAturan
	rincian: HasilPorsi[]
	/** Jumlah persen rincian; dibandingkan dengan persen induk di UI. */
	persenRincian: number
}

export interface ItemPorsi {
	id: string
	kodeKegiatan: string | null
	kodeRekening: string | null
	uraian: string
	jumlah: number
}

/** Item draft RKAS → item pemetaan; jumlah = total volume 12 bulan × harga satuan (sama dengan halaman draft). */
export const keItemPorsi = (it: Pick<DraftItem, "id" | "kodeKegiatan" | "kodeRekening" | "uraian" | "hargaSatuan" | "volumeBulan">): ItemPorsi => ({
	id: it.id,
	kodeKegiatan: it.kodeKegiatan,
	kodeRekening: it.kodeRekening,
	uraian: it.uraian,
	jumlah: Math.round(it.volumeBulan.reduce((a, b) => a + (b || 0), 0) * it.hargaSatuan)
});

export const kriteriaKosong = (): KriteriaPorsi => ({ kegiatan: [], rekening: [], kata: [] });

export const idBaru = () => Math.random().toString(36).slice(2, 10);

/**
 * Aturan bawaan: hanya buku minimal 10% (Juknis BOSP, BOS Reguler). Batas lain (honor, pemeliharaan, dst.)
 * ditambahkan sendiri oleh pengguna setelah dicek ke peraturan yang berlaku.
 * `sumberDanaReguler` = id sumber dana yang namanya mengandung "reguler"; kosong = berlaku untuk semua.
 */
export const aturanBawaan = (sumberDanaReguler: number[] = []): AturanPorsi[] => [
	{
		id: "buku",
		nama: "Buku",
		jenis: "min",
		persen: 10,
		aktif: true,
		sumberDana: [...sumberDanaReguler],
		kriteria: { kegiatan: [], rekening: ["5.2.05.01.01"], kata: [] },
		rincian: [],
		catatan: "Juknis BOSP: buku paling sedikit 10%. Dihitung dari rekening Belanja Modal Buku (5.2.05.01.01.*)."
	}
];

const batasPersen = (n: number) => Math.min(100, Math.max(0, Number(n) || 0));

const bersih = (xs: string[] | undefined) => [...new Set((xs ?? []).map((x) => String(x).trim()).filter(Boolean))];

const rapikanKriteria = (k: Partial<KriteriaPorsi> | undefined): KriteriaPorsi => ({
	kegiatan: bersih(k?.kegiatan),
	rekening: bersih(k?.rekening),
	kata: bersih(k?.kata)
});

/** Rapikan isian dari penyimpanan/form: buang nilai kosong, batasi persen 0–100. */
export const rapikanAturan = (a: AturanPorsi): AturanPorsi => ({
	...a,
	nama: a.nama.trim() || "Aturan",
	persen: batasPersen(a.persen),
	sumberDana: [...new Set((a.sumberDana ?? []).map(Number).filter(Number.isFinite))],
	kriteria: rapikanKriteria(a.kriteria),
	rincian: (a.rincian ?? []).map((r) => ({ ...r, nama: r.nama.trim() || "Rincian", persen: batasPersen(r.persen), kriteria: rapikanKriteria(r.kriteria) }))
});

const segmen = (kode: string) => kode.split(".").filter(Boolean);

/** Cocokkan kode kegiatan dengan pola awalan per segmen; "*" cocok dengan segmen apa pun. */
export const cocokKegiatan = (kode: string | null, pola: string) => {
	if (!kode) return false;
	const k = segmen(kode);
	const p = segmen(pola);
	if (!p.length || p.length > k.length) return false;
	return p.every((s, i) => s === "*" || s === k[i]);
};

export const kriteriaKosongkah = (k: KriteriaPorsi) => !k.kegiatan.length && !k.rekening.length && !k.kata.length;

/** Item cocok bila memenuhi salah satu kriteria (kegiatan ATAU rekening ATAU kata). */
export const cocokKriteria = (it: Pick<ItemPorsi, "kodeKegiatan" | "kodeRekening" | "uraian">, k: KriteriaPorsi) => {
	if (k.kegiatan.some((p) => cocokKegiatan(it.kodeKegiatan, p))) return true;
	const rek = it.kodeRekening ?? "";
	if (rek && k.rekening.some((p) => rek.startsWith(p))) return true;
	const uraian = it.uraian.toLowerCase();
	return k.kata.some((w) => uraian.includes(w.toLowerCase()));
};

const nilaiPorsi = (
	o: { id: string, nama: string, jenis: JenisBatas, persen: number },
	items: ItemPorsi[],
	total: number
): HasilPorsi => {
	const nilai = items.reduce((s, i) => s + i.jumlah, 0);
	const persenAktual = total > 0 ? (nilai / total) * 100 : 0;
	const batasTepat = (o.persen / 100) * total;
	// Minimal dibulatkan ke atas, maksimal ke bawah: pembulatan tidak boleh membuat aturan tampak lolos.
	const batas = o.jenis === "min" ? Math.ceil(batasTepat) : Math.floor(batasTepat);
	let status: StatusPorsi = "aman";
	let selisih = 0;
	if (o.jenis === "min" && nilai < batas) {
		status = "kurang";
		selisih = batas - nilai;
	} else if (o.jenis === "maks" && nilai > batas) {
		status = "lebih";
		selisih = nilai - batas;
	}
	return { id: o.id, nama: o.nama, jenis: o.jenis, persen: o.persen, nilai, persenAktual, batas, status, selisih, itemIds: items.map((i) => i.id) };
};

/** Aturan aktif yang berlaku untuk sumber dana draft. */
export const aturanBerlaku = (aturan: AturanPorsi[], sumberDana: number) =>
	aturan.filter((a) => a.aktif && (!a.sumberDana.length || a.sumberDana.includes(sumberDana)));

/** Hitung semua aturan yang berlaku untuk satu draft. Basis persen = total draft. */
export const hitungPemetaan = (aturan: AturanPorsi[], sumberDana: number, items: ItemPorsi[]): HasilAturan[] => {
	const total = items.reduce((s, i) => s + i.jumlah, 0);
	return aturanBerlaku(aturan, sumberDana).map((a) => {
		const cocok = items.filter((i) => cocokKriteria(i, a.kriteria));
		const induk = nilaiPorsi(a, cocok, total);
		return {
			...induk,
			catatan: a.catatan,
			asal: a.asal,
			persenRincian: a.rincian.reduce((s, r) => s + r.persen, 0),
			rincian: a.rincian.map((r) => nilaiPorsi(r, cocok.filter((i) => cocokKriteria(i, r.kriteria)), total))
		};
	});
};

export interface Pelanggaran {
	id: string
	/** "Buku" atau "Buku › Buku teks". */
	nama: string
	pesan: string
}

export const persenTeks = (n: number) => `${n.toLocaleString("id-ID", { maximumFractionDigits: 2 })}%`;

const pesanPorsi = (h: HasilPorsi) =>
	h.status === "kurang"
		? `${persenTeks(h.persenAktual)} dari minimal ${persenTeks(h.persen)}, kurang ${rupiah(h.selisih)}`
		: `${persenTeks(h.persenAktual)} dari maksimal ${persenTeks(h.persen)}, lebih ${rupiah(h.selisih)}`;

/** Daftar aturan/rincian yang belum terpenuhi, untuk peringatan di halaman draft. */
export const daftarPelanggaran = (hasil: HasilAturan[]): Pelanggaran[] => hasil.flatMap((h) => [
	...(h.status === "aman" ? [] : [{ id: h.id, nama: h.nama, pesan: pesanPorsi(h) }]),
	...h.rincian.filter((r) => r.status !== "aman").map((r) => ({ id: `${h.id}/${r.id}`, nama: `${h.nama} › ${r.nama}`, pesan: pesanPorsi(r) }))
]);

export interface PetaKomponen {
	/** Segmen komponen, mis. "02"; "" untuk item tanpa kode kegiatan. */
	kode: string
	nama: string
	nilai: number
	persen: number
	jumlahItem: number
}

/** Ringkasan per komponen BOS (segmen kedua kode kegiatan). */
export const petaKomponen = (items: ItemPorsi[], kodeNames: Record<string, string>): PetaKomponen[] => {
	const total = items.reduce((s, i) => s + i.jumlah, 0);
	const nama = new Map<string, string>();
	for (const [kode, n] of Object.entries(kodeNames)) {
		const s = segmen(kode);
		if (s.length === 2 && s[1] && !nama.has(s[1])) nama.set(s[1], n);
	}
	const grup = new Map<string, PetaKomponen>();
	for (const it of items) {
		const s = segmen(it.kodeKegiatan ?? "");
		const kode = s[1] ?? "";
		// Nama komponen diambil dari kode SNP item ini dulu, baru nama umum segmen tersebut.
		const n = (s.length >= 2 ? kodeNames[`${s[0]}.${s[1]}.`] : undefined) ?? nama.get(kode) ?? (kode ? `Komponen ${kode}` : "Tanpa kode kegiatan");
		const g = grup.get(kode) ?? { kode, nama: n, nilai: 0, persen: 0, jumlahItem: 0 };
		g.nilai += it.jumlah;
		g.jumlahItem += 1;
		grup.set(kode, g);
	}
	return Array.from(grup.values(), (g) => ({ ...g, persen: total > 0 ? (g.nilai / total) * 100 : 0 }))
		.sort((a, b) => (a.kode || "99").localeCompare(b.kode || "99"));
};
