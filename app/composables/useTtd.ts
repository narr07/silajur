/** Penanda tangan yang sering dipakai dokumen: kepala sekolah, bendahara, dan baris "Kota, tanggal". */
export const useTtd = () => {
	const { pengaturan, sekolah } = useDocContext();
	const pejabat = computed(() => pengaturan.value?.pejabat);
	const tempatTanggal = (iso: string) => [pengaturan.value?.cetak.kota, tanggalPanjang(iso)].filter(Boolean).join(", ");
	const kepala = (atas?: string): Penandatangan => ({
		atas,
		jabatan: jabatanKepala(sekolah.value?.nama),
		nama: pejabat.value?.kepalaSekolah,
		nip: pejabat.value?.nipKepalaSekolah
	});
	const bendahara = (atas?: string): Penandatangan => ({ atas, jabatan: "Bendahara", nama: pejabat.value?.bendahara, nip: pejabat.value?.nipBendahara });
	return { pengaturan, sekolah, pejabat, tempatTanggal, kepala, bendahara };
};
