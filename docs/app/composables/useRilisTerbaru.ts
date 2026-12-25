const REPO = "narr07/silajur";
export const HALAMAN_RILIS = `https://github.com/${REPO}/releases/latest`;
const AWALAN_V = /^v/;

interface Rilis {
	versi: string
	/** Tautan langsung installer .exe; kosong bila tidak ditemukan. */
	url: string
	ukuran: number
	/** Catatan rilis (Markdown). */
	isi: string
}

/** Rilis terbaru Lajur dari GitHub Releases (dibaca di browser, sekali per kunjungan). */
export const useRilisTerbaru = () => {
	const rilis = useState<Rilis | null>("sibos-rilis", () => null);

	onMounted(async () => {
		if (rilis.value) return;
		try {
			const data = await $fetch<{ tag_name: string, body: string | null, assets: { name: string, browser_download_url: string, size: number }[] }>(
				`https://api.github.com/repos/${REPO}/releases/latest`
			);
			const exe = data.assets.find((a) => a.name.endsWith("-setup.exe"));
			rilis.value = { versi: data.tag_name.replace(AWALAN_V, ""), url: exe?.browser_download_url ?? "", ukuran: exe?.size ?? 0, isi: data.body ?? "" };
		} catch {
			// Tanpa koneksi ke API GitHub: tombol tetap mengarah ke halaman rilis.
		}
	});

	return { rilis };
};
