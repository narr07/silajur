// Penyusun RKAS bertahap, mengikuti urutan kertas kerja Excel kecamatan: belanja modal dulu,
// lalu belanja rutin bulanan, lomba PMBK, kegiatan lainnya, dan terakhir menyeimbangkan
// Tahap I (Januari-Juni) dan Tahap II (Juli-Desember) terhadap pagu.

import type { LombaRef } from "./aturanAnggaran";
import type { HitungTahap } from "./paguDraft";
import type { RefKode } from "./rkasExcel";
import type { DraftItem } from "./types";

export type ItemBaru = Omit<DraftItem, "id" | "urutan">;
type ItemHitung = Pick<DraftItem, "kodeKegiatan" | "kodeRekening" | "uraian" | "volumeBulan" | "hargaSatuan">;

export type LangkahSusun = "modal" | "bulanan" | "lomba" | "lainnya";

/** Kode kegiatan nasional "Pelaksanaan Lomba Lomba". */
export const KODE_LOMBA = "03.03.19.";
/** Ongkos transport per orang di kertas kerja kecamatan. */
export const TRANSPORT_LOMBA = 30_000;

const kosong12 = () => Array.from<number>({ length: 12 }).fill(0);
const volumeItem = (it: Pick<DraftItem, "volumeBulan">) => it.volumeBulan.reduce((a, b) => a + (b || 0), 0);
export const jumlahItem = (it: Pick<DraftItem, "volumeBulan" | "hargaSatuan">) => Math.round(volumeItem(it) * it.hargaSatuan);

/** Jumlah rupiah item pada bulan dari..sampai (indeks 0..11). */
export const jumlahRentang = (it: Pick<DraftItem, "volumeBulan" | "hargaSatuan">, dari: number, sampai: number) => {
	let s = 0;
	for (let b = dari; b <= sampai; b++) s += Math.round((it.volumeBulan[b] || 0) * it.hargaSatuan);
	return s;
};

// ---- Belanja rutin bulanan ----

export interface PolaBulanan {
	id: string
	label: string
	icon: string
	uraian: string
	satuan: string
	/** Kode kegiatan nasional bawaan. */
	kegiatan: string
	/** Pola nama rekening ARKAS. */
	rekening: RegExp
	/** Pola uraian item yang sudah ada di draft. */
	kata: RegExp
	/** tagihan = 1 per bulan; orang = jumlah orang per bulan; peserta = jumlah peserta per pertemuan. */
	jenis: "tagihan" | "orang" | "peserta"
	/** Volume bawaan per bulan. */
	volume: number
	/** Bulan bawaan (0..11). */
	bulan: number[]
}

const SETAHUN = Array.from({ length: 12 }, (_, i) => i);

