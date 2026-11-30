// Mitra SIPLah yang katalognya bisa diambil Lajur, dan cara menampilkan harganya.
// Harus sejalan dengan src-tauri/src/siplah (kode platform & harga_banding).

import type { SiplahProduk } from "./api";
import { rupiah } from "./format";

export type SiplahPlatform = "tokoladang" | "gramedia" | "intan" | "temprina" | "masmedia";

export const PLATFORM_SIPLAH: Record<SiplahPlatform, { label: string, contoh: string }> = {
	tokoladang: { label: "Toko Ladang", contoh: "https://siplah.tokoladang.co.id/m/nama-toko.12345" },
	gramedia: { label: "Gramedia", contoh: "https://siplahgramedia.id/main/penyedia/..." },
	intan: { label: "Intan Pariwara", contoh: "https://siplah.intanonline.com/frontend/web/store/nama-toko" },
	temprina: { label: "Temprina", contoh: "https://siplah.temprina.co.id/store/nama-toko" },
	masmedia: { label: "Masmedia", contoh: "https://siplahmasmedia.co.id/vendor/3347_1234" }
};

/** Label platform; nilai tak dikenal (data lama) dianggap Toko Ladang. */
export const labelPlatform = (platform: string | null | undefined) =>
	PLATFORM_SIPLAH[(platform ?? "tokoladang") as SiplahPlatform]?.label ?? platform ?? "Toko Ladang";

/** Harga untuk perbandingan & perkiraan: harga zona tertinggi agar anggaran tidak kurang. */
export const hargaBanding = (p: Pick<SiplahProduk, "harga" | "hargaMax">) => Math.max(p.harga, p.hargaMax ?? p.harga);

/** "Rp 86.900 – Rp 181.100" untuk harga zona, atau satu harga. */
export const labelHarga = (p: Pick<SiplahProduk, "harga" | "hargaMax">) =>
	p.hargaMax && p.hargaMax > p.harga ? `${rupiah(p.harga)} – ${rupiah(p.hargaMax)}` : rupiah(p.harga);

/** Halaman produk di situs asal (produk Toko Ladang lama belum punya url tersimpan). */
export const urlProduk = (p: Pick<SiplahProduk, "id" | "url">) => p.url ?? `https://siplah.tokoladang.co.id/p/produk.${p.id}`;

// ---- Penyaring katalog produk (per toko & semua toko) ----

export type UrutProduk = "asal" | "murah" | "mahal" | "nama" | "terlaris";

export const URUT_PRODUK: { label: string, value: UrutProduk }[] = [
	{ label: "Urutan toko", value: "asal" },
	{ label: "Harga termurah", value: "murah" },
	{ label: "Harga termahal", value: "mahal" },
	{ label: "Nama A–Z", value: "nama" },
	{ label: "Paling laris", value: "terlaris" }
];

export interface SaringProduk {
	/** Kata dicari di nama produk; beberapa kata = semuanya harus ada (urutan bebas). */
	cari: string
	hargaMin: number | null
	hargaMaks: number | null
	urut: UrutProduk
}

export const saringanKosong = (urut: UrutProduk = "asal"): SaringProduk => ({ cari: "", hargaMin: null, hargaMaks: null, urut });

const SPASI = /\s+/;

/**
 * Saring & urutkan produk. Harga zona (harga..hargaMax) lolos bila rentangnya menyentuh batas harga.
 * Urutan harga memakai harga terendah produk; harga sama diurutkan menurut nama.
 */
export const saringProduk = <T extends Pick<SiplahProduk, "nama" | "harga" | "hargaMax" | "terjual">>(produk: T[], s: SaringProduk): T[] => {
	const kata = s.cari.trim().toLowerCase().split(SPASI).filter(Boolean);
	const min = s.hargaMin && s.hargaMin > 0 ? s.hargaMin : null;
	const maks = s.hargaMaks && s.hargaMaks > 0 ? s.hargaMaks : null;
	const hasil = produk.filter((p) => {
		const nama = p.nama.toLowerCase();
		if (!kata.every((k) => nama.includes(k))) return false;
		const atas = Math.max(p.harga, p.hargaMax ?? p.harga);
		if (min !== null && atas < min) return false;
		if (maks !== null && p.harga > maks) return false;
		return true;
	});
	const nama = (a: T, b: T) => a.nama.localeCompare(b.nama, "id");
	switch (s.urut) {
		case "murah": return hasil.sort((a, b) => a.harga - b.harga || nama(a, b));
		case "mahal": return hasil.sort((a, b) => b.harga - a.harga || nama(a, b));
		case "nama": return hasil.sort(nama);
		case "terlaris": return hasil.sort((a, b) => b.terjual - a.terjual || a.harga - b.harga);
		default: return hasil;
	}
};
