import { createActionButton } from '../components/visualizers/ActionButton.js';
import { createSlider } from '../components/visualizers/Slider.js';
import { createStatsPanel } from '../components/visualizers/StatsPanel.js';

const initialA = [
	[5, 1, 0],
	[1, 3, 1],
	[0, 1, 2]
];
const initialB = [
	[2, 0, 1],
	[1, 4, 0],
	[3, 1, 2]
];

/**
 * Compute each cell and its three terms for the widget's two 3×3 inputs.
 * @param {number[][]} a
 * @param {number[][]} b
 */
export function multiplyMatrices(a, b) {
	return a.map((row) =>
		b[0].map((_, j) => {
			const products = row.map((value, k) => value * b[k][j]);
			return { products, value: products.reduce((sum, product) => sum + product, 0) };
		})
	);
}

/** @param {number} value */
function format(value) {
	return String(Number(value.toPrecision(12)));
}

/** @param {string} name */
function matrixGrid(name) {
	const group = document.createElement('div');
	group.setAttribute('role', 'group');
	group.setAttribute('aria-label', `Matrix ${name}`);
	const label = document.createElement('b');
	const grid = document.createElement('div');
	grid.className = 'viz-matrix-controls';
	group.append(label, grid);
	return { group, label, grid };
}

/** @param {string} name @param {number[][]} defaults */
function operand(name, defaults) {
	const matrix = matrixGrid(name);
	const inputs = defaults.map((row, i) =>
		row.map((value, j) => {
			const input = document.createElement('input');
			input.type = 'number';
			input.step = 'any';
			input.defaultValue = String(value);
			input.setAttribute('aria-label', `Matrix ${name} row ${i + 1} column ${j + 1}`);
			matrix.grid.append(input);
			return input;
		})
	);
	return {
		...matrix,
		inputs,
		values: () => inputs.map((row) => row.map((input) => Number(input.value) || 0))
	};
}

/** @param {HTMLElement} stage @param {HTMLElement} controls */
export function setupMatrixMultiplication(stage, controls) {
	const a = operand('A', initialA);
	const b = operand('B', initialB);
	const c = matrixGrid('C');
	c.label.textContent = 'C · result';
	const cells = Array.from({ length: 9 }, () => document.createElement('span'));
	c.grid.append(...cells);
	stage.append(a.group, '×', b.group, '=', c.group);

	const slider = createSlider({ label: 'Step', min: 1, max: 9, value: 1 });
	const next = createActionButton('Next step', { primary: true });
	const reset = createActionButton('Reset');
	const buttons = document.createElement('div');
	buttons.className = 'btnrow';
	buttons.append(next, reset);
	const stats = createStatsPanel();
	stats.element.setAttribute('aria-live', 'polite');
	controls.append(slider.element, buttons, stats.element);

	// The range is the single source of truth for the one-based step.
	function update() {
		const step = slider.input.valueAsNumber;
		const row = Math.floor((step - 1) / 3);
		const column = (step - 1) % 3;
		next.disabled = step === 9;
		a.label.textContent = `A · row ${row + 1}`;
		b.label.textContent = `B · column ${column + 1}`;
		const left = a.values();
		const right = b.values();
		const result = multiplyMatrices(left, right);
		cells.forEach((cell, index) => {
			const i = Math.floor(index / 3);
			const j = index % 3;
			a.inputs[i][j].toggleAttribute('data-active', i === row);
			b.inputs[i][j].toggleAttribute('data-active', j === column);
			cell.toggleAttribute('data-active', index === step - 1);
			cell.textContent = format(result[i][j].value);
		});
		const { products, value } = result[row][column];
		const factors = left[row].map((x, k) => `(${format(x)} × ${format(right[k][column])})`);
		stats.update([
			{ label: `Step ${step} of 9`, value: `C[${row + 1}, ${column + 1}]` },
			{
				label: 'Dot product',
				value: `${factors.join(' + ')} = ${products.map(format).join(' + ')} = ${format(value)}`
			}
		]);
	}

	function advance() {
		slider.input.stepUp();
		slider.update();
		update();
	}
	function restore() {
		for (const input of [...a.inputs.flat(), ...b.inputs.flat()]) input.value = input.defaultValue;
		slider.input.value = '1';
		slider.update();
		update();
	}

	stage.addEventListener('input', update);
	slider.input.addEventListener('input', update);
	next.addEventListener('click', advance);
	reset.addEventListener('click', restore);
	update();
	return () => {
		stage.removeEventListener('input', update);
		slider.input.removeEventListener('input', update);
		slider.input.removeEventListener('input', slider.update);
		next.removeEventListener('click', advance);
		reset.removeEventListener('click', restore);
	};
}
