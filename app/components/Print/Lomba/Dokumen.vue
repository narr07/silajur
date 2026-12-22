<template>
	<template v-for="j in jenis" :key="j">
		<PrintLombaSuratTugas v-if="j === 'tugas'" :d="d" :pendamping="pendamping" />
		<PrintLombaPeserta v-else-if="j === 'peserta'" :d="d" />
		<PrintLombaLaporan v-else-if="j === 'laporan'" :d="d" :pendamping="pendamping" />
	</template>
</template>

<script lang="ts" setup>
	const props = defineProps<{ d: LombaData, guru: Guru[], jenis: JenisDokumenLomba[] }>();
	const pendamping = computed(() => props.guru.filter((g) => props.d.pendamping.includes(g.id)));
</script>
