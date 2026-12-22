<template>
	<div class="text-center font-bold uppercase mb-4 leading-snug">
		<p class="text-[12pt]">
			{{ judul }}
		</p>
		<p>{{ d.namaKegiatan }}</p>
		<p v-if="d.tema" class="normal-case">
			"{{ d.tema }}"
		</p>
		<p>{{ sekolah?.nama }}</p>
		<p>Tahun Anggaran {{ d.tanggal.slice(0, 4) }}</p>
		<slot />
	</div>
</template>

<script lang="ts" setup>
	/** Judul dokumen IHT: nama dokumen, jenis kegiatan, tema, sekolah, tahun anggaran. */
	defineProps<{ d: IhtData, judul: string }>();
	const { sekolah } = useDocContext();
</script>
