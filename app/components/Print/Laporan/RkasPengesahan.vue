<template>
	<PrintSheet>
		<div class="doc">
			<div class="text-center font-bold leading-snug">
				<p class="text-[14pt]">
					LEMBAR PENGESAHAN
				</p>
				<p>DOKUMEN RENCANA KEGIATAN DAN ANGGARAN SEKOLAH (RKAS)</p>
				<p v-if="isian.dasar.trim()">
					{{ isian.dasar.trim().toUpperCase() }}
				</p>
				<p class="mt-3">
					{{ (sekolah?.nama ?? "").toUpperCase() }}
				</p>
				<p v-if="sekolah?.kecamatan">
					KECAMATAN {{ tanpaAwalan(sekolah.kecamatan, ["kec.", "kecamatan"]).toUpperCase() }}
				</p>
				<p>TAHUN {{ year }}</p>
			</div>

			<PrintFields class="mt-6 mx-auto w-fit" label-width="12rem" :rows="[['Sumber dana', fundLabel], ['Jumlah anggaran', `Rp ${angka(total)}`]]" />

			<PrintTandaTangan class="mt-10" :signers="signers" />

			<div class="mt-12 ml-[50%] leading-snug">
				<p class="mb-3">
					Disahkan pada tanggal ......................................
				</p>
				<p>{{ [isian.pengesah.atasNama.trim(), isian.pengesah.jabatan.trim()].filter(Boolean).join(" ") }}</p>
				<p>{{ instansi }}</p>
				<p>{{ isian.pengesah.sebagai }}</p>
				<div class="h-[22mm]" />
				<p class="font-bold underline">
					{{ isian.pengesah.nama || "......................................" }}
				</p>
				<p v-if="isian.pengesah.pangkat">
					{{ isian.pengesah.pangkat }}
				</p>
				<p v-if="isian.pengesah.nip">
					NIP. {{ isian.pengesah.nip }}
				</p>
			</div>
		</div>
	</PrintSheet>
</template>

<script lang="ts" setup>
	const props = defineProps<{ year: number, fundLabel: string, total: number, isian: IsianCetakRkas }>();
	const POLA_KAB = /^(?:kab|kota)/i;
	const { pengaturan, sekolah } = useDocContext();

	const tanpaAwalan = (v: string, awalan: string[]) => {
		const t = v.trim();
		const a = awalan.find((x) => t.toLowerCase().startsWith(x));
		return a ? t.slice(a.length).trim() : t;
	};
	const instansi = computed(() => {
		if (props.isian.pengesah.instansi.trim()) return props.isian.pengesah.instansi.trim();
		const kab = sekolah.value?.kabupaten?.trim();
		if (!kab) return "";
		return POLA_KAB.test(kab) ? kab : `Kabupaten ${kab}`;
	});

	const signers = computed<Penandatangan[]>(() => signerRkas(pengaturan.value, props.isian.tanggal, { komite: "Komite Sekolah", kepala: "Kepala Sekolah", bendahara: "Bendahara BOS" }));
</script>
