<template>
	<Transition leave-active-class="transition-opacity duration-300" leave-to-class="opacity-0">
		<div v-if="aktif" class="fixed inset-0 z-[100] flex items-center justify-center bg-default" role="status" aria-live="polite">
			<div class="w-full max-w-sm space-y-6 px-6 text-center">
				<LayoutAppLogo class="mx-auto h-20 w-20" />
				<div>
					<p class="text-xl font-semibold text-highlighted">
						SiLajur
					</p>
					<p class="text-sm text-muted">
						Menyiapkan aplikasi...
					</p>
				</div>
				<div class="space-y-2">
					<UProgress :model-value="Math.round(persen)" :max="100" size="sm" />
					<p class="text-sm tabular text-muted">
						{{ Math.round(persen) }}%
					</p>
				</div>
				<ul class="space-y-1.5 text-left text-sm">
					<li v-for="l in langkah" :key="l.id" class="flex items-center gap-2" :class="l.status === 'menunggu' ? 'text-dimmed' : 'text-default'">
						<UIcon :name="ikon[l.status]" class="size-4 shrink-0" :class="[l.status === 'berjalan' ? 'animate-spin text-primary' : '', l.status === 'selesai' ? 'text-success' : '']" />
						<span>{{ l.label }}</span>
					</li>
				</ul>
				<p v-if="keterangan" class="text-xs text-muted">
					{{ keterangan }}
				</p>
			</div>
		</div>
	</Transition>
</template>

<script lang="ts" setup>
	const { aktif, persen, langkah, keterangan } = useMuatAwal();
	const ikon: Record<LangkahMuat["status"], string> = {
		menunggu: "i-lucide-circle",
		berjalan: "i-lucide-loader-circle",
		selesai: "i-lucide-circle-check",
		dilewati: "i-lucide-circle-minus"
	};
</script>
