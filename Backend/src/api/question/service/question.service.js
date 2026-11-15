import crypto from "crypto";
import { safeExecute } from "../../../../db/config.js";
import { BadRequestError } from "../../../utils/errors/index.js";
import {
  generateQuestionEmbedding,
  normalizeQuestionText,
  storeQuestionVector,
} from "./vector.service.js";

const generateQuestionHash = () => {
  return crypto.randomBytes(16).toString("hex");
};

/**
 * Performs semantic search on questions using vector similarity.
 *
 * @param {Object} payload - Question data containing userId, title, and content
 * @param {string} payload.userId - ID of the user creating the question
 * @param {string} payload.title - Title of the question
 * @param {string} payload.content - Content of the question
 * @returns {Promise<Object>} Object containing similar questions and search metadata
 */
export const createQuestionWithVectorService = async (Payload) => {
  const { userId, title, content } = Payload;
  const insertQuestionSql = `
      INSERT INTO questions (question_hash, user_id, title, content)
      VALUES (?, ?, ?, ?);
    `;

  const questionHash = generateQuestionHash();

  let questionResult;

  try {
    questionResult = await safeExecute(insertQuestionSql, [
      questionHash,
      userId,
      title,
      content,
    ]);
  } catch (error) {
    if (error?.code === "ER_NO_REFERENCED_ENTRY") {
      throw new BadRequestError("User does not exist.");
    }
    throw error;
  }

  const questionId = questionResult.insertId;

  const creationResult = {
    id: questionId,
    questionHash,
    title,
    content,
    userId,
  };

  const sourceText = normalizeQuestionText({
    title: payload.title,
  });

  try {
    const embeddingResult = await generateQuestionEmbedding(sourceText, {
      questionId: creationResult.id,
    });

    // Validate embedding result before storing
    if (
      !embeddingResult ||
      !Array.isArray(embeddingResult.embedding) ||
      embeddingResult.embedding.length === 0
    ) {
      throw new Error("Invalid embedding result.");
    }

    await storeQuestionVector({
      questionId: creationResult.id,
      sourceText,
      embedding: embeddingResult.embedding,
      status: "ready",
    });
  } catch (error) {
    // throw new Error('Failed to generate embedding for the question.');
    console.error(`FAILED TO STORE VECTOR FOR QUESTION`);
    console.error(`Question ID`, creationResult.id);
    console.error(`Operation: question creation`);
    console.error(`Error: `, error);
    console.error(`=====================================`);

    await storeQuestionVector({
      questionId: creationResult.id,
      sourceText,
      embedding: [],
      status: "failed",
    }).catch((e) => console.error(`Failed to save failed status`, e));
  }
  return {
    question: creationResult,
  };
};
