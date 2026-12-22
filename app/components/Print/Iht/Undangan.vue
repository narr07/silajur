<template>
	<PrintSheet>
		<div class="doc iht">
			<PrintKopSurat ringkas />
			<PrintFields
				label-width="5.5rem"
				:rows="[
					['Nomor', d.nomorUndangan || '....................................'],
					['Lampiran', d.jadwal.length ? '1 lembar' : '-'],
					['Perihal', `Undangan ${d.namaKegiatan}`]
				]"
			>
				<template #value-2="{ value }">
					<b>{{ value }}</b>
				</template>
			</PrintFields>

			<div class="mt-5">
				<p>Kepada Yth.</p>
				<p>{{ d.kepada }}</p>
				<p>di</p>
				<p class="pl-8">
					Tempat
				</p>
			</div>

			<p class="mt-5">
				Dengan hormat,
			</p>
			<p class="mt-2 text-justify indent-8">
				Dalam rangka meningkatkan kompetensi guru melalui program Bantuan Operasional Satuan Pendidikan (BOSP) Tahun Anggaran
				{{ d.tanggal.slice(0, 4) }}, kami mengundang Bapak/Ibu untuk mengikuti {{ d.namaKegiatan }} dengan tema "{{ d.tema }}"
				yang akan dilaksanakan pada:
			</p>
			<PrintFields
				class="my-3 ml-8"
				label-width="8rem"
				:rows="[
					['Hari / Tanggal', `${hariDari(d.tanggal)}, ${tanggalPanjang(d.tanggal)}`],
					['Waktu', `${jam(d.waktuMulai)} s.d. ${jam(d.waktuSelesai)} ${d.zona}`],
					['Tempat', d.tempat],
					['Narasumber', namaNarsum || '-']
				]"
			/>
			<p class="text-justify indent-8">
				Mengingat pentingnya kegiatan tersebut, kami mohon Bapak/Ibu hadir tepat waktu dan membawa laptop atau perangkat yang
				diperlukan.
			</p>
			<p class="mt-2 text-justify indent-8">
				Demikian undangan ini kami sampaikan. Atas perhatian dan kerja sama yang baik, kami ucapkan terima kasih.
			</p>

			<PrintTandaTangan :signers="signers" />
		</div>
	</PrintSheet>
</template>

<script lang="ts" setup>
	const props = defineProps<{ d: IhtData }>();
	const { pengaturan, sekolah } = useDocContext();

	const namaNarsum = computed(() => props.d.narasumber.map((n) => n.nama.trim()).filter(Boolean).join(", "));

	const signers = computed<Penandatangan[]>(() => {
		const p = pengaturan.value?.pejabat;
		return [{
			atas: [pengaturan.value?.cetak.kota, tanggalPanjang(props.d.tanggalSurat)].filter(Boolean).join(", "),
			jabatan: jabatanKepala(sekolah.value?.nama),
			nama: p?.kepalaSekolah,
			nip: p?.nipKepalaSekolah
		}];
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
