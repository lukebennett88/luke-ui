import { defineTheme } from '@luke-ui/react/theme/compiler';
import { expect, test } from 'vite-plus/test';
import { theme } from './input.js';

test('the published input passes every hard contrast gate in both modes', () => {
	expect(() => defineTheme(theme)).not.toThrow();
});