export const POLA_BULANAN: PolaBulanan[] = [
	{ id: "listrik", label: "Listrik", icon: "i-lucide-zap", uraian: "Membayar tagihan listrik sekolah", satuan: "Bulan", kegiatan: "06.07.01.", rekening: /tagihan listrik/i, kata: /(tagihan|rek\S*|daya|token|pembayaran)\s+listrik/i, jenis: "tagihan", volume: 1, bulan: SETAHUN },
	{ id: "internet", label: "Internet", icon: "i-lucide-wifi", uraian: "Belanja pulsa/kuota internet", satuan: "Bulan", kegiatan: "06.07.05.", rekening: /internet/i, kata: /internet|wifi|kuota/i, jenis: "tagihan", volume: 1, bulan: SETAHUN },
	{ id: "air", label: "Air", icon: "i-lucide-droplet", uraian: "Membayar tagihan air", satuan: "Bulan", kegiatan: "06.07.03.", rekening: /tagihan air/i, kata: /tagihan air|pdam|langganan air/i, jenis: "tagihan", volume: 1, bulan: SETAHUN },
	{ id: "telepon", label: "Telepon", icon: "i-lucide-phone", uraian: "Membayar tagihan telepon", satuan: "Bulan", kegiatan: "06.07.04.", rekening: /tagihan telepon/i, kata: /telepon/i, jenis: "tagihan", volume: 1, bulan: SETAHUN },
	{ id: "koran", label: "Koran/majalah", icon: "i-lucide-newspaper", uraian: "Belanja langganan koran dan majalah", satuan: "Bulan", kegiatan: "06.07.09.", rekening: /surat kabar|majalah/i, kata: /koran|majalah/i, jenis: "tagihan", volume: 1, bulan: SETAHUN },
	{ id: "honor-guru", label: "Honor guru", icon: "i-lucide-graduation-cap", uraian: "Pembayaran honor guru", satuan: "OB", kegiatan: "07.12.01.", rekening: /honorarium guru|tenaga pendidik/i, kata: /honor\S*\s+guru/i, jenis: "orang", volume: 1, bulan: SETAHUN },
	{ id: "honor-tendik", label: "Honor tenaga administrasi", icon: "i-lucide-briefcase", uraian: "Pembayaran honor tenaga administrasi", satuan: "OB", kegiatan: "07.12.03.", rekening: /tenaga administrasi/i, kata: /honor\S*\s+(tenaga\s+)?(administrasi|operator|tendik)/i, jenis: "orang", volume: 1, bulan: SETAHUN },
	{ id: "honor-penunjang", label: "Honor penjaga/kebersihan", icon: "i-lucide-shield", uraian: "Pembayaran honor tenaga penunjang", satuan: "OB", kegiatan: "07.12.04.", rekening: /tenaga (kebersihan|keamanan|penunjang)/i, kata: /honor\S*\s+(tenaga\s+)?(penjaga|kebersihan|keamanan|satpam|penunjang)/i, jenis: "orang", volume: 1, bulan: SETAHUN },
	{ id: "kkg", label: "Konsumsi KKG", icon: "i-lucide-coffee", uraian: "Konsumsi kegiatan KKG", satuan: "Box", kegiatan: "04.06.02.", rekening: /makanan dan minuman/i, kata: /konsumsi.*kkg|kkg.*konsumsi/i, jenis: "peserta", volume: 10, bulan: [1, 3, 8, 10] }
];

/** Rekening ARKAS pertama yang namanya cocok dengan pola. */
export const cariRekening = (refs: RefKode[], pola: RegExp): string | null => refs.find((r) => pola.test(r.uraian))?.kode ?? null;

/** Pola bulanan yang cocok dengan item draft (dari kode kegiatan atau uraiannya). */
export const polaItem = (it: Pick<DraftItem, "kodeKegiatan" | "uraian">): PolaBulanan | null =>
	POLA_BULANAN.find((p) => p.kata.test(it.uraian)) ?? POLA_BULANAN.find((p) => p.jenis !== "peserta" && p.kegiatan === it.kodeKegiatan) ?? null;

export const itemBulanan = (p: PolaBulanan, isi: { uraian?: string, harga: number, volume: number, bulan: number[], kodeKegiatan?: string | null, kodeRekening: string | null }): ItemBaru => {
	const volumeBulan = kosong12();
	for (const b of isi.bulan) {
		if (b >= 0 && b < 12) volumeBulan[b] = isi.volume;
	}
	return {
		kodeKegiatan: isi.kodeKegiatan === undefined ? p.kegiatan : isi.kodeKegiatan,
		kodeRekening: isi.kodeRekening,
		uraian: isi.uraian?.trim() || p.uraian,
		satuan: p.satuan,
		hargaSatuan: Math.max(0, Math.round(isi.harga)),
		volumeBulan,
		sumberIdRapbs: null,
		rumusVolume: null
	};
};

// ---- Langkah tempat item berada ----

export const POLA_LOMBA = /lomba|o2sn|flssn|fls2n|osn\b|pmbk|mtq|ftbi|oltrad/i;

export const langkahItem = (it: Pick<DraftItem, "kodeKegiatan" | "kodeRekening" | "uraian">): LangkahSusun => {
	if (it.kodeRekening?.startsWith("5.2.")) return "modal";
	if (it.kodeKegiatan === KODE_LOMBA || POLA_LOMBA.test(it.uraian)) return "lomba";
	if (polaItem(it) || it.kodeKegiatan?.startsWith("06.07.") || it.kodeKegiatan?.startsWith("07.12.")) return "bulanan";
	return "lainnya";
};

// ---- Lomba PMBK ----

