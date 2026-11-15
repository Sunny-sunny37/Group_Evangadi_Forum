/**
 * @file geminiTextCoach.service.js
 * @description AI Text Coach and Evaluation Service using Google Gen AI SDK.
 *
 * TASK REFERENCE:
 * - Task: AI Answer Fit Evaluation (T-18)
 * - Endpoint: POST /api/questions/:questionHash/answer-fit
 * - Task Document: /ui-designs/tasks/backend/question/answer-fit.md
 *
 * ARCHITECTURAL CONNECTIONS TO OTHER PROJECT FILES & FOLDERS:
 * 1. Database Connection:
 *    - Connects to: `Backend/db/config.js` (via `safeExecute`)
 *    - Queries the `questions` table in MySQL (`Backend/db/schema.sql`) to retrieve the
 *      target question's title and content using its unique 16-character `question_hash`.
 *
 * 2. Error Handling Connection:
 *    - Connects to: `Backend/src/utils/errors/index.js`
 *    - Throws `NotFoundError` (HTTP 404) if no question matches `questionHash`.
 *    - Throws `ServiceUnavailableError` (HTTP 503) if Gemini API key is missing or
 *      the Gemini API call fails unexpectedly.
 *    - Errors bubble up to `Backend/src/middleware/error-handler.js` for unified JSON responses.
 *
 * 3. Controller Connection:
 *    - Connects to: `Backend/src/api/question/controller/question.controller.js`
 *    - `assessAnswerAgainstQuestionController` invokes `assessAnswerAgainstQuestionService`
 *      and wraps the output in `{ success: true, message: 'Answer fit assessed', data: { level, note } }`.
 *
 * 4. Route & Middleware Connection:
 *    - Route defined in: `Backend/src/api/question/routes/question.routes.js`
 *    - Validated by: `assessAnswerAgainstQuestionValidation` in `Backend/src/api/question/validations/question.validation.js`
 *    - Authenticated by: `authenticateUser` in `Backend/src/middleware/authentication.js`.
 *
 * 5. External Dependency Connection:
 *    - Connects to: `@google/genai` (Google Gen AI SDK v2.32+)
 *    - Instantiates `GoogleGenAI` using `process.env.GEMINI_API_KEY`.
 *    - Uses `process.env.GEMINI_TEXT_MODEL` (fallback: 'gemini-2.5-flash-lite').
 */

import { GoogleGenAI } from '@google/genai';
import { safeExecute } from '../../../../db/config.js';
import {
  NotFoundError,
  ServiceUnavailableError,
} from '../../../utils/errors/index.js';

/**
 * Default fallback text model for draft coaching and answer fit evaluation.
 * Configured in `.env.example` as GEMINI_TEXT_MODEL.
 */
export const DEFAULT_GEMINI_TEXT_MODEL = 'gemini-2.5-flash-lite';

/**
 * Valid fit levels permitted by the T-18 API specification.
 */
export const VALID_FIT_LEVELS = Object.freeze(['strong', 'partial', 'weak']);

/**
 * Helper to fetch a question from the MySQL database by its 16-character hex hash.
 *
 * Connects to:
 * - `Backend/db/config.js` -> `safeExecute`
 * - `Backend/db/schema.sql` -> `questions` table
 *
 * @param {string} questionHash - The 16-character unique question hash from URL params.
 * @returns {Promise<{ questionId: number, questionHash: string, title: string, content: string }>}
 * @throws {NotFoundError} If no record matches the given question hash (returns 404 to client).
 */
export const fetchQuestionByHash = async questionHash => {
  const sql = `
    SELECT
      question_id,
      question_hash,
      title,
      content
    FROM questions
    WHERE question_hash = ?
    LIMIT 1;
  `;

  // safeExecute executes a prepared statement with parameterized query to prevent SQL injection
  const rows = await safeExecute(sql, [questionHash]);

  if (!rows || rows.length === 0) {
    throw new NotFoundError(
      `Question with hash '${questionHash}' was not found.`,
    );
  }

  const row = rows[0];
  return {
    questionId: row.question_id,
    questionHash: row.question_hash,
    title: row.title,
    content: row.content,
  };
};

