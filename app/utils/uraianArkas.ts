/** Pencocokan uraian item draft dengan daftar uraian ARKAS. */
import type { StandarHarga } from "./types";

const SPASI = /\s+/g;
const BUKAN_KATA = /[^a-z0-9]+/;
const rapi = (s: string | null) => (s ?? "").trim().replace(SPASI, " ").toLowerCase();

/** Barang dengan nama persis sama, diutamakan yang satuannya juga sama. */
export const uraianPersis = (barang: StandarHarga[], uraian: string, satuan: string | null) => {
	const sama = barang.filter((b) => rapi(b.namaBarang) === rapi(uraian));
	return sama.find((b) => rapi(b.satuan) === rapi(satuan)) ?? sama[0] ?? null;
};

/** Barang yang memuat kata-kata yang diketik, dari yang paling banyak cocok. Kosong = semua. */
export const saringUraian = (barang: StandarHarga[], cari: string, batas = 100) => {
	const kata = [...new Set(rapi(cari).split(BUKAN_KATA).filter((k) => k.length > 1))];
	if (!kata.length) return barang.slice(0, batas);
	return barang
		.map((b) => ({ b, skor: kata.filter((k) => rapi(b.namaBarang).includes(k)).length }))
		.filter((x) => x.skor)
		.sort((x, y) => y.skor - x.skor)
		.slice(0, batas)
		.map((x) => x.b);
};
