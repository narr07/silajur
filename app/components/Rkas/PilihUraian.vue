<template>
	<UFormField label="Uraian">
		<UInputMenu
			v-model="uraian"
			mode="autocomplete"
			:items="pilihan"
			value-key="label"
			ignore-filter
			open-on-click
			:loading="memuat"
			:content="{ hideWhenEmpty: true }"
			:placeholder="barang.length ? 'Cari di daftar uraian ARKAS' : 'Nama barang atau jasa'"
			class="w-full"
		/>
		<template v-if="peringatan || bantuan" #help>
			<span :class="peringatan ? 'text-warning' : undefined">{{ peringatan ?? bantuan }}</span>
		</template>
	</UFormField>
</template>

<script lang="ts" setup>
	const props = defineProps<{ tahun: number, rekening: string | null, satuan: string | null, harga: number }>();
	const emit = defineEmits<{ pilih: [barang: StandarHarga] }>();
	const uraian = defineModel<string>({ required: true });

	const { connected } = useArkas();
	const barang = ref<StandarHarga[]>([]);
	const tahunDaftar = ref<number | null>(null);
	const memuat = ref(false);

	watch(() => [props.tahun, props.rekening, connected.value] as const, async ([tahun, rekening, terhubung], _lama, onCleanup) => {
		let batal = false;
		onCleanup(() => (batal = true));
		barang.value = [];
		tahunDaftar.value = null;
		if (!rekening || !terhubung) return;
		memuat.value = true;
		const hasil = await api.uraianArkas(tahun, rekening).catch(() => null);
		if (batal) return;
		memuat.value = false;
		barang.value = hasil?.barang ?? [];
		tahunDaftar.value = hasil?.tahun ?? null;
	}, { immediate: true });

	const cocok = computed(() => uraianPersis(barang.value, uraian.value, props.satuan));
	const pilihan = computed(() => saringUraian(barang.value, cocok.value ? "" : uraian.value).map((b) => ({
		label: b.namaBarang,
		description: [b.satuan, b.batasAtas ? `acuan ${rupiah(b.batasAtas)}` : "tanpa acuan harga"].filter(Boolean).join(" · "),
		onSelect: () => emit("pilih", b)
	})));

	const bantuan = computed(() => {
		if (!props.rekening) return "Pilih kode rekening dulu untuk melihat daftar uraian ARKAS.";
		if (memuat.value || !connected.value) return undefined;
		if (!barang.value.length) return "Rekening ini tidak punya daftar di ARKAS, uraian diketik sendiri.";
		const tahun = tahunDaftar.value === props.tahun ? "" : ` Daftar ${props.tahun} belum ada di ARKAS komputer ini, jadi dipakai daftar ${tahunDaftar.value}.`;
		return `${barang.value.length} pilihan dari ARKAS.${tahun}`;
	});
	const peringatan = computed(() => {
		if (!barang.value.length || !uraian.value.trim()) return undefined;
		if (!cocok.value) return "Nama ini tidak ada di daftar ARKAS untuk rekening ini. Pilih dari daftar, atau ganti rekeningnya.";
		const { batasAtas, satuan } = cocok.value;
		const sesatuan = satuan?.trim().toLowerCase() === props.satuan?.trim().toLowerCase();
		return batasAtas && sesatuan && props.harga > batasAtas ? `Harga di atas acuan ARKAS ${rupiah(batasAtas)} per ${satuan}.` : undefined;
	});
</script>
