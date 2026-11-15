import { query, param, body } from 'express-validator';
import { validationErrorHandler } from '../../../middleware/validation-handler.js';

export const LIST_QUESTIONS_MAX_LIMIT = 50;
export const KEYWORD_MAX_LENGTH = 200;

// Constants for T-18 Answer Fit Evaluation
export const QUESTION_HASH_LENGTH = 16;
export const MIN_ANSWER_FIT_LENGTH = 20;

/**
 * Validation for GET /api/questions
 *
 * Query params (all optional):
 *  - q     : keyword to search in title and content
 *  - mine  : "true" | "false" — only questions posted by the logged-in user
 *  - page  : positive integer (default 1)
 *  - limit : 1..LIST_QUESTIONS_MAX_LIMIT (default 20)
 *
 * Note: we only *validate* here. Values are normalized in the controller,
 * because Express 5 re-parses `req.query` on every access, so sanitizers
 * that try to overwrite `req.query` values would be lost.
 */
export const listQuestionsValidation = [
  query('q')
    .optional()
    .isString()
    .withMessage('Search keyword must be a string')
    .isLength({ max: KEYWORD_MAX_LENGTH })
    .withMessage(
      `Search keyword must be at most ${KEYWORD_MAX_LENGTH} characters long`,
    ),
  query('mine')
    .optional()
    .isIn(['true', 'false'])
    .withMessage('mine must be either "true" or "false"'),
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: LIST_QUESTIONS_MAX_LIMIT })
    .withMessage(
      `limit must be an integer between 1 and ${LIST_QUESTIONS_MAX_LIMIT}`,
    ),

  validationErrorHandler,
];

/**
 * Validation Middleware for Task T-18: AI Answer Fit Evaluation
 * Endpoint: POST /api/questions/:questionHash/answer-fit
 *
 * Connection to other files and folders in the project:
 * - Route Connection: Used in `Backend/src/api/question/routes/question.routes.js`
 *   to intercept incoming requests before reaching the controller.
 * - Error Handling Connection: Relies on `validationErrorHandler` from
 *   `Backend/src/middleware/validation-handler.js`, which inspects express-validator's
 *   `validationResult(req)` and throws a `BadRequestError` (400) if any validation fails.
 *   This error is then processed by `Backend/src/middleware/error-handler.js`.
 * - Database Schema Connection: Matches the database schema in `Backend/db/schema.sql`
 *   where `questions.question_hash` is defined as `CHAR(16) NOT NULL UNIQUE`.
 * - Controller Connection: Once validation passes, the request proceeds to
 *   `assessAnswerAgainstQuestionController` in `Backend/src/api/question/controller/question.controller.js`.
 *
 * Validations performed:
 * 1. Path parameter `questionHash`:
 *    - Must not be empty.
 *    - Must be a valid 16-character hexadecimal string matching `^[a-fA-F0-9]{16}$`.
 * 2. Request body `answerText` (or alias `answerContent`):
 *    - Must be provided and must be a string.
 *    - Must have at least 20 non-whitespace characters as required by the T-18 task specification.
 */
export const assessAnswerAgainstQuestionValidation = [
  // 1. Path parameter validation: :questionHash
  param('questionHash')
    .trim()
    .notEmpty()
    .withMessage('questionHash parameter is required in the URL path')
    .isHexadecimal()
    .withMessage('questionHash must be a valid hexadecimal string')
    .isLength({ min: QUESTION_HASH_LENGTH, max: QUESTION_HASH_LENGTH })
    .withMessage(
      `questionHash must be exactly ${QUESTION_HASH_LENGTH} characters long`,
    ),

  // 2. Request body validation: answerText (with support for answerContent alias)
  body('answerText')
    .optional()
    .isString()
    .withMessage('answerText must be a string')
    .trim()
    .isLength({ min: MIN_ANSWER_FIT_LENGTH })
    .withMessage(
      `answerText must be at least ${MIN_ANSWER_FIT_LENGTH} characters long`,
    ),

  body('answerContent')
    .optional()
    .isString()
    .withMessage('answerContent must be a string')
    .trim()
    .isLength({ min: MIN_ANSWER_FIT_LENGTH })
    .withMessage(
      `answerContent must be at least ${MIN_ANSWER_FIT_LENGTH} characters long`,
    ),

  // Custom validator to ensure that at least one of answerText or answerContent is supplied and valid
  body().custom(reqBody => {
    const rawAnswer = reqBody?.answerText ?? reqBody?.answerContent;
    if (
      rawAnswer === undefined ||
      rawAnswer === null ||
      typeof rawAnswer !== 'string' ||
      rawAnswer.trim().length < MIN_ANSWER_FIT_LENGTH
    ) {
      throw new Error(
        `answerText is required and must be at least ${MIN_ANSWER_FIT_LENGTH} characters long`,
      );
    }
    return true;
  }),

  // End of chain: validate and forward error if any rule failed
  validationErrorHandler,
];
