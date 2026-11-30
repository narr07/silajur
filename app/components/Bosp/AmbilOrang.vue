<template>
	<div>
		<UButton size="xs" color="primary" variant="soft" icon="i-lucide-users" class="mt-1.5" @click="buka">
			Ambil dari Pengaturan
		</UButton>

		<UModal v-model:open="open" title="Ambil nama dari Pengaturan" description="Pejabat dan daftar guru dari menu Pengaturan. Nama mengisi baris titik-titik lebih dulu, sisanya ditambahkan sebagai baris baru.">
			<template #body>
				<UEmpty
					v-if="!orang.length"
					icon="i-lucide-users"
					title="Daftar guru dan pejabat masih kosong"
					description="Isi pejabat dan daftar guru (nama, NIP/NUPTK, tugas) di Pengaturan."
					:actions="[{ label: 'Buka Pengaturan', icon: 'i-lucide-settings', to: '/lainnya/pengaturan' }]"
				/>
				<div v-else class="space-y-3">
					<div class="flex items-center gap-2">
						<UInput v-model="cari" icon="i-lucide-search" size="sm" placeholder="Cari nama atau tugas..." class="flex-1" />
						<UButton size="sm" color="neutral" variant="ghost" @click="pilihSemuaGuru">
							{{ semuaGuruTerpilih ? "Kosongkan guru" : "Pilih semua guru" }}
						</UButton>
					</div>
					<div class="max-h-[50vh] overflow-y-auto space-y-1">
						<UCheckbox
							v-for="o in tersaring"
							:key="o.nama"
							:model-value="dipilih.has(o.nama)"
							:label="o.nama"
							:description="[o.jabatan, o.nip && `NIP/NUPTK ${o.nip}`, sudahAda.has(o.nama.toLowerCase()) && 'sudah ada di isian'].filter(Boolean).join(' · ')"
							:disabled="sudahAda.has(o.nama.toLowerCase())"
							class="py-1"
							@update:model-value="(v) => ubah(o.nama, !!v)"
						/>
					</div>
				</div>
			</template>
			<template #footer>
				<div class="flex w-full justify-end gap-2">
					<UButton color="neutral" variant="outline" @click="open = false">
						Batal
					</UButton>
					<UButton icon="i-lucide-check" :disabled="!dipilih.size" @click="simpan">
						Masukkan {{ dipilih.size || "" }} nama
					</UButton>
				</div>
			</template>
		</UModal>
	</div>
</template>

<script lang="ts" setup>
	import type { OrangSurat } from "~/utils/bosp/orang";

	const props = defineProps<{
		orang: OrangSurat[]
		/** Isi isian saat ini, untuk menandai nama yang sudah ada. */
		teks: string
	}>();
	const emit = defineEmits<{ pilih: [orang: OrangSurat[]] }>();

	const open = ref(false);
	const cari = ref("");
	const dipilih = ref(new Set<string>());

	const sudahAda = computed(() => new Set(props.teks.split("\n").map((b) => (b.split("|")[0] ?? "").trim().toLowerCase()).filter(Boolean)));
	const tersaring = computed(() => {
		const q = cari.value.trim().toLowerCase();
		return q ? props.orang.filter((o) => `${o.nama} ${o.jabatan}`.toLowerCase().includes(q)) : props.orang;
	});
	const guruBelumAda = computed(() => props.orang.filter((o) => o.sumber === "Guru" && !sudahAda.value.has(o.nama.toLowerCase())));
	const semuaGuruTerpilih = computed(() => guruBelumAda.value.length > 0 && guruBelumAda.value.every((o) => dipilih.value.has(o.nama)));

	const buka = () => {
		dipilih.value = new Set();
		cari.value = "";
		open.value = true;
	};
	const ubah = (nama: string, v: boolean) => {
		const s = new Set(dipilih.value);
		if (v) s.add(nama);
		else s.delete(nama);
		dipilih.value = s;
	};
	const pilihSemuaGuru = () => {
		const s = new Set(dipilih.value);
		const kosongkan = semuaGuruTerpilih.value;
		for (const o of guruBelumAda.value) {
			if (kosongkan) s.delete(o.nama);
			else s.add(o.nama);
		}
		dipilih.value = s;
	};
	const simpan = () => {
		// Urutan mengikuti daftar Pengaturan, bukan urutan klik.
		emit("pilih", props.orang.filter((o) => dipilih.value.has(o.nama)));
		open.value = false;
	};
</script>