export interface KelompokLomba {
	kelompok: string
	cabang: LombaRef[]
}

/** Cabang dikelompokkan sesuai urutan daftar; cabang dengan nama sama dari paket lain tidak diulang. */
export const kelompokkanLomba = (daftar: LombaRef[]): KelompokLomba[] => {
	const hasil: KelompokLomba[] = [];
	const ada = new Set<string>();
	for (const l of daftar) {
		const kunci = `${l.kelompok.toLowerCase()}|${l.nama.toLowerCase()}`;
		if (ada.has(kunci)) continue;
		ada.add(kunci);
		let k = hasil.find((x) => x.kelompok === l.kelompok);
		if (!k) {
			k = { kelompok: l.kelompok, cabang: [] };
			hasil.push(k);
		}
		k.cabang.push(l);
	}
	return hasil;
};

export interface IsianLomba {
	kelompok: string
	/** Cabang yang diikuti beserta jumlah pesertanya. */
	cabang: { nama: string, peserta: number, tarif: number }[]
	pendamping: number
}

export interface OpsiLomba {
	/** Bulan pelaksanaan (0..11). */
	bulan: number
	transport: number
	kodeKegiatan: string | null
	kodeRekening: string | null
}

/**
 * Item satu kelompok lomba seperti di kertas kerja kecamatan: biaya kegiatan (1 paket = jumlah
 * biaya cabang yang diikuti), transport peserta, dan transport pendamping.
 */
export const itemLomba = (l: IsianLomba, o: OpsiLomba): ItemBaru[] => {
	const satu = (uraian: string, satuan: string, harga: number, volume: number): ItemBaru => {
		const volumeBulan = kosong12();
		volumeBulan[o.bulan] = volume;
		return { kodeKegiatan: o.kodeKegiatan, kodeRekening: o.kodeRekening, uraian, satuan, hargaSatuan: Math.round(harga), volumeBulan, sumberIdRapbs: null, rumusVolume: null };
	};
	const biaya = l.cabang.reduce((s, c) => s + c.tarif, 0);
	const peserta = l.cabang.reduce((s, c) => s + c.peserta, 0);
	const hasil: ItemBaru[] = [];
	if (biaya > 0) hasil.push(satu(`Biaya kegiatan lomba ${l.kelompok}`, "Paket", biaya, 1));
	if (peserta > 0 && o.transport > 0) hasil.push(satu(`Membayar biaya akomodasi dan transportasi peserta lomba ${l.kelompok}`, "OK", o.transport, peserta));
	if (l.pendamping > 0 && o.transport > 0) hasil.push(satu(`Membayar biaya akomodasi dan transportasi pendamping lomba ${l.kelompok}`, "OK", o.transport, l.pendamping));
	return hasil;
};

export const totalLomba = (daftar: IsianLomba[], transport: number) =>
	daftar.reduce((s, l) => s + l.cabang.reduce((a, c) => a + c.tarif + c.peserta * transport, 0) + l.pendamping * transport, 0);

// ---- Menyeimbangkan tahap ----

/** Barang habis pakai yang wajar ditambah/dikurangi volumenya untuk menutup selisih. */
export const POLA_FLEKSIBEL = /kertas|hvs|atk|alat tulis|fotoc?opy|fotokopi|penggandaan|cetak|tinta|toner|spidol|map\b|amplop|pulpen|pensil|lakban|kebersihan|pembersih|sabun|sapu|tisu|tissue|bahan|plastik|isolasi|stapler|staples/i;

export interface UsulanVolume {
	item: DraftItem
	/** Bulan (0..11) yang volumenya diubah. */
	bulan: number
	/** Positif = tambah, negatif = kurangi. */
	ubah: number
	fleksibel: boolean
}

/**
 * Item yang harganya pas berkali-kali dengan selisih tahap (kelipatan): sisa Rp100.000 dan harga
 * Rp10.000 → tambah 10. Bila belanja tahap melebihi pagu, volumenya dikurangi. Item berumus siswa,
 * belanja rutin bulanan, dan lomba tidak diusulkan karena volumenya tetap.
 */
