import { page } from 'vite-plus/test/context';

/** A screenshot of `element` as RGBA pixels, with its scale from CSS pixels. */
export async function renderedPixels(element: Element) {
	const { base64 } = await page.elementLocator(element).screenshot({ base64: true });
	const image = new Image();
	image.src = `data:image/png;base64,${base64}`;
	await image.decode();
	const canvas = document.createElement('canvas');
	canvas.width = image.width;
	canvas.height = image.height;
	const context = canvas.getContext('2d');
	if (context === null) throw new Error('Expected a 2D canvas context.');
	context.drawImage(image, 0, 0);
	return {
		data: context.getImageData(0, 0, image.width, image.height).data,
		width: image.width,
		height: image.height,
		scale: image.width / element.getBoundingClientRect().width,
	};
}
