import express from 'express';
import { authenticateUser } from '../../../middleware/authentication.js';
import {
  listQuestionsController,
  assessAnswerAgainstQuestionController,
} from '../controller/question.controller.js';
import {
  listQuestionsValidation,
  assessAnswerAgainstQuestionValidation,
} from '../validations/question.validation.js';

const router = express.Router();

// Every question route requires a logged-in user.
// Connected to: Backend/src/middleware/authentication.js
router.use(authenticateUser);

/**
 * @route GET /api/questions
 * @desc List questions (newest first) with optional keyword search and "mine" filter
 * @query q, mine, page, limit
 * @access Private
 */
router.get('/', listQuestionsValidation, listQuestionsController);

/**
 * Task T-18: AI Answer Fit Evaluation
 *
 * @route POST /api/questions/:questionHash/answer-fit
 * @desc Evaluates how strongly a user's proposed draft answer addresses the question
 *       using Google Gemini AI text coaching service.
 * @param {string} questionHash - 16-character hexadecimal hash identifying the question in the DB
 * @body {string} answerText - The draft answer to evaluate (minimum 20 characters)
 * @access Private (Requires Bearer Token)
 *
 * Connection to other files and folders in the project:
 * - Application Router: Registered in `Backend/src/api/routes.js` under `mainRouter.use('/questions', questionRoutes)`,
 *   which is itself mounted under `/api` in `Backend/index.js`. Thus, this endpoint resolves to:
 *   POST /api/questions/:questionHash/answer-fit
 * - Authentication: Protected by `authenticateUser` from `Backend/src/middleware/authentication.js`.
 * - Request Validation: Validated by `assessAnswerAgainstQuestionValidation` from
 *   `Backend/src/api/question/validations/question.validation.js`, ensuring the hash is 16-char hex
 *   and the answerText contains >= 20 characters before reaching the controller.
 * - Controller Execution: Handled by `assessAnswerAgainstQuestionController` from
 *   `Backend/src/api/question/controller/question.controller.js`.
 * - Service Logic: The controller calls `assessAnswerAgainstQuestionService` in
 *   `Backend/src/api/question/service/geminiTextCoach.service.js` which looks up the question
 *   via `Backend/db/config.js` and calls the Gemini API via `@google/genai`.
 */
router.post(
  '/:questionHash/answer-fit',
  assessAnswerAgainstQuestionValidation,
  assessAnswerAgainstQuestionController,
);

export default router;
