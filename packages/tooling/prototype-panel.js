import React from 'react';
import { addons, types, useParameter } from 'storybook/manager-api';
import { AddonPanel } from 'storybook/internal/components';

// A "Prototype" panel: the SwiftUI prototype's iPad and iPhone screens for the open story, beside the canvas. A story
// opts in with `parameters: { prototype: { ipad: { image, state }, iphone: { image, state } } }`. Images are served
// from /prototype/; `state` is the prototype's `--keys` script for the screen.
const DEVICES = [['ipad', 'iPad Pro 11-inch'], ['iphone', 'iPhone 17']];

function Variant({ device, label, shot }) {
  return React.createElement('figure', { 'data-testid': 'prototype-' + device, style: { margin: 0, flex: 1, minWidth: 0 } },
    React.createElement('img', {
      src: 'prototype/' + shot.image, alt: label + ' prototype screen',
      style: { display: 'block', width: '100%', height: 'auto', borderRadius: 8 },
    }),
    React.createElement('figcaption', { style: { marginTop: 8, fontSize: 12, opacity: 0.7 } },
      label + ', iOS 27, light' + (shot.state ? ' · ' + shot.state : '')));
}

function Screens() {
  const prototype = useParameter('prototype');
  const shown = DEVICES.filter(([device]) => prototype?.[device]?.image);
  if (!shown.length) {
    return React.createElement('p', { style: { padding: 16, opacity: 0.7 } }, 'No prototype screen for this story.');
  }
  return React.createElement('div', { style: { display: 'flex', gap: 16, alignItems: 'flex-start', padding: 16 } },
    shown.map(([device, label]) => React.createElement(Variant, { key: device, device, label, shot: prototype[device] })));
}

addons.register('neocloud/prototype', () => {
  addons.add('neocloud/prototype/panel', {
    type: types.PANEL,
    title: 'Prototype',
    paramKey: 'prototype',
    render: ({ active }) => React.createElement(AddonPanel, { active }, React.createElement(Screens)),
  });
});
