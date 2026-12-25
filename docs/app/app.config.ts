export default defineAppConfig({
	seo: {
		title: "SiLajur",
		description: "Pendamping ARKAS untuk SPJ BOSP: buku kas, laporan, kwitansi, dan dokumen SPJ langsung dari database ARKAS."
	},
	header: {
		title: "SiLajur",
		// Simbol (persegi) dipakai gambar pratinjau OG; header menampilkan wordmark "L lajur".
		// Harus SVG: template OG Docus menyisipkan isi file logo sebagai markup SVG.
		logo: {
			light: "/logo-light.svg",
			dark: "/logo-dark.svg",
			alt: "SiLajur",
			display: "wordmark",
			wordmark: {
				light: "/wordmark-light.svg",
				dark: "/wordmark-dark.svg"
			},
			favicon: "/favicon.svg",
			class: "h-7"
		}
	},
	socials: {
		github: "https://github.com/narr07/silajur"
	},
	github: {
		url: "https://github.com/narr07/silajur",
		branch: "main",
		rootDir: "docs"
	},
	toc: {
		title: "Di halaman ini"
	},
	docus: {
		locale: "id"
	},
	ui: {
		pageHero: { slots: { container: "py-16 sm:py-20 lg:py-24" } },
		pageSection: { slots: { container: "py-12 sm:py-16 lg:py-20" } },
		// Sama dengan warna aplikasi SiLajur
		colors: {
			primary: "emerald",
			neutral: "slate"
		}
	}
});
