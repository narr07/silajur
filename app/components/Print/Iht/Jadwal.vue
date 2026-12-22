<template>
	<PrintSheet>
		<div class="doc iht">
			<PrintIhtKepala :d="d" judul="Jadwal Acara" />

			<PrintFields
				class="mb-3"
				label-width="8rem"
				:rows="[
					['Hari / Tanggal', `${hariDari(d.tanggal)}, ${tanggalPanjang(d.tanggal)}`],
					['Tempat', d.tempat]
				]"
			/>

			<table class="tabel">
				<thead>
					<tr>
						<th class="w-10">
							No
						</th>
						<th class="w-32">
							Waktu
						</th>
						<th>Kegiatan</th>
						<th class="w-48">
							Pengisi / Penanggung Jawab
						</th>
					</tr>
				</thead>
				<tbody>
					<tr v-for="(b, i) in d.jadwal" :key="i">
						<td class="text-center">
							{{ i + 1 }}
						</td>
						<td class="text-center whitespace-nowrap">
							{{ jam(b.mulai) }} - {{ jam(b.selesai) }}
						</td>
						<td>{{ b.kegiatan }}</td>
						<td>{{ b.pengisi }}</td>
					</tr>
				</tbody>
			</table>

			<PrintTandaTangan :signers="signers" />
		</div>
	</PrintSheet>
</template>

<script lang="ts" setup>
	const props = defineProps<{ d: IhtData }>();
	const { pengaturan, sekolah } = useDocContext();

	const signers = computed<Penandatangan[]>(() => {
		const p = pengaturan.value?.pejabat;
		return [{
			atas: [pengaturan.value?.cetak.kota, tanggalPanjang(props.d.tanggalSurat)].filter(Boolean).join(", "),
			jabatan: jabatanKepala(sekolah.value?.nama),
			nama: p?.kepalaSekolah,
			nip: p?.nipKepalaSekolah
		}];
	});
</script>

<style scoped>
	.iht {
		font-size: 12pt;
	}
	.iht table.tabel {
		font-size: 11pt;
	}
	.iht :deep(.ttd) {
		font-size: 12pt;
	}
</style>
