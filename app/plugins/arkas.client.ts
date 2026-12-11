/**
 * Saat aplikasi dibuka: hubungkan ARKAS dengan path dan kunci tersimpan, lalu siapkan katalog
 * standar harga di memori. Selama itu layar pembuka (LayoutMuatAwal) menampilkan progresnya.
 */
export default defineNuxtPlugin(() => {
	if (!inTauri()) return;
	const { connect } = useArkas();
	const muat = useMuatAwal();

	const mulai = async () => {
		muat.jalan("arkas");
		let tersambung = false;
		try {
			tersambung = (await connect()).state === "connected";
		} catch {
			tersambung = false;
		}
		muat.akhiri("arkas", tersambung ? "selesai" : "dilewati");
		if (!tersambung) {
			// Pindah ke halaman Setup dulu supaya Dashboard tidak sempat dirender.
			await navigateTo("/setup");
			muat.akhiri("katalog", "dilewati");
			muat.tutup();
			return;
		}
		// Halaman di bawah layar pembuka mulai memuat datanya sambil katalog disiapkan.
		muat.halamanSiap.value = true;
		muat.jalan("katalog");
		try {
			const n = await api.standarHargaSiapkan();
			muat.keterangan.value = `${n.toLocaleString("id-ID")} barang standar harga siap dicari`;
			muat.akhiri("katalog");
		} catch {
			// Katalog gagal dimuat tidak menghalangi aplikasi; Cari Barang akan mencoba lagi.
			muat.akhiri("katalog", "dilewati");
		}
		muat.tutup();
	};
	mulai();
});
