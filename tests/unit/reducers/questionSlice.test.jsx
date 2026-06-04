import { describe, expect, it } from 'vitest';

import questionReducer, {
	fetchQuestions,
	postQuestion,
} from '../../../src/reducers/questionSlice.js';
import { mockQuestions } from '../../mocks/mockData.js';

describe('questionSlice reducer', () => {
	it('returns the initial state', () => {
		expect(questionReducer(undefined, { type: '@@INIT' })).toEqual({
			questions: [],
			currentQuestion: null,
			loading: false,
			error: null,
		});
	});

	it('handles fetchQuestions.pending', () => {
		const state = questionReducer(
			undefined,
			fetchQuestions.pending('request-1'),
		);

		expect(state).toEqual({
			questions: [],
			currentQuestion: null,
			loading: true,
			error: null,
		});
	});

	it('handles fetchQuestions.fulfilled', () => {
		const pendingState = questionReducer(
			undefined,
			fetchQuestions.pending('request-1'),
		);

		const state = questionReducer(
			pendingState,
			fetchQuestions.fulfilled(mockQuestions, 'request-1'),
		);

		expect(state.loading).toBe(false);
		expect(state.error).toBeNull();
		expect(state.questions).toEqual(mockQuestions);
		expect(state.currentQuestion).toBeNull();
	});

	it('handles fetchQuestions.rejected', () => {
		const pendingState = questionReducer(
			undefined,
			fetchQuestions.pending('request-1'),
		);

		const state = questionReducer(
			pendingState,
			fetchQuestions.rejected(new Error('Request failed'), 'request-1', undefined, 'Failed to fetch questions'),
		);

		expect(state.loading).toBe(false);
		expect(state.error).toBe('Failed to fetch questions');
	});

	it('handles postQuestion.pending', () => {
		const state = questionReducer(
			undefined,
			postQuestion.pending('request-2', {
				title: 'New title',
				description: 'New description',
				tags: 'react',
			}),
		);

		expect(state.loading).toBe(true);
		expect(state.error).toBeNull();
	});

	it('handles postQuestion.fulfilled', () => {
		const newQuestion = {
			_id: 'question-99',
			title: 'New title',
			description: 'New description',
			tags: ['react'],
			author: { _id: 'user-1', name: 'Alice Johnson' },
			answers: [],
			answerCount: 0,
			voteCount: 0,
			upvotes: [],
			downvotes: [],
			createdAt: '2026-06-04T10:00:00.000Z',
		};

		const pendingState = questionReducer(
			undefined,
			postQuestion.pending('request-2', {
				title: 'New title',
				description: 'New description',
				tags: 'react',
			}),
		);

		const state = questionReducer(
			pendingState,
			postQuestion.fulfilled(newQuestion, 'request-2', {
				title: 'New title',
				description: 'New description',
				tags: 'react',
			}),
		);

		expect(state.loading).toBe(false);
		expect(state.questions).toEqual([newQuestion]);
		expect(state.currentQuestion).toEqual(newQuestion);
	});

	it('handles postQuestion.rejected', () => {
		const pendingState = questionReducer(
			undefined,
			postQuestion.pending('request-2', {
				title: 'New title',
				description: 'New description',
				tags: 'react',
			}),
		);

		const state = questionReducer(
			pendingState,
			postQuestion.rejected(new Error('Request failed'), 'request-2', {
				title: 'New title',
				description: 'New description',
				tags: 'react',
			}, 'Failed to post question'),
		);

		expect(state.loading).toBe(false);
		expect(state.error).toBe('Failed to post question');
	});
});