<template>
	<PrintSheet>
		<div class="doc">
			<PrintJudulDokumen judul="Jurnal Kegiatan Ekstrakurikuler" :baris="[d.namaEkskul, sekolah?.nama ?? '', `Bulan ${bulanTahun(d)}`]" />
			<PrintFields class="mb-3" label-width="7rem" :rows="[['Jadwal', `Setiap hari ${HARI[d.hariLatihan]}, pukul ${jam(d.jamLatihan)}`], ['Tempat', d.tempat]]" />
			<table class="tabel">
				<thead>
					<tr>
						<th class="w-8">
							No
						</th>
						<th class="w-40">
							Hari / Tanggal
						</th>
						<th>Materi / Kegiatan</th>
						<th class="w-20">
							Murid Hadir
						</th>
						<th class="w-28">
							Paraf Pembina
						</th>
					</tr>
				</thead>
				<tbody>
					<tr v-for="(p, i) in d.pertemuan" :key="p.tanggal" class="baris">
						<td class="text-center">
							{{ i + 1 }}
						</td>
						<td>{{ hariDari(p.tanggal) }}, {{ tanggalId(p.tanggal) }}</td>
						<td>{{ p.materi }}</td>
						<td />
						<td />
					</tr>
				</tbody>
			</table>
			<PrintTandaTangan :signers="[kepala('Mengetahui,'), { atas: tempatTanggal(d.pertemuan.at(-1)?.tanggal ?? ''), jabatan: 'Pembina', nama: d.pembina[0]?.nama, nip: d.pembina[0]?.nip }]" />
		</div>
	</PrintSheet>
</template>

<script lang="ts" setup>
	defineProps<{ d: EkskulData }>();
	const { sekolah, kepala, tempatTanggal } = useTtd();
</script>

<style scoped>
	.baris td {
		height: 11mm;
		vertical-align: middle;
	}
</style>
