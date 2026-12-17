<script>
  /** `scenario` is the app state to run (fixtures.js); `ipad` and `iphone` are the prototype's screenshots of it. */
  let { scenario, ipad, iphone } = $props();

  const SCALE = 0.55;
  const devices = [
    { key: 'ipad', name: 'iPad Pro 11-inch', width: 834, height: 1210, shot: ipad },
    { key: 'iphone', name: 'iPhone 17', width: 402, height: 874, shot: iphone },
  ];
  // Each frame is its own document, so the app and its state are not shared with the canvas or with the other frame.
  const appUrl = name => new URL('iframe.html?viewMode=story&id=full-app--app&args=scenario:' + name, location.href).href;
  let missing = $state({});
</script>

<div class="screens" data-testid="screens">
  {#each devices as device (device.key)}
    <section data-testid={'screens-' + device.key}>
      <figure>
        <div class="frame" style:width={device.width * SCALE + 'px'} style:height={device.height * SCALE + 'px'}>
          <iframe title={'Framework7 app on ' + device.name} src={appUrl(scenario)}
            style:width={device.width + 'px'} style:height={device.height + 'px'} style:transform={'scale(' + SCALE + ')'}></iframe>
        </div>
        <figcaption>Framework7 app · {device.name}</figcaption>
      </figure>
      <figure>
        <div class="frame" style:width={device.width * SCALE + 'px'} style:height={device.height * SCALE + 'px'}>
          {#if missing[device.key]}
            <p>The prototype screen has not been rendered. Build the SwiftUI prototype and capture it into .storybook/prototype/.</p>
          {:else}
            <img alt={'SwiftUI prototype on ' + device.name} src={'prototype/' + device.shot}
              onerror={() => (missing[device.key] = true)} />
          {/if}
        </div>
        <figcaption>SwiftUI prototype · {device.name}</figcaption>
      </figure>
    </section>
  {/each}
</div>

<style>
  .screens { display: flex; flex-wrap: wrap; gap: 32px; padding: 24px; font: 12px/1.4 system-ui, sans-serif; }
  section { display: flex; gap: 16px; align-items: flex-start; }
  figure { margin: 0; }
  figcaption { margin-top: 8px; color: #666; }
  .frame { position: relative; overflow: hidden; border-radius: 12px; border: 1px solid #ccc; background: #fff; }
  iframe { border: 0; transform-origin: 0 0; display: block; }
  img { display: block; width: 100%; height: 100%; object-fit: fill; }
  p { margin: 0; padding: 16px; color: #666; }
</style>
