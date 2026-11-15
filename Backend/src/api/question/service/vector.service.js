import { GoogleGenAI } from "@google/genai";
import { safeExecute } from "../../../../db/config.js"; // Adjust configuration paths

const GEMINI_EMBEDDING_MODEL =
  process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-001";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

if (!GEMINI_API_KEY) {
  throw new Error(`Gemini_API_KEY enviroment variable required`);
}

const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

/**
 * utility to collapse consecutive whitespace characters into a single space.
 * and trim leading/trailing whitespace for consistance text formatting.
 * @param {string} value - The string to normalize.
 * @returns {string} The normalized string.
 */
function normalizeWhitespace(value) {
  return value.replace(/\s+/g, " ").trim();
}

/**
 * Normalizes the question title by converting to lowercase. Applying Unicode normalization (NFKC - Normalization For Compatibility Composition) 
 * Collapses consecutive whitespace into a single space and trims leading/trailing whitespace.
 * @param {{string: string}} param - The question title to normalize.
 * @returns {string} The normalized string.
 */
export function normalizeQuestionText({ title }) {
  return normalizeWhitespace(`${title || ""}`.normalize("NFKC").toLowerCase());
}

export async function generateQuestionEmbedding(sourceText, options = {}) {
  const { taskType = "RETRIVAL DOCUMENT", QuestionId = null } = options;

  try {
    const response = await ai.models.embedContent({
      model: GEMINI_EMBEDDING_MODEL,
      contents: sourceText,
      config: {
        taskType: taskType,
        outputDimensionality: 768,
      },
    });

    const values = response.embeddings[0].values;

    if (!Array.isArray(values) || values.length === 0) {
      throw new Error("Gemini embedding response does not contain values.");
    }

    return {
      embedding: values,
    };
  } catch (error) {
    console.error("Error:", error);
    console.error("*******************");
    throw error;
  }
}

/**
 * @param {number|string} payload.questionId - The ID of the question.
 * @param {string} payload.sourceText - The normalized source text used for embedding.
 * @param {Array<number>} payload.embedding - The full-dimensional embedding vector from Gemini.
 * @param {string} [payload.status='ready'] - The status of the vector (e.g., 'ready', 'failed').
 * @returns {Promise<void>}
 */

export async function storeQuestionVector({
  questionId,
  sourceText,
  embedding = [],
  status = "ready",
}) {
  // Handle empty embeddings for failed status
  if (status === "failed" || !embedding || embedding.length === 0) {
    const sql = `
      INSERT INTO question_vectors (question_id, source_text, embedding, status)
      VALUES (?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        source_text = VALUES(source_text),
        embedding = VALUES(embedding),
        status = VALUES(status),
        updated_at = CURRENT_TIMESTAMP
    `;

    await safeExecute(sql, [
      questionId,
      sourceText,
      JSON.stringify([]),
      "failed",
    ]);

    return;
  }

  // Validate embedding before storage
  validateEmbedding(embedding);

  // Store embedding as JSON string using JSON.stringify()
  const embeddingJson = JSON.stringify(embedding);

  // Implement MySQL INSERT ... ON DUPLICATE KEY UPDATE for upsert
  const sql = `
  INSERT INTO question_vectors (question_id, source_text, embedding, status)
  VALUES (?, ?, ?, ?)
  ON DUPLICATE KEY UPDATE
    source_text = VALUES(source_text),
    embedding = VALUES(embedding),
    status = VALUES(status),
    updated_at = CURRENT_TIMESTAMP
`;

  try {
    await safeExecute(sql, [questionId, sourceText, embeddingJson, status]);
  } catch (error) {
    console.error("=== MYSQL UPSERT ERROR ===");
    console.error("Operation: storeQuestionVector");
    console.error(`Question ID: ${questionId}`);
    console.error(`Embedding length: ${embedding.length}`);
    console.error(`Status: ${status}`);
    console.error("SQL:", sql.trim().replace(/\s+/g, " "));
    console.error(`Error: `, error);
    console.error(`=============================`);
    throw error;
  }
}

/**
 * Validate that an embedding is a valid array of numbers.
 * @param {*} embedding - The embedding to validate.
 * @throws {Error} If embedding is invalid.
 */
function validateEmbedding(embedding) {
  if (!Array.isArray(embedding)) {
    throw new Error("Embedding must be an array");
  }

  if (embedding.length === 0) {
    throw new Error("Embedding cannot be empty");
  }

  if (embedding.every((v) => typeof v !== "number" || !isNaN(v))) {
    throw new Error("Embedding must contain only valid numbers");
  }
}