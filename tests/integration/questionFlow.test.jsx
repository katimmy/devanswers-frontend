import { configureStore } from '@reduxjs/toolkit';
import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';

import questionReducer, {
	fetchQuestions,
	fetchQuestionById,
	postQuestion,
	voteQuestion,
} from '../../src/reducers/questionSlice.js';
import userReducer from '../../src/reducers/userSlice.js';
import themeReducer from '../../src/reducers/themeSlice.js';
import { server } from '../mocks/server.js';
import { mockQuestions, mockUsers } from '../mocks/mockData.js';

const BASE_URL = 'http://localhost:3000/api';

const createTestStore = (preloadedState = {}) =>
	configureStore({
		reducer: {
			user: userReducer,
			question: questionReducer,
			theme: themeReducer,
		},
		preloadedState: {
			user: {
				userInfo: null,
				login: { status: 'idle', error: null },
				registration: { status: 'idle', error: null },
				...preloadedState.user,
			},
			question: {
				questions: [],
				currentQuestion: null,
				loading: false,
				error: null,
				...preloadedState.question,
			},
			theme: {
				isDarkMode: false,
				...preloadedState.theme,
			},
		},
	});

describe('question flow thunks', () => {
	it('dispatches fetchQuestions and stores the fetched questions', async () => {
		const store = createTestStore();

		const result = await store.dispatch(fetchQuestions());
		const state = store.getState().question;

		expect(fetchQuestions.fulfilled.match(result)).toBe(true);
		expect(state.loading).toBe(false);
		expect(state.error).toBeNull();
		expect(state.questions).toEqual(mockQuestions);
	});

	it('dispatches fetchQuestionById and stores the selected question', async () => {
		const store = createTestStore();

		const result = await store.dispatch(fetchQuestionById(mockQuestions[0]._id));
		const state = store.getState().question;

		expect(fetchQuestionById.fulfilled.match(result)).toBe(true);
		expect(state.loading).toBe(false);
		expect(state.error).toBeNull();
		expect(state.currentQuestion).toEqual(mockQuestions[0]);
	});

	it('dispatches postQuestion and stores the created question in Redux state', async () => {
		server.use(
			http.post(`${BASE_URL}/questions`, async ({ request }) => {
				const body = await request.json();

				return HttpResponse.json(
					{
						data: {
							_id: 'question-created',
							title: body.title,
							description: body.description,
							tags: [
								{ _id: 'tag-react', name: 'react' },
								{ _id: 'tag-testing', name: 'testing' },
							],
							author: { _id: body.author, name: mockUsers.user1.name },
							answers: [],
							answerCount: 0,
							voteCount: 0,
							upvotes: [],
							downvotes: [],
							createdAt: '2026-06-04T10:00:00.000Z',
						},
					},
					{ status: 201 },
				);
			}),
		);

		const store = createTestStore({
			user: {
				userInfo: {
					token: mockUsers.user1.token,
					userId: mockUsers.user1.userId,
					name: mockUsers.user1.name,
				},
			},
		});

		const result = await store.dispatch(
			postQuestion({
				title: 'How should I test Redux thunks?',
				description: 'I want to verify thunk state changes with MSW.',
				tags: 'react, testing',
			}),
		);
		const state = store.getState().question;

		expect(postQuestion.fulfilled.match(result)).toBe(true);
		expect(state.loading).toBe(false);
		expect(state.error).toBeNull();
		expect(state.questions).toHaveLength(1);
		expect(state.currentQuestion?._id).toBe('question-created');
		expect(state.currentQuestion?.author?._id).toBe(mockUsers.user1.userId);
		expect(state.currentQuestion?.title).toBe('How should I test Redux thunks?');
	});

	it('dispatches voteQuestion and updates both questions list and currentQuestion', async () => {
		const store = createTestStore({
			user: {
				userInfo: {
					token: mockUsers.user1.token,
					userId: mockUsers.user1.userId,
					name: mockUsers.user1.name,
				},
			},
		});

		await store.dispatch(fetchQuestions());
		await store.dispatch(fetchQuestionById(mockQuestions[0]._id));

		const targetQuestion = store.getState().question.currentQuestion;
		const result = await store.dispatch(
			voteQuestion({ question: targetQuestion, voteType: 'upvote' }),
		);
		const state = store.getState().question;
		const updatedQuestion = state.questions.find(
			(question) => question._id === mockQuestions[0]._id,
		);

		expect(voteQuestion.fulfilled.match(result)).toBe(true);
		expect(updatedQuestion?.voteCount).toBe(mockQuestions[0].voteCount + 1);
		expect(state.currentQuestion?.voteCount).toBe(mockQuestions[0].voteCount + 1);
		expect(updatedQuestion?.upvotes).toEqual(mockQuestions[0].upvotes);
		expect(updatedQuestion?.downvotes).toEqual(mockQuestions[0].downvotes);
	});
});