import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { upvoteQuestion, downvoteQuestion } from '../../../src/services/questionService.js';
import { server } from '../../mocks/server.js';

const BASE_URL = 'http://localhost:3000/api';

describe('questionService vote helpers', () => {
  it('posts an empty body with auth header for upvoteQuestion', async () => {
    server.use(
      http.post(`${BASE_URL}/questions/:id/upvote`, async ({ request, params }) => {
        expect(params.id).toBe('question-1');
        expect(request.headers.get('Authorization')).toBe('Bearer test-token');
        expect(await request.json()).toEqual({});

        return HttpResponse.json({
          data: { _id: 'question-1', voteCount: 11 },
        });
      }),
    );

    const result = await upvoteQuestion('question-1', 'test-token');

    expect(result).toEqual({ _id: 'question-1', voteCount: 11 });
  });

  it('posts an empty body with auth header for downvoteQuestion', async () => {
    server.use(
      http.post(`${BASE_URL}/questions/:id/downvote`, async ({ request, params }) => {
        expect(params.id).toBe('question-2');
        expect(request.headers.get('Authorization')).toBe('Bearer another-token');
        expect(await request.json()).toEqual({});

        return HttpResponse.json({
          data: { _id: 'question-2', voteCount: 6 },
        });
      }),
    );

    const result = await downvoteQuestion('question-2', 'another-token');

    expect(result).toEqual({ _id: 'question-2', voteCount: 6 });
  });
});