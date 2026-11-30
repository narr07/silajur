// Bandingkan semua toko SIPLah sekaligus: satu baris per item RKAS, harga dari setiap toko,
// dan toko termurah. Menggabungkan laporan pencocokan per toko (siplah_match_prices).
// Fungsi murni supaya bisa dites.

import type { SiplahMatchItem, SiplahMatchReport, SiplahProduk, TabelXlsx } from "./api";
import { hargaBanding } from "./siplahPlatform";

export interface HargaToko {
	tokoId: number
	tokoNama: string
	produk: SiplahProduk
	/** Skor kecocokan nama (100 = persis). */
	score: number
	status: SiplahMatchItem["status"]
}

export interface BarisSemuaToko {
	sourceId: string
	namaRkas: string
	satuan: string | null
	volume: number
	hargaRkas: number
	totalRkas: number
	kodeRekening: string | null
	sumberDana: string | null
	/** Produk cocok per toko (kunci = id toko); toko yang tidak menjual item ini tidak ada. */
	toko: Record<number, HargaToko>
	/** Toko dengan harga banding terendah (harga zona = tertinggi, seperti perkiraan); null bila tidak ada toko yang menjual. */
	termurah: HargaToko | null
	/** (harga RKAS - harga termurah) × volume; positif = hemat. */
	hemat: number
}

export interface RingkasTokoSemua {
	tokoId: number
	tokoNama: string
	/** Item RKAS yang ada di toko ini. */
	cocok: number
	/** Item yang paling murah di toko ini. */
	termurah: number
	/** Total harga toko untuk item yang paling murah di sini. */
	totalTermurah: number
}

export interface RingkasSemuaToko {
	totalItem: number
	adaDiToko: number
	tidakAdaDiToko: number
	/** Pagu RKAS untuk item yang ada di minimal satu toko. */
	paguCocok: number
	/** Total belanja bila setiap item dibeli di toko termurahnya. */
	totalTermurah: number
	/** paguCocok - totalTermurah: positif = lebih hemat dari pagu. */
	hemat: number
	perToko: RingkasTokoSemua[]
}

/** Gabungkan laporan pencocokan setiap toko menjadi satu tabel per item RKAS. */
export const gabungSemuaToko = (laporan: SiplahMatchReport[]): { baris: BarisSemuaToko[], ringkas: RingkasSemuaToko } => {
	const peta = new Map<string, BarisSemuaToko>();
	for (const lap of laporan) {
		for (const it of lap.items) {
			let b = peta.get(it.sourceId);
			if (!b) {
				b = {
					sourceId: it.sourceId,
					namaRkas: it.namaRkas,
					satuan: it.satuan,
					volume: it.volume,
					hargaRkas: it.hargaRkas,
					totalRkas: it.totalRkas,
					kodeRekening: it.kodeRekening,
					sumberDana: it.sumberDana,
					toko: {},
					termurah: null,
					hemat: 0
				};
				peta.set(it.sourceId, b);
			}
			if (it.matchedProduct) {
				b.toko[lap.toko.id] = { tokoId: lap.toko.id, tokoNama: lap.toko.nama, produk: it.matchedProduct, score: it.score, status: it.status };
			}
		}
	}

	const baris = [...peta.values()];
	for (const b of baris) {
		const pilihan = Object.values(b.toko);
		// Harga sama: pilih yang namanya paling cocok.
		b.termurah = pilihan.reduce<HargaToko | null>((min, h) => {
			if (!min) return h;
			const a = hargaBanding(h.produk);
			const m = hargaBanding(min.produk);
			return a < m || (a === m && h.score > min.score) ? h : min;
		}, null);
		b.hemat = b.termurah ? Math.round((b.hargaRkas - hargaBanding(b.termurah.produk)) * (b.volume || 1)) : 0;
	}

	const ada = baris.filter((b) => b.termurah);
	const paguCocok = ada.reduce((s, b) => s + b.totalRkas, 0);
	const hargaTermurah = (b: BarisSemuaToko) => (b.termurah ? hargaBanding(b.termurah.produk) : 0);
	const totalTermurah = ada.reduce((s, b) => s + Math.round(hargaTermurah(b) * (b.volume || 1)), 0);
	const perToko = laporan.map((lap) => {
		const di = ada.filter((b) => b.termurah?.tokoId === lap.toko.id);
		return {
			tokoId: lap.toko.id,
			tokoNama: lap.toko.nama,
			cocok: baris.filter((b) => b.toko[lap.toko.id]).length,
			termurah: di.length,
			totalTermurah: di.reduce((s, b) => s + Math.round(hargaTermurah(b) * (b.volume || 1)), 0)
		};
	});

	return {
		baris,
		ringkas: {
			totalItem: baris.length,
			adaDiToko: ada.length,
			tidakAdaDiToko: baris.length - ada.length,
			paguCocok,
			totalTermurah,
			hemat: paguCocok - totalTermurah,
			perToko
		}
	};
};

/** Tabel Excel perbandingan semua toko: bukti pembanding penyedia (minimal 2 penyedia). */
export const tabelSemuaToko = (
	baris: BarisSemuaToko[],
	toko: { id: number, nama: string }[],
	ringkas: RingkasSemuaToko,
	info: { judul: string, sumber: string, tahun: number }
): TabelXlsx => ({
	namaLembar: "Perbandingan Toko",
	judul: info.judul,
	subjudul: `Tahun anggaran ${info.tahun} · ${info.sumber}`,
	info: [
		["Item dibandingkan", `${ringkas.totalItem} item, ${ringkas.adaDiToko} ada di minimal satu toko`],
		["Toko", toko.map((t) => t.nama).join(", ")],
		["Harga zona", "dipakai harga tertinggi (sama dengan perkiraan anggaran)"]
	],
	kolom: [
		{ judul: "No", lebar: 5, jenis: "angka" },
		{ judul: "Uraian belanja RKAS", lebar: 40, jenis: "teks" },
		{ judul: "Volume", lebar: 9, jenis: "angka" },
		{ judul: "Satuan", lebar: 9, jenis: "teks" },
		{ judul: "Harga RKAS", lebar: 14, jenis: "uang" },
		...toko.flatMap((t) => [
			{ judul: `${t.nama}: produk`, lebar: 32, jenis: "teks" as const },
			{ judul: `${t.nama}: harga`, lebar: 14, jenis: "uang" as const }
		]),
		{ judul: "Toko termurah", lebar: 22, jenis: "teks" },
		{ judul: "Harga termurah", lebar: 14, jenis: "uang" },
		{ judul: "Hemat (+) / lebih (-)", lebar: 16, jenis: "uang" }
	],
	baris: baris.map((b, i) => [
		i + 1,
		b.namaRkas,
		b.volume,
		b.satuan ?? "",
		b.hargaRkas,
		...toko.flatMap((t) => {
			const h = b.toko[t.id];
			return h ? [h.produk.nama, hargaBanding(h.produk)] : ["", null];
		}),
		b.termurah?.tokoNama ?? "Tidak ada di toko",
		b.termurah ? hargaBanding(b.termurah.produk) : null,
		b.termurah ? b.hemat : null
	]),
	total: null
});
