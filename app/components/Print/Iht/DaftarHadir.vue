<template>
	<PrintSheet>
		<div class="doc iht">
			<PrintIhtKepala :d="d" :judul="judul" />

			<PrintFields
				class="mb-3"
				label-width="8rem"
				:rows="[
					['Hari / Tanggal', `${hariDari(d.tanggal)}, ${tanggalPanjang(d.tanggal)}`],
					['Waktu', `${jam(d.waktuMulai)} s.d. ${jam(d.waktuSelesai)} ${d.zona}`],
					['Tempat', d.tempat]
				]"
			/>

			<table class="tabel">
				<thead>
					<tr>
						<th class="w-10">
							No
						</th>
						<th>Nama / NIP</th>
						<th :class="narasumber ? 'w-40' : 'w-36'">
							{{ narasumber ? "Jabatan / Instansi" : "Jabatan" }}
						</th>
						<th v-if="narasumber" class="w-36">
							Materi
						</th>
						<th class="w-36">
							Tanda Tangan
						</th>
					</tr>
				</thead>
				<tbody>
					<tr v-for="(row, i) in baris" :key="i" class="baris">
						<td class="text-center">
							{{ i + 1 }}
						</td>
						<td>
							<p>{{ row.nama }}</p>
							<p v-if="row.nip" class="text-[10pt]">
								NIP. {{ row.nip }}
							</p>
						</td>
						<td class="text-center">
							{{ row.keterangan }}
						</td>
						<td v-if="narasumber">
							{{ row.materi }}
						</td>
						<!-- Tanda tangan selang-seling kiri/kanan -->
						<td :class="i % 2 ? 'pl-12!' : ''">
							{{ i + 1 }}.
						</td>
					</tr>
				</tbody>
			</table>

			<PrintTandaTangan :signers="signers" />
		</div>
	</PrintSheet>
</template>

<script lang="ts" setup>
	const props = defineProps<{
		d: IhtData
		judul: string
		baris: { nama: string, nip: string, keterangan: string, materi?: string }[]
		/** Daftar hadir narasumber: ada kolom materi. */
		narasumber?: boolean
	}>();
	const { pengaturan, sekolah } = useDocContext();

	const signers = computed<Penandatangan[]>(() => {
		const p = pengaturan.value?.pejabat;
		return [
			{ atas: "Mengetahui,", jabatan: jabatanKepala(sekolah.value?.nama), nama: p?.kepalaSekolah, nip: p?.nipKepalaSekolah },
			{
				atas: [pengaturan.value?.cetak.kota, tanggalPanjang(props.d.tanggal)].filter(Boolean).join(", "),
				jabatan: "Ketua Pelaksana",
				nama: props.d.ketua,
				nip: props.d.nipKetua
			}
		];
	});
</script>

<style scoped>
	.iht {
		font-size: 12pt;
	}
	.iht table.tabel {
		font-size: 11pt;
	}
	.baris {
		break-inside: avoid;
	}
	.baris td {
		height: 11mm;
		vertical-align: middle;
	}
	.iht :deep(.ttd) {
		font-size: 12pt;
	}
</style>