/**
 * Constructs a structured system prompt instructing the Gemini model to evaluate
 * how well a draft answer addresses the original question.
 *
 * Prompt engineering considerations:
 * - Establishes persona as an experienced technical forum answer reviewer.
 * - Clearly defines the criteria for "strong", "partial", and "weak" fit.
 * - Enforces strict JSON output with no surrounding commentary so that parsing is deterministic.
 *
 * @param {Object} params
 * @param {string} params.questionTitle - The title of the question being answered.
 * @param {string} params.questionContent - The body text of the question.
 * @param {string} params.answerText - The proposed draft answer written by the user.
 * @returns {string} The formatted prompt string sent to Gemini.
 */
export const buildAnswerFitPrompt = ({
  questionTitle,
  questionContent,
  answerText,
}) => {
  return `You are an expert technical code reviewer and programming forum coach for the Evangadi Forum.
Your task is to objectively evaluate how well a user's proposed draft answer addresses a specific programming question.

--- ORIGINAL QUESTION ---
Title: ${questionTitle}
Description/Code:
${questionContent}

--- DRAFT ANSWER TO EVALUATE ---
${answerText}

--- EVALUATION GUIDELINES ---
Assign one of the following fit levels:
1. "strong": The draft answer directly, accurately, and thoroughly addresses the core issue or question asked.
2. "partial": The draft answer addresses part of the question or provides relevant background, but misses critical details, lacks full explanation, or only half-solves the problem.
3. "weak": The draft answer is off-topic, unhelpful, vague, incorrect, or fails to address what was asked.

Write a constructive, polite feedback note (2-3 sentences max) explaining your assessment and providing practical tips if improvements are needed.

--- OUTPUT FORMAT ---
You MUST respond ONLY with a valid JSON object matching the following structure exactly, with NO markdown code fences and NO additional text outside the JSON:
{
  "level": "strong" | "partial" | "weak",
  "note": "Your constructive evaluation note here..."
}`;
};

/**
 * Safely parses the raw AI response text into the `{ level, note }` structure.
 *
 * Robustness features:
 * - Strips potential Markdown code fences (\`\`\`json ... \`\`\` or \`\`\` ... \`\`\`).
 * - Validates JSON parseability.
 * - Ensures `level` is normalized to lowercase and matches one of ['strong', 'partial', 'weak'].
 * - Falls back to regex extraction if JSON parse encounters minor malformations.
 *
 * @param {string} rawResponseText - Raw text output received from Gemini API.
 * @returns {{ level: 'strong' | 'partial' | 'weak', note: string }}
 * @throws {Error} If the text cannot be converted into a valid fit evaluation.
 */
