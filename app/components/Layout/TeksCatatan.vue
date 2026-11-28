<!-- eslint-disable vue/singleline-html-element-content-newline -- isi multi-baris menambah spasi sebelum tanda baca -->
<template>
	<template v-for="(s, i) in segmen" :key="i">
		<ProseStrong v-if="s.tebal" class="font-semibold text-highlighted">{{ s.teks }}</ProseStrong>
		<ProseCode v-else-if="s.kode" class="text-xs">{{ s.teks }}</ProseCode>
		<span v-else>{{ s.teks }}</span>
	</template>
</template>

<script lang="ts" setup>
	// Satu baris catatan rilis: teks biasa, **tebal**, dan `kode` (lihat utils/catatanRilis.ts).
	import type { SegmenTeks } from "~/utils/catatanRilis";

	defineProps<{ segmen: SegmenTeks[] }>();
</script>