export const usulanVolume = (items: DraftItem[], t: HitungTahap, batas = 12): UsulanVolume[] => {
	const selisih = t.sisa;
	if (!selisih) return [];
	const hasil: UsulanVolume[] = [];
	for (const it of items) {
		const harga = it.hargaSatuan;
		if (!(harga > 0) || !Number.isInteger(harga) || it.rumusVolume) continue;
		if (Math.abs(selisih) % harga !== 0) continue;
		const langkah = langkahItem(it);
		if (langkah === "bulanan" || langkah === "lomba") continue;
		const n = Math.abs(selisih) / harga;
		// Bulan terakhir di tahap ini yang sudah dipakai item; untuk menambah boleh bulan terakhir tahap.
		let bulan = -1;
		for (let b = t.sampai; b >= t.dari; b--) {
			const v = it.volumeBulan[b] || 0;
			if (selisih > 0 ? v > 0 : v >= n) {
				bulan = b;
				break;
			}
		}
		if (bulan < 0) continue;
		hasil.push({ item: it, bulan, ubah: selisih > 0 ? n : -n, fleksibel: POLA_FLEKSIBEL.test(it.uraian) });
	}
	// Barang habis pakai dulu, lalu perubahan volume yang paling kecil.
	return hasil.sort((a, b) => Number(b.fleksibel) - Number(a.fleksibel) || Math.abs(a.ubah) - Math.abs(b.ubah)).slice(0, batas);
};

export const terapkanUsulan = (u: UsulanVolume): DraftItem => {
	const volumeBulan = [...u.item.volumeBulan];
	volumeBulan[u.bulan] = Math.max(0, (volumeBulan[u.bulan] || 0) + u.ubah);
	return { ...u.item, volumeBulan };
};

/** Harga per lembar fotokopi (kelipatan Rp25 dalam rentang) yang membagi habis sisa. */
export const hargaLembarPas = (sisa: number, dari = 150, sampai = 500, langkah = 25): number[] => {
	const hasil: number[] = [];
	if (sisa <= 0) return hasil;
	for (let h = dari; h <= sampai; h += langkah) {
		if (sisa % h === 0) hasil.push(h);
	}
	return hasil;
};

/** Volume dan sisa bila seluruh sisa tahap dipakai untuk satu barang seharga `harga`. */
export const bagiSisa = (sisa: number, harga: number) => {
	if (!(sisa > 0) || !(harga > 0)) return { volume: 0, lebih: Math.max(0, sisa) };
	const volume = Math.floor(sisa / harga);
	return { volume, lebih: sisa - volume * harga };
};

/** Item baru di satu bulan untuk penyeimbang (fotokopi, produk SIPLah, dsb.). */
export const itemSatuBulan = (isi: { uraian: string, satuan: string, harga: number, volume: number, bulan: number, kodeKegiatan: string | null, kodeRekening: string | null }): ItemBaru => {
	const volumeBulan = kosong12();
	volumeBulan[isi.bulan] = isi.volume;
	return { kodeKegiatan: isi.kodeKegiatan, kodeRekening: isi.kodeRekening, uraian: isi.uraian, satuan: isi.satuan, hargaSatuan: Math.round(isi.harga), volumeBulan, sumberIdRapbs: null, rumusVolume: null };
};

/**
 * Kode kegiatan/rekening bawaan untuk item penyeimbang baru: pasangan kode dari barang habis pakai
 * yang belanjanya paling besar di draft (biasanya ATK atau penggandaan).
 */
export const kodePenyeimbang = (items: ItemHitung[], pola: RegExp = POLA_FLEKSIBEL): { kodeKegiatan: string | null, kodeRekening: string | null } => {
	const skor = new Map<string, number>();
	for (const it of items) {
		if (!it.kodeKegiatan || !it.kodeRekening || !pola.test(it.uraian)) continue;
		const k = `${it.kodeKegiatan}|${it.kodeRekening}`;
		skor.set(k, (skor.get(k) ?? 0) + jumlahItem(it));
	}
	const terbaik = [...skor.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
	if (!terbaik) return { kodeKegiatan: null, kodeRekening: null };
	const [kodeKegiatan, kodeRekening] = terbaik.split("|");
	return { kodeKegiatan: kodeKegiatan ?? null, kodeRekening: kodeRekening ?? null };
};
