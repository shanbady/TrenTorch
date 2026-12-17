import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount } from './math-visualizers.js';
import { mathVisualizerIds } from './math-visualizer-ids.js';

const canvasContext = {
	clearRect: vi.fn(),
	fillRect: vi.fn(),
	beginPath: vi.fn(),
	moveTo: vi.fn(),
	lineTo: vi.fn(),
	stroke: vi.fn(),
	setLineDash: vi.fn(),
	fillText: vi.fn(),
	arc: vi.fn(),
	fill: vi.fn(),
	setTransform: vi.fn()
};

class TestResizeObserver {
	observe() {}
	disconnect() {}
}

describe('math visualizer mounts', () => {
	afterEach(() => {
		vi.restoreAllMocks();
		vi.unstubAllGlobals();
		document.body.replaceChildren();
	});

	it('mounts a resettable Theory widget for every brief slug and cleans it up', () => {
		vi.stubGlobal('ResizeObserver', TestResizeObserver);
		vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
			canvasContext as unknown as CanvasRenderingContext2D
		);
		vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockReturnValue({
			width: 600,
			height: 260,
			top: 0,
			right: 600,
			bottom: 260,
			left: 0,
			x: 0,
			y: 0,
			toJSON: () => ({})
		});

		for (const id of mathVisualizerIds) {
			const root = document.createElement('div');
			root.dataset.widget = id;
			document.body.append(root);
			const cleanup = mount(root);

			expect(root.querySelector('h4')?.textContent, id).toBe('Try it live');
			expect(
				Array.from(root.querySelectorAll('button.wbtn')).some(
					(button) => button.textContent === 'Reset'
				),
				id
			).toBe(true);

			cleanup();
			expect(root.childElementCount, id).toBe(0);
		}

		const seriesRoot = document.createElement('div');
		seriesRoot.dataset.widget = 'math-summation-notation';
		document.body.append(seriesRoot);
		const unmountSeries = mount(seriesRoot);
		seriesRoot.querySelector<HTMLButtonElement>('button.primary')?.click();
		expect(seriesRoot.querySelector('.readout')?.textContent).toContain('running sum1.000');
		Array.from(seriesRoot.querySelectorAll<HTMLButtonElement>('button'))
			.find((button) => button.textContent === 'Reset')
			?.click();
		expect(seriesRoot.querySelector('.readout')?.textContent).toContain('running sum0.000');
		unmountSeries();

		const samplerRoot = document.createElement('div');
		samplerRoot.dataset.widget = 'math-sampling-estimating-distribution';
		document.body.append(samplerRoot);
		const unmountSampler = mount(samplerRoot);
		samplerRoot.querySelector<HTMLButtonElement>('button.primary')?.click();
		expect(samplerRoot.querySelector('.readout')?.textContent).toContain('500');
		unmountSampler();
	});
});

