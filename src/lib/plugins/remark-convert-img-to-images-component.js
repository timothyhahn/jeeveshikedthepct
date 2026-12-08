import { visit } from 'unist-util-visit';

/** @param {import('mdast').Image[]} images @returns {import('mdast').Html} */
function toImagesNode(images) {
	let imagesComponent = '<Images images={[\n';

	images.forEach((image) => {
		imagesComponent += '{\n';
		imagesComponent += `"imageUri": "${image.url}",\n`;
		if (image.alt) {
			imagesComponent += `"caption": "${image.alt}"\n`;
		}
		imagesComponent += '},\n';
	});
	imagesComponent += ']} />';

	return {
		type: 'html',
		value: imagesComponent
	};
}

/** @param {import('mdast').RootContent} node */
function isPartOfImages(node) {
	return node.type === 'image' || (node.type === 'text' && node.value === '\n');
}
export default function remarkConvertImgToImagesComponent() {
	/** @param {import('mdast').Root} tree */
	return function (tree) {
		visit(tree, 'image', (_node, index, parent) => {
			if (index === undefined || !parent) return;
			// Find position of the next non-image node
			let position = index + 1;
			while (position < parent.children.length && isPartOfImages(parent.children[position])) {
				position++;
			}

			// Extract all images from current index to position of next non-image node into an array
			/** @type {import('mdast').Image[]} */
			const images = [];
			for (const child of parent.children.slice(index, position)) {
				if (child.type === 'image') images.push(child);
			}

			// Replace the images with the Images component
			parent.children.splice(index, position - index, toImagesNode(images));
		});
	};
}
