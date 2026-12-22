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
					<UTooltip :text="arsip.siap.value ? `Simpan PDF ke ${tujuanTeks}` : 'Atur folder arsip di Pengaturan > Lainnya'">
						<UButton color="neutral" variant="outline" icon="i-lucide-archive" :loading="mengarsip" @click="simpanArsip">
							Simpan ke Arsip
						</UButton>
					</UTooltip>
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
	const arsip = useArsip();
	const route = useRoute();
	const toast = useToast();
	const mengarsip = ref(false);

	/** Folder tujuan arsip untuk dokumen ini, mis. "SiLajur/2027/SPJ/01 Januari". */
	const tujuanTeks = computed(() => (job.value ? ["SiLajur", ...arsip.tujuan(job.value.title, route.path, job.value.arsip).segmen].join("/") : ""));

	const bukaPengaturan = () => {
		close();
		navigateTo("/lainnya/pengaturan");
	};

	const simpanArsip = async () => {
		const j = job.value;
		if (!j || mengarsip.value) return;
		if (!arsip.termuat.value) await arsip.muat();
		if (!arsip.siap.value) {
			toast.add({
				title: "Folder arsip belum diatur",
				description: "Pilih folder arsip di laptop atau hubungkan Google Drive di Pengaturan > Lainnya.",
				color: "warning",
				actions: [{ label: "Buka Pengaturan", onClick: bukaPengaturan }]
			});
			return;
		}
		mengarsip.value = true;
		try {
			const h = await arsip.simpan(j.title, route.path, j.arsip);
			const tempat = [h.lokal && "laptop", h.drive && "Google Drive"].filter(Boolean).join(" dan ");
			const root = arsip.arsip.value.folderLokal;
			toast.add({
				title: `Tersimpan di arsip (${tempat})`,
				description: tujuanTeks.value,
				color: "success",
				icon: "i-lucide-archive",
				actions: root
					? [{ label: "Buka folder", onClick: () => {
						api.arsipBukaLokal(root, h.segmen).catch(() => {});
					} }]
					: undefined
			});
			if (h.galatDrive) toast.add({ title: "Gagal mengunggah ke Google Drive", description: h.galatDrive, color: "warning" });
		} catch (err) {
			toast.add({ title: "Gagal menyimpan ke arsip", description: errorMessage(err), color: "error" });
		} finally {
			mengarsip.value = false;
		}
	};

	// Muat ulang kop, pejabat, dan data sekolah setiap kali pratinjau dibuka.
	watch(job, (j) => {
		if (j) load().catch(() => {});
		if (j && !arsip.termuat.value) arsip.muat().catch(() => {});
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
