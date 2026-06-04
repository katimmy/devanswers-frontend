import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  getAllQuestions,
  getQuestionById,
  createQuestion,
  upvoteQuestion,
  downvoteQuestion,
  createAnswerForQuestion,
} from "../services/questionService.js";
import { upvoteAnswer, downvoteAnswer } from "../services/answerService.js";

const initialState = {
  questions: [],
  currentQuestion: null,
  loading: false,
  error: null,
};

export const fetchQuestions = createAsyncThunk(
  "question/fetchQuestions",
  async (_, { rejectWithValue }) => {
    try {
      return await getAllQuestions();
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          "Failed to fetch questions",
      );
    }
  },
);

export const fetchQuestionById = createAsyncThunk(
  "question/fetchQuestionById",
  async (id, { rejectWithValue }) => {
    try {
      return await getQuestionById(id);
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          "Failed to fetch question",
      );
    }
  },
);

export const postQuestion = createAsyncThunk(
  "question/postQuestion",
  async ({ title, description, tags }, { getState, rejectWithValue }) => {
    try {
      const userInfo = getState().user.userInfo;
      const token = userInfo?.token;

      return await createQuestion(
        {
          title,
          description,
          tags,
          author: userInfo?.userId,
        },
        token,
      );
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          "Failed to post question",
      );
    }
  },
);

export const voteQuestion = createAsyncThunk(
  "question/voteQuestion",
  async ({ question, voteType }, { getState, rejectWithValue }) => {
    try {
      const token = getState().user.userInfo?.token;

      if (voteType === "upvote") {
        return await upvoteQuestion(question._id, token);
      }

      return await downvoteQuestion(question._id, token);
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          `Failed to ${voteType} question`,
      );
    }
  },
);

export const voteAnswer = createAsyncThunk(
  "question/voteAnswer",
  async ({ answer, voteType }, { getState, rejectWithValue }) => {
    try {
      const token = getState().user.userInfo?.token;

      if (voteType === "upvote") {
        return await upvoteAnswer(answer._id, token);
      }

      return await downvoteAnswer(answer._id, token);
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          `Failed to ${voteType} answer`,
      );
    }
  },
);

export const postAnswer = createAsyncThunk(
  "question/postAnswer",
  async ({ questionId, answerText }, { getState, rejectWithValue }) => {
    try {
      const userInfo = getState().user.userInfo;
      return await createAnswerForQuestion(
        questionId,
        { answerText, author: userInfo?.userId },
        userInfo?.token,
      );
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          "Failed to post answer",
      );
    }
  },
);

const questionSlice = createSlice({
  name: "question",
  initialState,
  extraReducers: (builder) => {
    builder
      .addCase(fetchQuestions.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchQuestions.fulfilled, (state, action) => {
        state.loading = false;
        state.questions = action.payload;
      })
      .addCase(fetchQuestions.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error.message;
      })
      .addCase(fetchQuestionById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchQuestionById.fulfilled, (state, action) => {
        state.loading = false;
        state.currentQuestion = action.payload;
      })
      .addCase(fetchQuestionById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error.message;
      })
      .addCase(postQuestion.pending, (state) => {
        state.loading = true;
      })
      .addCase(postQuestion.fulfilled, (state, action) => {
        state.loading = false;
        state.questions.push(action.payload);
        state.currentQuestion = action.payload;
      })
      .addCase(postQuestion.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error.message;
      });
    builder
      .addCase(voteQuestion.pending, (state) => {
        state.error = null;
      })
      .addCase(voteQuestion.fulfilled, (state, action) => {
        const targetQuestionId = action.meta.arg.question._id;
        state.questions = state.questions.map((question) => {
          if (question._id !== targetQuestionId) {
            return question;
          }

          return {
            ...question,
            upvotes: action.payload.upvotes ?? question.upvotes,
            downvotes: action.payload.downvotes ?? question.downvotes,
            voteCount: action.payload.voteCount ?? question.voteCount,
          };
        });

        if (state.currentQuestion?._id === targetQuestionId) {
          state.currentQuestion.upvotes =
            action.payload.upvotes ?? state.currentQuestion.upvotes;
          state.currentQuestion.downvotes =
            action.payload.downvotes ?? state.currentQuestion.downvotes;
          state.currentQuestion.voteCount =
            action.payload.voteCount ?? state.currentQuestion.voteCount;
        }
      })
      .addCase(voteQuestion.rejected, (state, action) => {
        state.error = action.payload || action.error.message;
      })
      .addCase(voteAnswer.pending, (state) => {
        state.error = null;
      })
      .addCase(voteAnswer.fulfilled, (state, action) => {
        const targetAnswerId = action.meta.arg.answer._id;

        if (state.currentQuestion?.answers) {
          const answerIndex = state.currentQuestion.answers.findIndex(
            (answer) => answer._id === targetAnswerId,
          );

          if (answerIndex !== -1) {
            state.currentQuestion.answers[answerIndex] = {
              ...state.currentQuestion.answers[answerIndex],
              upvotes:
                action.payload.upvotes ??
                state.currentQuestion.answers[answerIndex].upvotes,
              downvotes:
                action.payload.downvotes ??
                state.currentQuestion.answers[answerIndex].downvotes,
              voteCount:
                action.payload.voteCount ??
                state.currentQuestion.answers[answerIndex].voteCount,
            };
          }
        }
      })
      .addCase(voteAnswer.rejected, (state, action) => {
        state.error = action.payload || action.error.message;
      })
      .addCase(postAnswer.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(postAnswer.fulfilled, (state, action) => {
        state.loading = false;

        if (state.currentQuestion) {
          if (!Array.isArray(state.currentQuestion.answers)) {
            state.currentQuestion.answers = [];
          }

          state.currentQuestion.answers.push(action.payload);
          state.currentQuestion.answerCount =
            (state.currentQuestion.answerCount || 0) + 1;
        }
      })
      .addCase(postAnswer.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error.message;
      });
  },
});

export default questionSlice.reducer;
