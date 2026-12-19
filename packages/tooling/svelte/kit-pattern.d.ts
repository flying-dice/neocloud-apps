// The @neocloud/kit Svelte patterns (packages/kit/patterns/*.svelte) as TypeScript sees them from an app: components
// whose props are not typed. The patterns are untyped JavaScript, which the apps are moving off, so svelte-check would
// otherwise infer every prop without a default as required. tsconfig.svelte.json maps each pattern import here; the
// build still imports the real component. Type an app's own handlers and data where it passes them in.
import type { Component } from 'svelte';

declare const pattern: Component<Record<string, any>>;
export default pattern;
