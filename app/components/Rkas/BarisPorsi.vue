<template>
	<div class="space-y-1">
		<div class="flex flex-wrap items-baseline gap-x-3 text-sm tabular">
			<span :class="kecil ? '' : 'text-lg font-semibold'">{{ persenTeks(h.persenAktual) }}</span>
			<span class="text-muted">{{ rupiah(h.nilai) }}</span>
			<span class="text-muted text-xs ml-auto">batas {{ rupiah(h.batas) }}</span>
		</div>
		<UProgress
			:model-value="Math.min(h.persenAktual, skala)"
			:max="skala"
			:size="kecil ? 'xs' : 'sm'"
			:color="h.status === 'aman' ? 'success' : 'warning'"
		/>
	</div>
</template>

<script lang="ts" setup>
	const props = defineProps<{ h: HasilPorsi, kecil?: boolean }>();
	// Skala bar dibuat dua kali batas, sehingga garis batas selalu di tengah bar.
	const skala = computed(() => Math.max(props.h.persen * 2, props.h.persenAktual, 1));
</script>
