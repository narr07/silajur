<template>
	<Teleport to="body">
		<div v-if="job" id="print-root" class="fixed inset-0 z-[100] flex flex-col bg-elevated">
			<div class="print-toolbar flex items-center gap-2 border-b border-default bg-default px-4 py-2">
				<UIcon name="i-lucide-printer" class="size-5 text-primary" />
				<p class="font-medium">
					{{ job.title }}
				</p>
				<UFieldGroup size="sm" class="ml-2">
					<UButton
						v-for="k in KERTAS"
						:key="k"
						:color="kertas === k ? 'primary' : 'neutral'"
						:variant="kertas === k ? 'solid' : 'outline'"
						@click="kertas = k"
					>
						{{ k === "F4" ? "F4 / Folio" : k }}
					</UButton>
				</UFieldGroup>
				<span class="text-xs text-muted">{{ kertas === "F4" ? "210 × 330 mm" : "210 × 297 mm" }}</span>
				<p class="text-xs text-muted ml-2 hidden lg:block">
					Untuk PDF, pilih printer "Microsoft Print to PDF".
				</p>
				<div class="ml-auto flex gap-2">
					<UButton icon="i-lucide-printer" @click="doPrint">
						Cetak / PDF
					</UButton>
					<UButton color="neutral" variant="outline" icon="i-lucide-x" @click="close">
						Tutup
					</UButton>
				</div>
			</div>
			<div class="print-scroll flex-1 overflow-auto py-6">
				<div class="print-area mx-auto flex flex-col items-center gap-6">
					<component :is="job.component" v-bind="job.props" />
				</div>
			</div>
		</div>
	</Teleport>
</template>

<script lang="ts" setup>
	const { job, kertas, close } = usePrint();
	const KERTAS = ["A4", "F4"] as const;
	const { pengaturan, load } = useDocContext();

	// Muat ulang kop, pejabat, dan data sekolah setiap kali pratinjau dibuka.
	watch(job, (j) => {
		if (j) load().catch(() => {});
	});

	/** Kertas aktif: pilihan di toolbar, atau bawaan dari Pengaturan. */
	const kertasAktif = computed(() => kertas.value ?? (pengaturan.value?.cetak.kertas === "F4" ? "F4" : "A4"));

	// Ukuran halaman default; tiap lembar memakai @page bernama sendiri (ukuran + margin, lihat Sheet.vue).
	const pageStyle = computed(() => {
		const [w, h] = kertasAktif.value === "F4" ? ["210mm", "330mm"] : ["210mm", "297mm"];
		const size = job.value?.landscape ? `${h} ${w}` : `${w} ${h}`;
		// Kotak margin kosong: tanpa judul & nomor halaman, dan menahan header/footer bawaan browser.
		return `@page { size: ${size}; margin: 10mm; ${MARGIN_KOSONG} }`;
	});

	useHead(() => ({ style: job.value ? [{ key: "print-page", innerHTML: pageStyle.value }] : [] }));

	const doPrint = async () => {
		const current = job.value;
		window.print();
		await current?.onPrinted?.();
	};

	onKeyStroke("Escape", () => {
		if (job.value) close();
	});
</script>
