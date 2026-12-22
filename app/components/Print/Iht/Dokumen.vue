<template>
	<template v-for="j in jenis" :key="j">
		<template v-if="j === 'permohonan'">
			<PrintIhtPermohonan v-for="n in narasumber" :key="n.id" :d="d" :n="n" />
		</template>
		<PrintIhtUndangan v-else-if="j === 'undangan'" :d="d" />
		<PrintIhtJadwal v-else-if="j === 'jadwal'" :d="d" />
		<PrintIhtDaftarHadir v-else-if="j === 'hadir'" :d="d" judul="Daftar Hadir Peserta" :baris="peserta" />
		<PrintIhtDaftarHadir v-else-if="j === 'hadirNarsum'" :d="d" judul="Daftar Hadir Narasumber" :baris="barisNarsum" narasumber />
		<PrintIhtBeritaAcara v-else-if="j === 'ba'" :d="d" :jumlah-peserta="peserta.length" />
		<PrintIhtLaporan v-else-if="j === 'laporan'" :d="d" :jumlah-peserta="peserta.length" />
	</template>
</template>

<script lang="ts" setup>
	/** Satu berkas IHT/workshop: dokumen terpilih dicetak berurutan. */
	const props = defineProps<{ d: IhtData, guru: Guru[], jenis: JenisDokumenIht[] }>();
	const { pengaturan } = useDocContext();

	const narasumber = computed(() => props.d.narasumber.filter((n) => n.nama.trim()));
	const peserta = computed(() => props.guru.filter((g) => props.d.peserta.includes(g.id)).map((g) => ({
		nama: g.nama,
		nip: g.nip,
		keterangan: jabatanHadir(g, "", pengaturan.value?.pejabat.kepalaSekolah)
	})));
	const barisNarsum = computed(() => narasumber.value.map((n) => ({
		nama: n.nama,
		nip: n.nip,
		keterangan: [n.jabatan, n.instansi].filter(Boolean).join(", "),
		materi: n.materi || props.d.tema
	})));
</script>
