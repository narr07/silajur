<template>
	<template v-for="j in jenis" :key="j">
		<PrintEkskulHadirPembina v-if="j === 'hadir-pembina'" :d="d" />
		<PrintEkskulHadirMurid v-else-if="j === 'hadir-murid'" :d="d" />
		<PrintEkskulJurnal v-else-if="j === 'jurnal'" :d="d" />
		<PrintEkskulLaporan v-else-if="j === 'laporan'" :d="d" />
	</template>
</template>

<script lang="ts" setup>
	defineProps<{ d: EkskulData, jenis: JenisDokumenEkskul[] }>();
</script>
