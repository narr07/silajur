<template>
	<PrintSheet>
		<div class="doc">
			<PrintJudulDokumen judul="Laporan Hasil Lomba" :baris="[d.namaLomba, `Tingkat ${d.tingkat}`, sekolah?.nama ?? '']" />
			<PrintFields
				class="mb-3"
				label-width="9rem"
				:rows="[
					['Penyelenggara', d.penyelenggara || '-'],
					['Waktu', d.tanggalSelesai && d.tanggalSelesai !== d.tanggalMulai ? `${tanggalPanjang(d.tanggalMulai)} s.d. ${tanggalPanjang(d.tanggalSelesai)}` : tanggalPanjang(d.tanggalMulai)],
					['Tempat', d.tempat || '-'],
					['Pendamping', pendamping.map((g) => g.nama).join(', ') || '-']
				]"
			/>
			<table class="tabel mb-3">
				<thead>
					<tr>
						<th class="w-8">
							No
						</th>
						<th>Nama Murid</th>
						<th class="w-16">
							Kelas
						</th>
						<th class="w-44">
							Cabang / Bidang
						</th>
						<th class="w-36">
							Hasil
						</th>
					</tr>
				</thead>
				<tbody>
					<tr v-for="(p, i) in d.peserta" :key="p.id">
						<td class="text-center">
							{{ i + 1 }}
						</td>
						<td>{{ p.nama }}</td>
						<td class="text-center">
							{{ p.kelas }}
						</td>
						<td>{{ p.cabang }}</td>
						<td>{{ p.hasil || "Peserta" }}</td>
					</tr>
				</tbody>
			</table>
			<p class="text-justify indent-8 whitespace-pre-line">
				{{ d.laporan }}
			</p>
			<PrintTandaTangan :signers="[kepala('Mengetahui,'), { atas: tempatTanggal(d.tanggalSelesai || d.tanggalMulai), jabatan: 'Guru Pendamping', nama: pendamping[0]?.nama, nip: pendamping[0]?.nip }]" />
		</div>
	</PrintSheet>
</template>

<script lang="ts" setup>
	defineProps<{ d: LombaData, pendamping: Guru[] }>();
	const { sekolah, kepala, tempatTanggal } = useTtd();
</script>
