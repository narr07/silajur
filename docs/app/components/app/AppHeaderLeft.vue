<template>
	<div class="flex items-center gap-2">
		<NuxtLink :to="localePath('/')" :aria-label="ariaLabel">
			<AppHeaderLogo class="h-6 w-auto shrink-0" />
		</NuxtLink>
		<UBadge color="primary" variant="subtle" size="sm" class="font-mono">
			v{{ versi }}
		</UBadge>
	</div>
</template>

<script setup lang="ts">
	// Sama seperti header kiri Docus, ditambah lencana versi. Versinya dibaca dari rilis terbaru di
	// GitHub (useRilisTerbaru), jadi langsung ikut berubah begitu rilis terbit tanpa membangun ulang
	// situs. Sebelum terbaca: versi package.json aplikasi saat situs dibangun.
	import pkg from "../../../../package.json";

	const appConfig = useAppConfig();
	const site = useSiteConfig();
	const { localePath } = useDocusI18n();
	const { rilis } = useRilisTerbaru();

	const ariaLabel = appConfig.header?.title || site.name;
	const versi = computed(() => rilis.value?.versi || pkg.version);
</script>