describe('matrix multiplication widget', () => {
	function setup() {
		const root = document.createElement('div');
		root.dataset.widget = 'math-matrix-multiplication';
		document.body.append(root);
		const cleanup = mount(root);
		const buttons = Array.from(root.querySelectorAll('button'));
		const next = buttons.find((button) => button.textContent === 'Next step')!;
		const reset = buttons.find((button) => button.textContent === 'Reset')!;
		const slider = root.querySelector<HTMLInputElement>('[aria-label="Step"]')!;
		const inputs = (name: string) =>
			Array.from(root.querySelectorAll<HTMLInputElement>(`[aria-label="Matrix ${name}"] input`));
		const a = inputs('A');
		const b = inputs('B');
		const c = Array.from(root.querySelectorAll('[aria-label="Matrix C"] span'));
		const result = () => c.map((cell) => Number(cell.textContent));
		const readout = root.querySelector('[aria-live="polite"]')!;
		return { root, cleanup, next, reset, slider, a, b, c, result, readout };
	}

	function edit(input: HTMLInputElement, value: string) {
		input.value = value;
		input.dispatchEvent(new Event('input', { bubbles: true }));
	}

	afterEach(() => document.body.replaceChildren());

	it('navigates every output once and directly selects steps in both directions', () => {
		const { slider, next, a, b, c, readout, cleanup } = setup();
		const active = (cell: Element) => cell.hasAttribute('data-active');
		const check = (step: number) => {
			const row = Math.floor((step - 1) / 3);
			const column = (step - 1) % 3;
			expect(slider.valueAsNumber).toBe(step);
			expect(slider.parentElement?.querySelector('b')?.textContent).toBe(String(step));
			expect(readout.textContent).toContain(`Step ${step} of 9`);
			expect(readout.textContent).toContain(`C[${row + 1}, ${column + 1}]`);
			expect(a.filter(active)).toEqual(a.slice(row * 3, row * 3 + 3));
			expect(b.filter(active)).toEqual([b[column], b[column + 3], b[column + 6]]);
			expect(c.filter(active)).toEqual([c[step - 1]]);
			expect(next.disabled).toBe(step === 9);
		};
		for (let step = 1; step <= 9; step++) {
			check(step);
			next.click();
		}
		check(9);
		edit(slider, '4');
		check(4);
		next.click();
		check(5);
		edit(slider, '6');
		check(6);
		cleanup();
	});

	it('recomputes the result and dot product when either input changes', () => {
		const { slider, a, b, result, readout, cleanup } = setup();
		expect(a).toHaveLength(9);
		expect(b).toHaveLength(9);
		expect(result()).toEqual([11, 4, 5, 8, 13, 3, 7, 6, 4]);
		edit(slider, '4');
		expect(readout.textContent).toContain('(1 × 2) + (3 × 1) + (1 × 3) = 2 + 3 + 3 = 8');
		edit(b[0], '7');
		expect(a[0].value).toBe('5');
		expect(result()).toEqual([36, 4, 5, 13, 13, 3, 7, 6, 4]);
		expect(readout.textContent).toContain('(1 × 7) + (3 × 1) + (1 × 3) = 7 + 3 + 3 = 13');
		edit(a[3], '-0.005');
		expect(a[3].validity.valid).toBe(true);
		expect(b[0].value).toBe('7');
		expect(result()).toEqual([36, 4, 5, 5.965, 13, 1.995, 7, 6, 4]);
		expect(readout.textContent).toContain(
			'(-0.005 × 7) + (3 × 1) + (1 × 3) = -0.035 + 3 + 3 = 5.965'
		);
		edit(a[3], '');
		expect(result()[3]).toBe(6);
		edit(a[3], '1');
		a.forEach((input, i) => edit(b[i], input.value));
		expect(result()).toEqual([26, 8, 1, 8, 11, 5, 1, 5, 5]);
		expect(readout.textContent).toContain('(1 × 5) + (3 × 1) + (1 × 0) = 5 + 3 + 0 = 8');
		expect(slider.value).toBe('4');
		cleanup();
	});

	it('restores both operands and selection, detaches listeners and remounts fresh', () => {
		const { root, slider, next, reset, a, b, c, readout, cleanup } = setup();
		const values = () => [...a, ...b].map((input) => input.value);
		const defaults = values();
		for (const input of [...a, ...b]) edit(input, '-1');
		edit(slider, '9');
		reset.click();
		expect(values()).toEqual(defaults);
		expect(slider.value).toBe('1');
		expect(next.disabled).toBe(false);
		expect(c[0].hasAttribute('data-active')).toBe(true);
		expect(readout.textContent).toContain('C[1, 1]');
		const original = readout.textContent;
		cleanup();
		expect(root.childElementCount).toBe(0);
		edit(a[0], '10');
		edit(slider, '4');
		next.click();
		reset.click();
		expect(slider.value).toBe('4');
		expect(readout.textContent).toBe(original);
		const unmount = mount(root);
		expect(
			root.querySelector<HTMLInputElement>('[aria-label="Matrix A row 1 column 1"]')?.value
		).toBe('5');
		expect(root.querySelector('[aria-live]')?.textContent).toBe(original);
		unmount();
	});
});
