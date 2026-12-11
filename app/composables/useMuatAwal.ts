// Layar pembuka saat aplikasi dibuka: menghubungkan ARKAS, memuat data dasar, lalu menyiapkan
// katalog standar harga di memori, supaya setelah 100% semua halaman langsung cepat.

export interface LangkahMuat {
	id: "arkas" | "katalog"
	label: string
	/** Persen saat langkah ini selesai. */
	sampai: number
	status: "menunggu" | "berjalan" | "selesai" | "dilewati"
}

const LANGKAH: LangkahMuat[] = [
	{ id: "arkas", label: "Menghubungkan ARKAS dan memuat data sekolah", sampai: 60, status: "menunggu" },
	{ id: "katalog", label: "Menyiapkan katalog standar harga", sampai: 100, status: "menunggu" }
];

export const useMuatAwal = () => {
	/** Layar pembuka masih tampil. */
	const aktif = useState("muat-aktif", () => inTauri());
	/** Halaman boleh dirender (koneksi ARKAS sudah dicoba). */
	const halamanSiap = useState("muat-halaman", () => !inTauri());
	const persen = useState("muat-persen", () => 0);
	const langkah = useState<LangkahMuat[]>("muat-langkah", () => structuredClone(LANGKAH));
	const keterangan = useState("muat-keterangan", () => "");

	let timer: ReturnType<typeof setInterval> | undefined;
	/** Persen bergerak pelan mendekati target langkah yang sedang berjalan. */
	const jalan = (id: LangkahMuat["id"]) => {
		const l = langkah.value.find((x) => x.id === id);
		if (!l) return;
		l.status = "berjalan";
		clearInterval(timer);
		timer = setInterval(() => {
			persen.value = Math.min(l.sampai - 1, persen.value + Math.max(0.5, (l.sampai - persen.value) * 0.08));
		}, 100);
	};
	const akhiri = (id: LangkahMuat["id"], status: "selesai" | "dilewati" = "selesai") => {
		clearInterval(timer);
		const l = langkah.value.find((x) => x.id === id);
		if (!l) return;
		l.status = status;
		persen.value = Math.max(persen.value, l.sampai);
	};
	const tutup = () => {
		clearInterval(timer);
		persen.value = 100;
		halamanSiap.value = true;
		// Jeda singkat supaya 100% sempat terlihat.
		setTimeout(() => (aktif.value = false), 250);
	};

	return { aktif, halamanSiap, persen, langkah, keterangan, jalan, akhiri, tutup };
};
