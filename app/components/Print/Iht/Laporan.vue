<template>
	<PrintSheet>
		<div class="doc iht">
			<PrintIhtKepala :d="d" judul="Laporan Kegiatan" />

			<p class="bagian">
				A. Latar Belakang
			</p>
			<p class="text-justify indent-8 whitespace-pre-line">
				{{ d.latarBelakang }}
			</p>

			<p class="bagian">
				B. Tujuan
			</p>
			<ol class="list-decimal pl-8 text-justify">
				<li v-for="(t, i) in barisTeks(d.tujuan)" :key="i">
					{{ t }}
				</li>
			</ol>

			<p class="bagian">
				C. Waktu dan Tempat
			</p>
			<PrintFields
				class="ml-4"
				label-width="8rem"
				:rows="[
					['Hari / Tanggal', `${hariDari(d.tanggal)}, ${tanggalPanjang(d.tanggal)}`],
					['Waktu', `${jam(d.waktuMulai)} s.d. ${jam(d.waktuSelesai)} ${d.zona}`],
					['Tempat', `${d.tempat} ${namaSekolahRapi(sekolah?.nama)}`]
				]"
			/>

			<p class="bagian">
				D. Peserta dan Narasumber
			</p>
			<p class="text-justify indent-8">
				Kegiatan diikuti oleh {{ jumlahPeserta }} orang guru dan tenaga kependidikan {{ namaSekolahRapi(sekolah?.nama) }}
				(daftar hadir terlampir), dengan narasumber:
			</p>
			<ol class="list-decimal pl-8">
				<li v-for="n in narasumber" :key="n.id">
					{{ n.nama }}<template v-if="n.jabatan || n.instansi">
						({{ [n.jabatan, n.instansi].filter(Boolean).join(", ") }})
					</template>, materi: {{ n.materi || d.tema }}
				</li>
			</ol>

			<p class="bagian">
				E. Sumber Dana
			</p>
			<p class="text-justify indent-8">
				Kegiatan ini dibiayai dari dana Bantuan Operasional Satuan Pendidikan (BOSP) Tahun Anggaran {{ d.tanggal.slice(0, 4) }}.
			</p>

			<p class="bagian">
				F. Hasil Kegiatan
			</p>
			<ol class="list-decimal pl-8 text-justify">
				<li v-for="(t, i) in barisTeks(d.hasil)" :key="i">
					{{ t }}
				</li>
			</ol>

			<p class="bagian">
				G. Rencana Tindak Lanjut
			</p>
			<ol class="list-decimal pl-8 text-justify">
				<li v-for="(t, i) in barisTeks(d.tindakLanjut)" :key="i">
					{{ t }}
				</li>
			</ol>

			<p class="bagian">
				H. Penutup
			</p>
			<p class="text-justify indent-8">
				Demikian laporan ini dibuat sebagai pertanggungjawaban pelaksanaan kegiatan. Jadwal acara, daftar hadir, dan
				dokumentasi kegiatan terlampir.
			</p>

			<PrintTandaTangan :signers="signers" />
		</div>
	</PrintSheet>
</template>

<script lang="ts" setup>
	const props = defineProps<{ d: IhtData, jumlahPeserta: number }>();
	const { pengaturan, sekolah } = useDocContext();

	const narasumber = computed(() => props.d.narasumber.filter((n) => n.nama.trim()));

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
	.iht :deep(.ttd) {
		font-size: 12pt;
	}
	.bagian {
		margin-top: 0.8rem;
		margin-bottom: 0.15rem;
		font-weight: bold;
		break-after: avoid;
	}
</style>
