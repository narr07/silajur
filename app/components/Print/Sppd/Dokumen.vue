<template>
	<PrintSppdSuratTugas v-if="jenis.includes('tugas')" :d="d" :pelaksana="pelaksana" />
	<template v-for="orang in pelaksana" :key="orang.id">
		<template v-for="j in jenis" :key="j">
			<PrintSppdSpd v-if="j === 'spd'" :d="d" :orang="orang" />
			<PrintSppdKuitansi v-else-if="j === 'kuitansi'" :d="d" :orang="orang" />
			<PrintSppdRincian v-else-if="j === 'rincian'" :d="d" :orang="orang" />
			<PrintSppdRiil v-else-if="j === 'riil'" :d="d" :orang="orang" />
			<PrintSppdLaporan v-else-if="j === 'laporan'" :d="d" :orang="orang" />
		</template>
	</template>
	<PrintSppdRekap v-if="jenis.includes('rekap') && pelaksana.length > 1" :d="d" :pelaksana="pelaksana" />
</template>

<script lang="ts" setup>
	/** Berkas SPPD: satu surat tugas untuk semua pelaksana, lalu dokumen per orang berurutan. */
	const props = defineProps<{
		d: SppdData
		/** Seluruh guru dari Pengaturan; pelaksana ditentukan `d.pelaksana` dan `d.pelaksanaLain`. */
		guru: Guru[]
		jenis: JenisDokumenSppd[]
	}>();

	const pelaksana = computed(() => pelaksanaSppd(props.d, props.guru));
</script>
