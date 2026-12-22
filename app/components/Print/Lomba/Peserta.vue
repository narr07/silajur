<template>
	<PrintSheet>
		<div class="doc">
			<PrintJudulDokumen judul="Daftar Peserta" :baris="[d.namaLomba, `Tingkat ${d.tingkat}`, sekolah?.nama ?? '']" />
			<table class="tabel">
				<thead>
					<tr>
						<th class="w-8">
							No
						</th>
						<th>Nama Murid</th>
						<th class="w-16">
							Kelas
						</th>
						<th class="w-48">
							Cabang / Bidang
						</th>
						<th class="w-28">
							Keterangan
						</th>
					</tr>
				</thead>
				<tbody>
					<tr v-for="(p, i) in d.peserta" :key="p.id" class="baris">
						<td class="text-center">
							{{ i + 1 }}
						</td>
						<td>{{ p.nama }}</td>
						<td class="text-center">
							{{ p.kelas }}
						</td>
						<td>{{ p.cabang }}</td>
						<td />
					</tr>
				</tbody>
			</table>
			<PrintTandaTangan :signers="[kepala(tempatTanggal(d.tanggalSurat))]" />
		</div>
	</PrintSheet>
</template>

<script lang="ts" setup>
	defineProps<{ d: LombaData }>();
	const { sekolah, kepala, tempatTanggal } = useTtd();
</script>

<style scoped>
	.baris td {
		height: 9mm;
		vertical-align: middle;
	}
</style>
