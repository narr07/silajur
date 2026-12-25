import pkg from "../../../package.json";

// Versi dan butir utama rilis terbaru untuk beranda. Dasarnya catatan rilis saat situs dibangun;
// kalau GitHub sudah punya versi yang lebih baru, butir rilis itu ditaruh paling atas.
export async function useRilisKini() {
	const { rilis } = useRilisTerbaru();
	const versi = computed(() => rilis.value?.versi || pkg.version);
	const isi = computed(() => rilis.value?.isi ?? "");
	const { data } = await useAsyncData("sorotan-rilis", async () =>
		uraiSorotan((await import("../../../CATATAN_RILIS.md?raw")).default));
	const sorotan = computed(() => {
		const dasar = data.value ?? [];
		const baru = isi.value && dasar[0]?.versi !== versi.value ? uraiSorotan(isi.value, versi.value) : [];
		return [...baru, ...dasar].slice(0, 3);
	});
	return { versi, sorotan };
}
