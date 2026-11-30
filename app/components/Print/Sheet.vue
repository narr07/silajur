<template>
	<div class="print-page bg-white text-black shadow-md" :style="style">
		<slot />
	</div>
</template>

<script lang="ts" setup>
	const props = defineProps<{
		landscape?: boolean
		/** Ukuran kertas khusus dokumen ini; default mengikuti Pengaturan. */
		paper?: "A4" | "F4" | "A5"
		/** Margin dalam mm (minimal 10 mm saat dicetak). */
		margin?: number
		/** Margin atas khusus dalam mm (mis. ruang jilid). */
		marginTop?: number
		/** Tanpa margin minimum: posisi isi diukur dari tepi kertas (template kanvas). */
		exact?: boolean
	}>();
	const { pengaturan } = useDocContext();

	const SIZES = { A4: [210, 297], F4: [210, 330], A5: [148, 210] } as const;
	/**
	 * Kotak margin halaman sengaja dikosongkan: tanpa judul dokumen dan nomor halaman di kaki halaman.
	 * Kotak yang didefinisikan (meski isinya "") membuat header/footer bawaan browser (alamat, tanggal) tidak ikut dicetak.
	 */
	const { kertas } = usePrint();
	/** Margin cetak minimum (mm) agar isi tidak terpotong printer. */
	const MIN_MARGIN = 10;

	const layout = computed(() => {
		const bawaan = props.paper ?? (pengaturan.value?.cetak.kertas === "F4" ? "F4" : "A4");
		// Pilihan A4/F4 di pratinjau berlaku untuk semua lembar A4/F4 (A5 dan kanvas tetap ukuran aslinya).
		const paper = kertas.value && bawaan !== "A5" && !props.exact ? kertas.value : bawaan;
		const [w, h] = SIZES[paper];
		const [width, height] = props.landscape ? [h, w] : [w, h];
		const min = props.exact ? 0 : MIN_MARGIN;
		// Bawaan 1,97 cm di semua sisi (sama dengan dokumen Word sekolah).
		const side = Math.max(min, props.margin ?? 19.7);
		const top = Math.max(min, props.marginTop ?? side);
		const bottom = side;
		return { paper, width, height, side, top, bottom };
	});

	/**
	 * Halaman cetak bernama per ukuran kertas + margin. Margin dipasang di @page (bukan padding),
	 * sehingga lembar lanjutan juga bermargin dan lembar tegak/mendatar tidak saling mengecilkan.
	 */
	const pageName = computed(() => {
		const l = layout.value;
		const mm = (v: number) => Math.round(v * 10);
		return `${l.paper.toLowerCase()}-${props.landscape ? "l" : "p"}-${mm(l.top)}-${mm(l.side)}-${mm(l.bottom)}`;
	});

	useHead(() => {
		const l = layout.value;
		return {
			style: [{
				key: `page-${pageName.value}`,
				innerHTML: `@page ${pageName.value} { size: ${l.width}mm ${l.height}mm; margin: ${l.top}mm ${l.side}mm ${l.bottom}mm ${l.side}mm; ${MARGIN_KOSONG} }`
			}]
		};
	});

	const style = computed(() => {
		const l = layout.value;
		return {
			width: `${l.width}mm`,
			minHeight: `${l.height}mm`,
			padding: `${l.top}mm ${l.side}mm ${l.bottom}mm ${l.side}mm`,
			page: pageName.value,
			"--page-h": `${l.height}mm`
		};
	});
</script>
