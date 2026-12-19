// The install variants: each is the reference configuration (the shared tooling's webAppHead() and webAppManifest())
// with one change, built as a plain page at variants/<id>.html with its own manifest (plugin.js), so each can be added
// to the Home Screen on its own and compared. The app's Install Variants screen lists the same entries.
//
// A change is one of:
//   statusBar: 'default' | 'black-translucent'   adds apple-mobile-web-app-status-bar-style (the reference has none)
//   darkTheme: true                              manifest theme and background black, one theme-color #000 (no media)
//   colorScheme: false                           no <meta name="color-scheme">
//   apple: false                                 no apple-mobile-web-app-* meta tags (the manifest alone)
//   manifest: false                              no manifest link (the apple-* tags alone)
//
// Layout variants keep the reference configuration and change the page's frame instead (probe.js, probe.css):
//   layout: 'inner'    a fixed full-screen frame whose content scrolls inside it (the kit's model)
//   layout: 'glass'    the page scrolls under a translucent bar that sticks to the top (iOS-like)
//   layout: 'appbar'   the page scrolls under a solid fixed header with a shadow (Home Assistant's frame)
//   layout: 'tabs'     'glass' plus a fixed tab bar at the bottom
// A layout variant may also change the status bar style (statusBar, as above): the page-scroll and inner layouts were
// measured with black-translucent, to see iOS 27's fade; Solid Bar keeps the reference's default, as the apps ship.
// `group` sorts them on the Install Variants screen.

export const VARIANTS = [
  { id: 'reference', group: 'install', title: 'Reference', short: 'Ref', about: 'The shared tooling’s configuration, as every app ships it.' },
  { id: 'status-default', group: 'install', title: 'Default Status Bar', short: 'Default', statusBar: 'default', about: 'Adds apple-mobile-web-app-status-bar-style default, which should change nothing: iOS paints a solid strip above the page.' },
  { id: 'black-translucent', group: 'install', title: 'Black Translucent', short: 'Translucent', statusBar: 'black-translucent', about: 'Adds apple-mobile-web-app-status-bar-style black-translucent: the page runs up under the status bar, where iOS 27 fades it, page bar included.' },
  { id: 'dark-theme', group: 'install', title: 'Dark Theme', short: 'Dark', darkTheme: true, about: 'Manifest theme and background colours black, and one theme-color, #000, without a media query.' },
  { id: 'no-color-scheme', group: 'install', title: 'No Color Scheme', short: 'No Scheme', colorScheme: false, about: 'Leaves out <meta name="color-scheme" content="light dark">.' },
  { id: 'manifest-only', group: 'install', title: 'Manifest Only', short: 'Manifest', apple: false, about: 'Leaves out the apple-mobile-web-app-* tags: the manifest alone.' },
  { id: 'apple-only', group: 'install', title: 'Apple Tags Only', short: 'Apple', manifest: false, about: 'Leaves out the manifest link: the apple-mobile-web-app-* tags alone.' },
  { id: 'layout-inner', group: 'layout', title: 'Inner Scroll', short: 'Inner', layout: 'inner', statusBar: 'black-translucent', about: 'A fixed full-screen frame: the bar on top and the content scrolling in a box inside it, as the kit does.' },
  { id: 'layout-glass', group: 'layout', title: 'Page Scroll, Glass Bar', short: 'Glass', layout: 'glass', statusBar: 'black-translucent', about: 'The page itself scrolls, under a translucent bar that sticks to the top, as iOS draws one.' },
  { id: 'layout-appbar', group: 'layout', title: 'Page Scroll, App Bar', short: 'App Bar', layout: 'appbar', statusBar: 'black-translucent', about: 'The page itself scrolls, under a solid fixed header with a shadow, as Home Assistant frames its app.' },
  { id: 'layout-solid', group: 'layout', title: 'Solid Bar, Default Status Bar', short: 'Solid', layout: 'appbar', about: 'App Bar with the default status bar style (the reference, as the apps ship) instead of black-translucent: iOS paints the strip above the page in the bar’s colour (theme-color), the bar starts right below it, and nothing of the page goes under the status bar, so iOS draws no fade over it.' },
  { id: 'layout-classic', group: 'layout', title: 'Classic Bar, Default Status Bar', short: 'Classic', layout: 'glass', about: 'iOS 12’s bar: the translucent bar material sticking to the top as the page scrolls under it, with the default status bar style (the reference), so iOS paints the strip above it and draws no fade over the page. What the apps ship.' },
  { id: 'layout-tabs', group: 'layout', title: 'Page Scroll, Tab Bar', short: 'Tabs', layout: 'tabs', statusBar: 'black-translucent', about: 'Glass Bar plus a tab bar fixed to the bottom: how fixed chrome behaves with page scroll and the keyboard.' },
];
