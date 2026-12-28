import { createElement } from 'react';
import type { ComponentType } from 'react';
import { renderToString } from 'react-dom/server';
import { expect, test } from 'vite-plus/test';
import { playgroundScope } from '../generated/playground-scope.generated.js';
import { createPlaygroundCompiler } from './compiler.js';
import { scratchStarter, templates } from './templates.js';

const { compileComponent } = createPlaygroundCompiler(playgroundScope);

/** Compiles code the way the preview does, and returns the text it renders on the server. */
function renderText(source: string) {
	const component = compileComponent(source) as ComponentType;
	return renderToString(createElement(component))
		.replaceAll(/<[^>]*>/g, ' ')
		.trim();
}

for (const { name, source } of templates) {
	test(`${name} compiles and renders in the Playground`, () => {
		expect(renderText(source)).not.toBe('');
	});
}

test('the scratch starter renders its greeting', () => {
	expect(renderText(scratchStarter.source)).toBe('Hello, world!');
});
