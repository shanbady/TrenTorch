import { describe, expect, it } from 'vitest';
import { curriculum } from 'virtual:curriculum/bundle';
import { seededRandom } from '../components/visualizers/seededRandom.js';
import { multiplyMatrices } from './matrix-multiplication.js';
import { mathVisualizerIds } from './math-visualizer-ids.js';
import { mathVisualizerIds as configuredVisualizerIds } from './math-visualizers.js';

const questions = curriculum.roots.flatMap((root) =>
	root.sections.flatMap((section) => section.tracks.flatMap((track) => track.questions))
);

// A visualizer is reached either by its own question id, or, when several
// topics were merged into one question, by a `data-widget` placeholder in that
// question's Theory.
const curriculumIds = new Set([
	...questions.map((question) => question.id),
	...questions.flatMap((question) =>
		Array.from(question.theoryMarkdown.matchAll(/data-widget="([^"]+)"/g), (match) => match[1])
	)
]);

describe('math visualizer registry', () => {
	it('covers the brief and every visualizer slug is a question or embedded in one', () => {
		expect(mathVisualizerIds).toHaveLength(47);
		expect(new Set(mathVisualizerIds).size).toBe(mathVisualizerIds.length);
		expect(mathVisualizerIds.filter((id) => !curriculumIds.has(id))).toEqual([]);
		expect(configuredVisualizerIds).toEqual(mathVisualizerIds);
	});

	it('produces repeatable random sequences from the same seed', () => {
		const first = seededRandom(42);
		const second = seededRandom(42);
		expect(Array.from({ length: 5 }, first)).toEqual(Array.from({ length: 5 }, second));
	});
});

describe('matrix multiplication', () => {
	const a = [
		[5, 1, 0],
		[1, 3, 1],
		[0, 1, 2]
	];
	const b = [
		[2, 0, 1],
		[1, 4, 0],
		[3, 1, 2]
	];
	const values = (left: number[][], right: number[][]) =>
		multiplyMatrices(left, right).map((row) => row.map((cell) => cell.value));

	it('multiplies rows by columns in operand order', () => {
		expect(values(a, b)).toEqual([
			[11, 4, 5],
			[8, 13, 3],
			[7, 6, 4]
		]);
		expect(values(b, a)).toEqual([
			[10, 3, 2],
			[9, 13, 4],
			[16, 8, 5]
		]);
		expect(values(a, a)).toEqual([
			[26, 8, 1],
			[8, 11, 5],
			[1, 5, 5]
		]);
	});

	it('preserves the input with identity and clears it with zero', () => {
		const identity = [
			[1, 0, 0],
			[0, 1, 0],
			[0, 0, 1]
		];
		const zero = a.map((row) => row.map(() => 0));
		expect(values(b, identity)).toEqual(b);
		expect(values(b, zero)).toEqual(zero);
	});

	it('retains signed fractional factors until after the sum', () => {
		const left = [[0.5, -2, 0], a[1], a[2]];
		const right = [
			[4, 0, 0],
			[3, 1, 0],
			[7, 0, 1]
		];
		expect(multiplyMatrices(left, right)[0][0]).toEqual({ products: [2, -6, 0], value: -4 });
	});
});
