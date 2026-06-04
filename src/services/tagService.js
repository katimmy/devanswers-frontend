import axiosInstance from '../api/axiosInstance.js';
import { QUESTION_API, TAG_API } from '../config/config.js';

const CACHE_TTL_MS = 10000;
let tagsCache = {
  data: null,
  expiresAt: 0,
};
let tagsRequest = null;

const normalizeTag = (tag) => {
  if (!tag) {
    return tag;
  }

  if (typeof tag === 'string') {
    return { _id: tag, name: tag };
  }

  return {
    ...tag,
    _id: tag._id || tag.id,
  };
};

const normalizeQuestion = (question) => {
  if (!question) {
    return question;
  }

  return {
    ...question,
    _id: question._id || question.id,
    tags: Array.isArray(question.tags)
      ? question.tags.map(normalizeTag)
      : question.tags,
    answers: Array.isArray(question.answers)
      ? question.answers.map((answer) => ({
          ...answer,
          _id: answer._id || answer.id,
          author: answer.author
            ? { ...answer.author, _id: answer.author._id || answer.author.id }
            : answer.author,
        }))
      : question.answers,
    author: question.author
      ? { ...question.author, _id: question.author._id || question.author.id }
      : question.author,
  };
};

const buildTagsFromQuestions = (questions = []) => {
  const tagMap = new Map();

  questions.forEach((question) => {
    (question.tags || []).forEach((tag) => {
      const normalizedTag = typeof tag === 'string'
        ? { _id: tag, name: tag }
        : tag;

      if (!normalizedTag?.name) {
        return;
      }

      const existingTag = tagMap.get(normalizedTag._id || normalizedTag.name);
      if (existingTag) {
        existingTag.questionCount += 1;
        return;
      }

      tagMap.set(normalizedTag._id || normalizedTag.name, {
        ...normalizedTag,
        questionCount: 1,
      });
    });
  });

  return Array.from(tagMap.values());
};

export const getAllTags = async () => {
  if (tagsCache.data && Date.now() < tagsCache.expiresAt) {
    return tagsCache.data;
  }

  if (tagsRequest) {
    return tagsRequest;
  }

  try {
    tagsRequest = axiosInstance.get(TAG_API.GET_ALL).then((res) => {
      const tags = res.data.data || res.data || [];
      const normalizedTags = Array.isArray(tags) ? tags.map(normalizeTag) : [];

      tagsCache = {
        data: normalizedTags,
        expiresAt: Date.now() + CACHE_TTL_MS,
      };

      return normalizedTags;
    });

    return await tagsRequest;
  } catch (error) {
    const fallbackRes = await axiosInstance.get(QUESTION_API.GET_ALL);
    const fallbackTags = buildTagsFromQuestions(fallbackRes.data.data || fallbackRes.data || []);
    tagsCache = {
      data: fallbackTags,
      expiresAt: Date.now() + CACHE_TTL_MS,
    };
    return fallbackTags;
  } finally {
    tagsRequest = null;
  }
};

export const getQuestionsByTag = async (tagId) => {
  const res = await axiosInstance.get(TAG_API.GET_QUESTIONS_BY_TAG(tagId));
  const questions = res.data.data || res.data || [];
  return Array.isArray(questions) ? questions.map(normalizeQuestion) : [];
};