export const parseGeminiAnswerFitResponse = rawResponseText => {
  if (!rawResponseText || typeof rawResponseText !== 'string') {
    throw new Error('AI service returned an empty or invalid response string.');
  }

  // 1. Strip whitespace and optional markdown code blocks if present
  let cleaned = rawResponseText.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }

  // 2. Attempt direct JSON parsing
  try {
    const parsed = JSON.parse(cleaned);
    const rawLevel = typeof parsed.level === 'string' ? parsed.level.toLowerCase().trim() : '';
    const level = VALID_FIT_LEVELS.includes(rawLevel) ? rawLevel : 'partial';

    const note =
      typeof parsed.note === 'string' && parsed.note.trim().length > 0
        ? parsed.note.trim()
        : 'Your answer has been evaluated for relevance and fit.';

    return { level, note };
  } catch (parseError) {
    // 3. Fallback: regex extraction if JSON parsing fails due to extraneous text
    const levelMatch = cleaned.match(/"level"\s*:\s*"(strong|partial|weak)"/i);
    const noteMatch = cleaned.match(/"note"\s*:\s*"([^"\\]*(?:\\.[^"\\]*)*)"/i);

    if (levelMatch && noteMatch) {
      const extractedLevel = levelMatch[1].toLowerCase().trim();
      const extractedNote = noteMatch[1].replace(/\\"/g, '"').trim();
      return {
        level: VALID_FIT_LEVELS.includes(extractedLevel) ? extractedLevel : 'partial',
        note: extractedNote,
      };
    }

    throw new Error(
      `Failed to parse AI response into structured fit evaluation: ${parseError.message}`,
    );
  }
};

/**
 * Core business service for Task T-18: Assess how well a draft answer fits a question.
 *
 * Flow of Execution:
 * 1. Fetch Question: Retrieves question title & content from MySQL DB using `fetchQuestionByHash`.
 *    Throws `NotFoundError` (404) if question is not found.
 * 2. Build Prompt: Prepares an evaluation prompt combining the question context and the draft answer.
 * 3. Invoke Gemini: Calls the Google Gen AI API using `@google/genai`.
 * 4. Parse AI Response: Extracts and validates the structured `{ level, note }` output.
 *
 * Connection to other files:
 * - Invoked by `assessAnswerAgainstQuestionController` in `Backend/src/api/question/controller/question.controller.js`.
 * - Uses `safeExecute` from `Backend/db/config.js`.
 * - Uses error classes from `Backend/src/utils/errors/index.js`.
 *
 * @param {Object} options
 * @param {string} options.questionHash - The 16-character hex hash identifying the question.
 * @param {string} options.answerText - The user's draft answer text (minimum 20 characters).
 * @param {Object} [options.aiClient] - Optional injected GoogleGenAI client (useful for testing/mocking).
 * @param {Function} [options.questionFetcher] - Optional custom question retrieval function (defaults to fetchQuestionByHash).
 * @returns {Promise<{ level: 'strong' | 'partial' | 'weak', note: string }>}
 */
export const assessAnswerAgainstQuestionService = async ({
  questionHash,
  answerText,
  aiClient = null,
  questionFetcher = fetchQuestionByHash,
}) => {
  // Step 1: Look up the question in the database. Returns 404 NotFoundError if not found.
  const question = await questionFetcher(questionHash);

  // Step 2: Build the prompt with question context and user's draft answer
  const prompt = buildAnswerFitPrompt({
    questionTitle: question.title,
    questionContent: question.content,
    answerText: answerText.trim(),
  });

  // Step 3: Configure and invoke Gemini AI
  const apiKey = process.env.GEMINI_API_KEY;
  const modelName = process.env.GEMINI_TEXT_MODEL || DEFAULT_GEMINI_TEXT_MODEL;

  // Use injected client (for testing) or instantiate standard GoogleGenAI client
  const client =
    aiClient ||
    (apiKey
      ? new GoogleGenAI({ apiKey })
      : null);

  if (!client) {
    throw new ServiceUnavailableError(
      'Gemini API key is not configured on the server. Please set GEMINI_API_KEY in .env',
    );
  }

  let rawResponseText = '';
  try {
    const response = await client.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.2, // Low temperature for consistent, objective evaluation
      },
    });

    // Extract text from the candidate response
    rawResponseText =
      response?.text ||
      response?.candidates?.[0]?.content?.parts
        ?.map(part => part.text)
        .join('') ||
      '';
  } catch (geminiError) {
    // If Gemini fails (network, quota, invalid key), wrap in ServiceUnavailableError
    throw new ServiceUnavailableError(
      `AI evaluation service failed: ${geminiError.message || 'Gemini API call error'}`,
    );
  }

  // Step 4: Parse the AI's textual JSON response into { level, note }
  const evaluationResult = parseGeminiAnswerFitResponse(rawResponseText);

  return evaluationResult;
};
