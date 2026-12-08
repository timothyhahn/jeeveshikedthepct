<script lang="ts">
	export let label: string;
	export let mile: number | undefined = undefined;
	export let walkedFrom: number | undefined = undefined;
	export let jump = false;
</script>

<span
	aria-hidden="true"
	class="block h-0"
	data-trail-beat={label}
	data-trail-mile={mile}
	data-trail-walked-from={walkedFrom}
	data-trail-jump={jump ? 'true' : undefined}
></span>
