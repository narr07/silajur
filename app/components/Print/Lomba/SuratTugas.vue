<template>
	<PrintSheet>
		<div class="doc">
			<PrintKopSurat ringkas />
			<PrintJudulDokumen judul="Surat Tugas">
				<p class="normal-case font-normal">
					Nomor: {{ d.nomorSuratTugas || "...................................." }}
				</p>
			</PrintJudulDokumen>
			<p class="text-justify">
				Yang bertanda tangan di bawah ini, {{ jabatanKepala(sekolah?.nama) }}, menugaskan:
			</p>
			<table class="tabel my-3">
				<thead>
					<tr>
						<th class="w-8">
							No
						</th>
						<th>Nama / NIP</th>
						<th class="w-48">
							Jabatan
						</th>
					</tr>
				</thead>
				<tbody>
					<tr v-for="(g, i) in pendamping" :key="g.id">
						<td class="text-center">
							{{ i + 1 }}
						</td>
						<td>
							<p>{{ g.nama }}</p>
							<p v-if="g.nip" class="text-[10pt]">
								NIP. {{ g.nip }}
							</p>
						</td>
						<td>{{ peranGuru(g) || "Guru" }}</td>
					</tr>
				</tbody>
			</table>
			<p class="text-justify">
				untuk mendampingi {{ peserta.length || "...." }} orang murid {{ namaSekolahRapi(sekolah?.nama) }} mengikuti
				<b>{{ d.namaLomba }}</b> tingkat {{ d.tingkat }}{{ d.penyelenggara ? ` yang diselenggarakan oleh ${d.penyelenggara}` : "" }}, pada:
			</p>
			<PrintFields
				class="my-3 ml-8"
				label-width="8rem"
				:rows="[
					['Hari / Tanggal', d.tanggalSelesai && d.tanggalSelesai !== d.tanggalMulai ? `${tanggalPanjang(d.tanggalMulai)} s.d. ${tanggalPanjang(d.tanggalSelesai)}` : `${hariDari(d.tanggalMulai)}, ${tanggalPanjang(d.tanggalMulai)}`],
					['Tempat', d.tempat || '-']
				]"
			/>
			<p class="text-justify">
				Demikian surat tugas ini dibuat untuk dilaksanakan dengan penuh tanggung jawab dan melaporkan hasilnya kepada kepala sekolah.
			</p>
			<PrintTandaTangan :signers="[kepala(tempatTanggal(d.tanggalSurat))]" />
		</div>
	</PrintSheet>
</template>

<script lang="ts" setup>
	const props = defineProps<{ d: LombaData, pendamping: Guru[] }>();
	const { sekolah, kepala, tempatTanggal } = useTtd();
	const peserta = computed(() => props.d.peserta.filter((p) => p.nama.trim()));
</script>
