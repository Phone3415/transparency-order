(function () {

/**
 * Transparency Order
 *
 * Blockbench draws transparent faces in the order objects were created, which hides objects that sit
 * inside glass, liquid or other see-through cubes. This plugin gives cubes a render order so that
 * contents are drawn before the transparent shell around them.
 *
 * Design notes:
 *  - Texture transparency is scanned once per texture and cached; the cache is dropped only when a
 *    texture can actually have changed.
 *  - Containment uses world-space bounding boxes, so rotated cubes and parent groups are handled.
 *  - All triggers are coalesced into one update, which runs after the editor has gone idle.
 *  - Cubes the user placed in front of / behind others by hand are never touched.
 */

const INNER_ORDER = -100;
const SHELL_ORDER = 100;
const UPDATE_DELAY = 150;

const SHELL_WORDS = ['glass', 'window', 'transparent', 'crystal', 'ice', 'water'];
const INNER_WORDS = ['liquid', 'glow', 'inner', 'potion', 'contents', 'fill'];

let toggle;
let listeners = [];
let timer = null;
let touched = new Set();               // uuids whose render order this plugin has changed
let alpha_cache = new Map();           // texture uuid -> has semi transparent pixels

const hasWord = (name, words) => {
	let lower = (name || '').toLowerCase();
	return words.some(word => lower.includes(word));
};

// ---------------------------------------------------------------- texture scan
function textureIsSemiTransparent(texture) {
	let cached = alpha_cache.get(texture.uuid);
	if (cached !== undefined) return cached;

	let result = false;
	let canvas = texture.canvas || (texture.ctx && texture.ctx.canvas);
	if (canvas && canvas.width && canvas.height) {
		try {
			let pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
			let words = new Uint32Array(pixels.buffer, pixels.byteOffset, pixels.byteLength >> 2);
			// RGBA bytes are read as one little-endian word, so alpha is the top byte
			for (let i = 0; i < words.length; i++) {
				let alpha = words[i] >>> 24;
				if (alpha > 0 && alpha < 250) {
					result = true;
					break;
				}
			}
		} catch (err) {
			result = false;
		}
	}
	alpha_cache.set(texture.uuid, result);
	return result;
}

function cubeUsesSemiTransparentTexture(cube) {
	for (let key in cube.faces) {
		let face = cube.faces[key];
		if (face.texture === null || face.texture === undefined) continue;
		let texture = face.getTexture();
		if (texture && textureIsSemiTransparent(texture)) return true;
	}
	return false;
}

// ---------------------------------------------------------------- apply
function restoreTouched() {
	for (let uuid of touched) {
		let cube = OutlinerNode.uuids[uuid];
		if (cube && cube.mesh) cube.preview_controller.updateRenderOrder(cube);
	}
	touched.clear();
}

function apply() {
	timer = null;
	restoreTouched();
	if (!toggle || !toggle.value || !Project) return;

	let cubes = Cube.all.filter(cube => cube.mesh && cube.render_order === 'default');
	if (cubes.length < 2) return;

	let shells = [];
	let others = [];
	for (let cube of cubes) {
		let inner_by_name = hasWord(cube.name, INNER_WORDS);
		let is_shell = !inner_by_name && (hasWord(cube.name, SHELL_WORDS) || cubeUsesSemiTransparentTexture(cube));
		(is_shell ? shells : others).push({cube, inner: inner_by_name});
	}
	if (!shells.length) return;

	// A shell is a (possibly rotated) box: keep its world bounds for a quick reject and its inverse
	// matrix plus local bounds for the exact test.
	let shell_data = shells.map(entry => {
		let mesh = entry.cube.mesh;
		mesh.updateWorldMatrix(true, false);
		if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
		return {
			world: new THREE.Box3().setFromObject(mesh),
			local: mesh.geometry.boundingBox,
			inverse: mesh.matrixWorld.clone().invert()
		};
	});

	let corner = new THREE.Vector3();
	let isInside = cube => {
		let mesh = cube.mesh;
		mesh.updateWorldMatrix(true, false);
		if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
		let bounds = mesh.geometry.boundingBox;
		let world = new THREE.Box3().setFromObject(mesh);
		for (let shell of shell_data) {
			if (!shell.world.containsBox(world)) continue;
			let all_inside = true;
			for (let i = 0; i < 8 && all_inside; i++) {
				corner.set(
					i & 1 ? bounds.max.x : bounds.min.x,
					i & 2 ? bounds.max.y : bounds.min.y,
					i & 4 ? bounds.max.z : bounds.min.z
				).applyMatrix4(mesh.matrixWorld).applyMatrix4(shell.inverse);
				all_inside = shell.local.distanceToPoint(corner) < 1e-4;
			}
			if (all_inside) return true;
		}
		return false;
	};

	for (let entry of others) {
		if (entry.inner || isInside(entry.cube)) setOrder(entry.cube, INNER_ORDER);
	}
	for (let entry of shells) setOrder(entry.cube, SHELL_ORDER);

	if (window.Preview) Preview.markAllDirty?.();
}

function setOrder(cube, order) {
	cube.mesh.renderOrder = order;
	touched.add(cube.uuid);
}

function scheduleUpdate() {
	if (!toggle || !toggle.value) return;
	if (timer) clearTimeout(timer);
	timer = setTimeout(apply, UPDATE_DELAY);
}

// ---------------------------------------------------------------- plugin
Plugin.register('transparency_order', {
	title: 'Transparency Order',
	icon: 'visibility',
	author: 'Phone3415',
	description: 'Shows objects inside glass, liquid and other transparent cubes by fixing their draw order.',
	about: 'Blockbench draws transparent faces in creation order, which can hide objects inside glass or liquid.\n\n' +
		'This plugin draws contents before the transparent cubes around them. Transparent cubes are found from their texture ' +
		'(semi transparent pixels) or from names such as *glass*, *window* or *ice*. Cubes named *liquid*, *glow*, *inner*, ' +
		'*potion*, *contents* or *fill*, and cubes that lie inside a transparent cube, are drawn first.\n\n' +
		'Use **View > Transparency Order** to turn it on or off. Cubes with a manual render order are left alone.\n\n' +
		'## AI usage\nThis plugin was developed with an AI coding assistant (Claude). It does not use AI at runtime and has no AI-generated images.',
	tags: ['Rendering', 'Utility'],
	version: '1.0.0',
	min_version: '4.8.0',
	variant: 'both',
	onload() {
		toggle = new Toggle('transparency_order', {
			name: 'Transparency Order',
			description: 'Draw objects inside transparent cubes first so they stay visible',
			icon: 'visibility',
			category: 'view',
			default: true,
			save_on_restart: true,
			onChange(value) {
				if (value) scheduleUpdate();
				else {
					if (timer) clearTimeout(timer);
					timer = null;
					restoreTouched();
					if (window.Preview) Preview.markAllDirty?.();
				}
			}
		});
		MenuBar.addAction(toggle, 'view');

		let refresh = () => {
			alpha_cache.clear();
			scheduleUpdate();
		};
		listeners.push(
			Blockbench.on('load_project', refresh),
			Blockbench.on('select_project', refresh),
			Blockbench.on('edit_texture', refresh),
			Blockbench.on('update_view', scheduleUpdate),
			Blockbench.on('finish_edit', ({aspects}) => {
				if (aspects && (aspects.textures || aspects.bitmap)) alpha_cache.clear();
				scheduleUpdate();
			})
		);
		scheduleUpdate();
	},
	onunload() {
		listeners.forEach(listener => listener.delete());
		listeners = [];
		if (timer) clearTimeout(timer);
		timer = null;
		restoreTouched();
		alpha_cache.clear();
		toggle.delete();
	}
});

})();
