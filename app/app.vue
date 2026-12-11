<template>
	<Html class="overflow-x-hidden">
		<Body class="font-sans antialiased">
			<UApp>
				<NuxtLayout v-if="halamanSiap">
					<NuxtPage />
				</NuxtLayout>
				<LayoutMuatAwal />
				<PrintPreview />
			</UApp>
		</Body>
	</Html>
</template>

<script lang="ts" setup>
	const { halamanSiap } = useMuatAwal();
</script>
