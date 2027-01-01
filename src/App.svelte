<script>
	import Router, {replace, router} from 'svelte-spa-router'
	import {wrap} from 'svelte-spa-router/wrap'
	import Login from './components/Login.svelte'
	import AddressBook from './components/AddressBook.svelte'
	import Printable from './components/Printable.svelte'
	import NotFound from './components/NotFound.svelte'
	import KeepLoaded from './components/KeepLoaded.svelte'
	import LoadingPage from './components/LoadingPage.svelte'
	import Toasts from './components/Toasts.svelte'
	import {isLogged, redirectFor} from './database/session'

	const redirect = (logged, location) => {
		const target = redirectFor(logged, location)
		if (target) replace(target)
	}

	$effect(() => {
		if ($isLogged !== undefined) redirect($isLogged, router.location)
	})

	const routes = {
		'/login': wrap({
			component: Login,
			conditions: [
				(detail) => (!$isLogged)
			]
		}),
		// The print list is part of the same page, so going back keeps the search and scroll position.
		'/addresses/:panel?': wrap({
			component: AddressBook,
			conditions: [
				(detail) => ($isLogged)
			]
		}),
		'/print': wrap({
			component: Printable,
			conditions: [
				(detail) => ($isLogged)
			]
		}),
		'*': NotFound
	}

</script>


<div>
	{#if $isLogged === undefined}
		<LoadingPage />
	{:else}
		<Router {routes} />
	{/if}
	{#if $isLogged}
		<KeepLoaded />
	{/if}
</div>

<Toasts />

<style>
	div {
		width: 100%;
		height: 100vh;
		/* Without the part that a phone's address bar covers. */
		height: 100dvh;
	}
</style>