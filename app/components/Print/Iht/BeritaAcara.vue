<template>
	<PrintSheet>
		<div class="doc iht">
			<PrintIhtKepala :d="d" judul="Berita Acara Pelaksanaan Kegiatan">
				<p class="normal-case font-normal">
					Nomor: {{ d.nomorBa || "...................................." }}
				</p>
			</PrintIhtKepala>

			<p class="text-justify">
				Pada hari ini, <i>{{ tgl?.hari }}</i> tanggal <i>{{ tgl?.tanggal }}</i> bulan <i>{{ tgl?.bulan }}</i>
				tahun <i>{{ tgl?.tahun }}</i> ({{ tanggalId(d.tanggal) }}), bertempat di {{ d.tempat }} {{ namaSekolahRapi(sekolah?.nama) }},
				telah dilaksanakan {{ d.namaKegiatan }} dengan tema:
			</p>
			<p class="my-3 text-center font-bold">
				"{{ d.tema }}"
			</p>

			<PrintFields
				label-width="11rem"
				:rows="[
					['Waktu', `${jam(d.waktuMulai)} s.d. ${jam(d.waktuSelesai)} ${d.zona}`],
					['Narasumber', narsum || '-'],
					['Jumlah peserta', `${jumlahPeserta} orang (daftar hadir terlampir)`],
					['Ketua pelaksana', d.ketua],
					['Sumber dana', `BOSP Tahun Anggaran ${d.tanggal.slice(0, 4)}`]
				]"
			/>

			<p class="mt-3 text-justify">
				Kegiatan berjalan dengan tertib dan lancar sesuai jadwal. Peserta mengikuti seluruh rangkaian kegiatan, yaitu
				penyampaian materi oleh narasumber, diskusi dan tanya jawab, praktik, serta penyusunan rencana tindak lanjut.
			</p>
			<p class="mt-2 text-justify">
				Demikian Berita Acara ini dibuat dengan sebenarnya untuk dipergunakan sebagaimana mestinya sebagai bukti
				pertanggungjawaban kegiatan BOSP.
			</p>

			<PrintTandaTangan :signers="signers" />
		</div>
	</PrintSheet>
</template>

<script lang="ts" setup>
	const props = defineProps<{ d: IhtData, jumlahPeserta: number }>();
	const { pengaturan, sekolah } = useDocContext();

	const tgl = computed(() => tanggalTerbilang(props.d.tanggal));
	const narsum = computed(() => props.d.narasumber.map((n) => n.nama.trim()).filter(Boolean).join(", "));

	const signers = computed<Penandatangan[]>(() => {
		const p = pengaturan.value?.pejabat;
		return [
			{ atas: "Mengetahui,", jabatan: jabatanKepala(sekolah.value?.nama), nama: p?.kepalaSekolah, nip: p?.nipKepalaSekolah },
			{ jabatan: "Ketua Pelaksana,", nama: props.d.ketua, nip: props.d.nipKetua }
		];
	});
</script>

<style scoped>
	.iht {
		font-size: 12pt;
	}
	.iht :deep(.ttd) {
		font-size: 12pt;
	}
</style>
