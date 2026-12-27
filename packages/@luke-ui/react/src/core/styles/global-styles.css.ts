import { vars } from '../../theme/contract.css.js';
import { focusRing } from './focus-ring.js';
import { globalStyleInLayer } from './layered-style.css.js';
import { surfaceStyle } from './surface.js';

// The global stylesheet: every rule here applies to the whole document. Keep it to rules that
// correct a cross-browser difference or replace a default almost every application overrides,
// without erasing native structure such as heading sizes, list markers, or button chrome.
// Component resets belong in the component's recipe. Read `docs/STYLING.md#global-styles` before
// adding a rule.

// Pseudo-elements are invalid inside `:where()`, so they sit outside it, and each adds
// (0,0,1) specificity.
globalStyleInLayer('reset', ':where(*), :where(*)::before, :where(*)::after', {
	boxSizing: 'border-box',
});

// Unnamed `@container` size queries measure the nearest ancestor size container. This makes the root
// the fallback. No other global rule sets containment, so only a component or the application can
// add a nearer container.
// `text-size-adjust: 100%` stops Mobile Safari from inflating text on phone-width pages. Use
// `100%`, not `none`, so user zoom still works. The `-webkit-` form is what Safari reads.
// The root paints the base surface because its containment stops a `<body>` background from reaching
// the canvas, so on `<body>` the surface would end where the content does.
globalStyleInLayer('reset', ':where(:root)', {
	...surfaceStyle('surface.base'),
	WebkitTextSizeAdjust: '100%',
	containerType: 'inline-size',
	textSizeAdjust: '100%',
});

// `<body>` carries the inherited type baseline, so portals rendered into it need nothing extra. The
// line height is unitless so it scales with any font size that inherits it; `Text` sets its own type
// styles.
globalStyleInLayer('reset', ':where(body)', {
	accentColor: vars.color.background.accent.solid.rest,
	...vars.font.body,
	lineHeight: 1.5,
	margin: 0,
});

globalStyleInLayer('reset', ':where(button, input, select, textarea)', {
	font: 'inherit',
	margin: 0,
});

// Only the native pseudo-class: React Aria also sets `data-focus-visible` on wrappers such as
// labels and groups, so each recipe decides where that attribute draws a ring.
globalStyleInLayer('reset', ':where(:focus-visible)', {
	...focusRing(),

	'@media': {
		'(forced-colors: active)': {
			outlineColor: 'Highlight',
		},
	},
});
