<template>
	<div ref="wadah" class="w-full" role="img" aria-label="Data ARKAS dibaca SiLajur, lalu menjadi kwitansi, buku kas, surat tugas, dan berita acara">
		<div class="mb-8 flex items-center gap-3">
			<div class="flex flex-1 items-center gap-3 border border-default bg-elevated/60 p-3">
				<UIcon name="i-lucide-database" class="size-7 shrink-0 text-info" />
				<div class="min-w-0">
					<p class="text-sm font-semibold text-highlighted">
						ARKAS
					</p>
					<p class="text-xs text-muted">
						Hanya dibaca
					</p>
				</div>
			</div>
			<div class="garis h-0.5 w-10 shrink-0 sm:w-20" />
			<div class="flex flex-1 items-center gap-3 border border-primary/40 bg-primary/10 p-3">
				<img src="/favicon.svg" alt="" class="size-8 shrink-0">
				<div class="min-w-0">
					<p class="text-sm font-semibold text-highlighted">
						SiLajur
					</p>
					<p class="text-xs text-muted">
						Menyusun SPJ
					</p>
				</div>
			</div>
		</div>
		<div class="grid overflow-x-clip pr-14 pb-14 sm:pl-6">
			<div
				v-for="(d, i) in DOKUMEN"
				:key="d.judul"
				class="lembar col-start-1 row-start-1"
				:style="{ '--u': urutan(i), 'zIndex': DOKUMEN.length - urutan(i) }"
			>
				<LayarContoh jenis="dokumen" kop="SD Negeri Contoh" v-bind="d" :main="tampak && urutan(i) === 0" />
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
	// Gambar utama beranda: data ARKAS (hanya dibaca) menjadi tumpukan dokumen SPJ yang berganti-ganti.
	const DOKUMEN = [
		{ judul: "KWITANSI A2", isian: [{ label: "Terima dari", nilai: "Bendahara BOSP" }, { label: "Untuk", nilai: "Belanja ATK" }, { label: "Jumlah", nilai: "Rp450.000" }, { label: "Terbilang", nilai: "Empat ratus lima puluh ribu rupiah" }], ttd: "Bendahara" },
		{ judul: "BUKU KAS UMUM", isian: [{ label: "Saldo awal", nilai: "Rp12.500.000" }, { label: "Penerimaan", nilai: "Rp0" }, { label: "Pengeluaran", nilai: "Rp3.150.000" }, { label: "Saldo akhir", nilai: "Rp9.350.000" }], ttd: "Kepala Sekolah" },
		{ judul: "SURAT TUGAS", isian: [{ label: "Nama", nilai: "Guru Contoh, S.Pd." }, { label: "Kegiatan", nilai: "Bimbingan teknis" }, { label: "Tempat", nilai: "Dinas Pendidikan" }, { label: "Lama", nilai: "1 hari" }], ttd: "Kepala Sekolah" },
		{ judul: "BA REKONSILIASI", isian: [{ label: "Periode", nilai: "Triwulan III" }, { label: "Barang/jasa", nilai: "Rp7.200.000" }, { label: "Modal", nilai: "Rp2.000.000" }, { label: "Selisih", nilai: "Rp0" }], ttd: "Bendahara" }
	];
	const { wadah, aktif, tampak } = useGiliran(() => DOKUMEN.length, 4200);
	const urutan = (i: number) => (i - aktif.value + DOKUMEN.length) % DOKUMEN.length;
</script>

<style scoped>
	.garis {
		background: repeating-linear-gradient(90deg, var(--ui-primary) 0 6px, transparent 6px 12px);
		background-size: 12px 2px;
	}
	.lembar {
		transform: translate(calc(var(--u) * 14px), calc(var(--u) * 12px)) rotate(calc(var(--u) * 2deg));
		opacity: calc(1 - var(--u) * 0.12);
	}
	@media (prefers-reduced-motion: no-preference) {
		.garis { animation: garis 0.8s linear infinite; }
		.lembar { transition: transform 0.7s cubic-bezier(0.3, 0.9, 0.3, 1), opacity 0.7s; }
	}
	@keyframes garis { to { background-position: 12px 0; } }
</style>
