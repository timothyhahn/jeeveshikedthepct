<script>
	import '../app.css';
	import Footer from '$lib/components/Footer.svelte';
	import Header from '$lib/components/Header.svelte';
	import Content from '$lib/components/Content.svelte';
	export let data;
</script>

<a
	class="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-jeeves-50 focus:px-4 focus:py-3 focus:text-jeeves-900"
	href="#main-content"
>
	Skip to story
</a>
<Header chapters={data.chapters} />
<Content>
	<slot />
</Content>
<Footer />
