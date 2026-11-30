<template>
	<div class="grid sm:grid-cols-3 gap-3">
		<UFormField label="Kode kegiatan / komponen" hint="atau" :ui="{ hint: 'text-xs' }">
			<USelectMenu
				v-model="model.kegiatan"
				:items="itemsKegiatan"
				value-key="value"
				multiple
				create-item
				placeholder="Pilih / ketik"
				class="w-full"
				@create="(v: string) => tambah('kegiatan', v)"
			/>
		</UFormField>
		<UFormField label="Awalan kode rekening" hint="atau" :ui="{ hint: 'text-xs' }">
			<USelectMenu
				v-model="model.rekening"
				:items="itemsRekening"
				value-key="value"
				multiple
				create-item
				placeholder="Pilih / ketik"
				class="w-full"
				@create="(v: string) => tambah('rekening', v)"
			/>
		</UFormField>
		<UFormField label="Kata di uraian">
			<UInputTags v-model="model.kata" placeholder="Ketik lalu Enter" add-on-blur class="w-full" />
		</UFormField>
	</div>
</template>

<script lang="ts" setup>
	const props = defineProps<{
		kodeNames: Record<string, string>
		rekeningNames: Record<string, string>
		items: DraftItem[]
	}>();
	const model = defineModel<KriteriaPorsi>({ required: true });

	interface Opsi { label: string, value: string, description?: string }

	/** Pastikan nilai buatan sendiri tetap tampil sebagai pilihan. */
	const denganNilai = (opsi: Opsi[], nilai: string[]) => {
		const ada = new Set(opsi.map((o) => o.value));
		return [...nilai.filter((v) => !ada.has(v)).map((v) => ({ label: v, value: v, description: "Isian sendiri" })), ...opsi];
	};

	const itemsKegiatan = computed(() => {
		const komponen = new Map<string, string>();
		for (const [kode, nama] of Object.entries(props.kodeNames)) {
			const s = kode.split(".").filter(Boolean);
			if (s.length === 2 && s[1] && !komponen.has(s[1])) komponen.set(s[1], nama);
		}
		const opsiKomponen: Opsi[] = [...komponen.entries()]
			.sort(([a], [b]) => a.localeCompare(b))
			.map(([seg, nama]) => ({ label: `*.${seg}.`, value: `*.${seg}.`, description: `Komponen: ${nama}` }));
		const dipakai = [...new Set(props.items.map((i) => i.kodeKegiatan).filter((k): k is string => !!k))].sort();
		const opsiKegiatan: Opsi[] = dipakai.map((k) => ({ label: k, value: k, description: props.kodeNames[k] }));
		return denganNilai([...opsiKomponen, ...opsiKegiatan], model.value.kegiatan);
	});

	const itemsRekening = computed(() => {
		const dipakai = [...new Set(props.items.map((i) => i.kodeRekening).filter((k): k is string => !!k))].sort();
		const opsi: Opsi[] = dipakai.map((k) => ({ label: k, value: k, description: props.rekeningNames[k] }));
		return denganNilai(opsi, model.value.rekening);
	});

	const tambah = (kunci: "kegiatan" | "rekening", v: string) => {
		const nilai = v.trim();
		if (nilai && !model.value[kunci].includes(nilai)) model.value[kunci] = [...model.value[kunci], nilai];
	};
</script>
