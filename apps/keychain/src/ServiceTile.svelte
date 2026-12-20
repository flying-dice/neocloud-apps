<script lang="ts">
  import { initial } from './keychain.ts';

  /** A service's tile, as Passwords draws a site with no icon: its first letter, white on a grey rounded square. A
   *  picture: the name beside it is what's read. */
  let { service, size = 32 }: { service: string; size?: number } = $props();
</script>

<span class="tile" aria-hidden="true" style:--size={`${size}px`}>{initial(service)}</span>

<style>
  .tile {
    flex: none; display: grid; place-items: center; width: var(--size); height: var(--size);
    border-radius: calc(var(--size) * 0.225); background: linear-gradient(rgb(168 168 168), rgb(135 135 135));
    font: 600 calc(var(--size) * 0.5) / 1 ui-rounded, 'SF Pro Rounded', system-ui, sans-serif; color: #fff;
  }
</style>
