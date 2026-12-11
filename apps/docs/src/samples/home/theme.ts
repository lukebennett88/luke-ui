import metrics from '@capsizecss/metrics/inter';
import { defineTheme } from '@luke-ui/react/theme/compiler';

const body = { family: 'Inter, sans-serif', metrics };

export const css = defineTheme({
	color: { accent: '#3b82f6', neutral: { style: 'cool' } },
	name: 'product',
	typography: { fonts: { body } },
});
