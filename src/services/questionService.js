import axiosInstance from "../api/axiosInstance.js";
import { QUESTION_API } from "../config/config.js";

const CACHE_TTL_MS = 10000;
let questionsCache = {
	data: null,
	expiresAt: 0,
};
let questionsRequest = null;

const normalizeTag = (tag) => {
	if (!tag) {
		return tag;
	}

	if (typeof tag === "string") {
		return { _id: tag, name: tag };
	}

	return {
		...tag,
		_id: tag._id || tag.id,
	};
};

const normalizeAnswer = (answer) => {
	if (!answer) {
		return answer;
	}

	const normalizedAnswer = {
		...answer,
		_id: answer._id || answer.id,
	};

	if ("author" in answer) {
		normalizedAnswer.author = answer.author
			? { ...answer.author, _id: answer.author._id || answer.author.id }
			: answer.author;
	}

	return normalizedAnswer;
};

const normalizeQuestion = (question) => {
	if (!question) {
		return question;
	}

	const normalizedQuestion = {
		...question,
		_id: question._id || question.id,
	};

	if ("tags" in question) {
		normalizedQuestion.tags = Array.isArray(question.tags)
			? question.tags.map(normalizeTag)
			: question.tags;
	}

	if ("answers" in question) {
		normalizedQuestion.answers = Array.isArray(question.answers)
			? question.answers.map(normalizeAnswer)
			: question.answers;
	}

	if ("author" in question) {
		normalizedQuestion.author = question.author
			? { ...question.author, _id: question.author._id || question.author.id }
			: question.author;
	}

	return normalizedQuestion;
};

export const getAllQuestions = async () => {
	if (questionsCache.data && Date.now() < questionsCache.expiresAt) {
		return questionsCache.data;
	}

	if (questionsRequest) {
		return questionsRequest;
	}

	questionsRequest = axiosInstance
		.get(QUESTION_API.GET_ALL)
		.then((res) => {
			const questions = res.data.data || res.data || [];
			const normalizedQuestions = Array.isArray(questions)
				? questions.map(normalizeQuestion)
				: [];

			questionsCache = {
				data: normalizedQuestions,
				expiresAt: Date.now() + CACHE_TTL_MS,
			};

			return normalizedQuestions;
		})
		.finally(() => {
			questionsRequest = null;
		});

	return questionsRequest;
};

export const getQuestionById = async (id) => {
	const res = await axiosInstance.get(QUESTION_API.GET_BY_ID(id));
	return normalizeQuestion(res.data.data || res.data);
};

export const createQuestion = async (questionData, token) => {
	const res = await axiosInstance.post(QUESTION_API.CREATE, questionData, {
		headers: { Authorization: `Bearer ${token}` },
	});
	questionsCache = { data: null, expiresAt: 0 };
	return normalizeQuestion(res.data.data);
};

export const upvoteQuestion = async (questionId, token) => {
	const res = await axiosInstance.post(
		QUESTION_API.UPVOTE(questionId),
		{},
		{ headers: { Authorization: `Bearer ${token}` } },
	);
	return normalizeQuestion(res.data.data);
};

export const downvoteQuestion = async (questionId, token) => {
	const res = await axiosInstance.post(
		QUESTION_API.DOWNVOTE(questionId),
		{},
		{ headers: { Authorization: `Bearer ${token}` } },
	);
	return normalizeQuestion(res.data.data);
};

export const createAnswerForQuestion = async (questionId, answerData, token) => {
	const payload =
		typeof answerData === "string"
			? { answerText: answerData }
			: answerData;

	const res = await axiosInstance.post(
		QUESTION_API.CREATE_ANSWER_FOR_QUESTION(questionId),
		payload,
		{ headers: { Authorization: `Bearer ${token}` } },
	);
	questionsCache = { data: null, expiresAt: 0 };
	return normalizeAnswer(res.data.data);
};