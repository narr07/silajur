<template>
	<div class="mb-4 text-center font-bold uppercase leading-snug">
		<p class="text-[12pt]">
			{{ judul }}
		</p>
		<p v-for="(b, i) in baris" :key="i" :class="{ 'normal-case': b.startsWith('\u201C') || b.startsWith('\u0022') }">
			{{ b }}
		</p>
		<slot />
	</div>
</template>

<script lang="ts" setup>
	/** Judul dokumen kegiatan: nama dokumen lalu baris keterangan (kegiatan, sekolah, tahun). */
	defineProps<{ judul: string, baris?: string[] }>();
</script>
