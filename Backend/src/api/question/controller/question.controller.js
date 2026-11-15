import { StatusCodes } from 'http-status-codes';
import {
  listQuestionsService,
  parseListQuestionsQuery,
} from '../service/question.service.js';
import { assessAnswerAgainstQuestionService } from '../service/geminiTextCoach.service.js';

/**
 * Handles GET /api/questions
 * Supports ?q=keyword, ?mine=true, ?page=1, ?limit=20
 *
 * @param {import('express').Request} req - The Express request object.
 * @param {import('express').Response} res - The Express response object.
 * @param {import('express').NextFunction} next - The Express next function.
 * @returns {Promise<void>}
 */
export const listQuestionsController = async (req, res, next) => {
  try {
    const { keyword, mine, page, limit } = parseListQuestionsQuery(req.query);

    const result = await listQuestionsService({
      keyword,
      mine,
      userId: req.user.id,
      page,
      limit,
    });

    res.status(StatusCodes.OK).json({
      success: true,
      questions: result.questions,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Handles POST /api/questions/:questionHash/answer-fit (Task T-18)
 *
 * Purpose:
 * Evaluates how strongly a draft answer addresses the question specified by `questionHash`,
 * returning an AI assessment level ('strong' | 'partial' | 'weak') and an explanatory note.
 *
 * Connection to other files and folders in the project:
 * - Route Connection: Dispatched by `Backend/src/api/question/routes/question.routes.js`
 *   via the `POST /:questionHash/answer-fit` route.
 * - Validation Connection: Runs after `assessAnswerAgainstQuestionValidation` in
 *   `Backend/src/api/question/validations/question.validation.js`, ensuring `questionHash`
 *   is a valid 16-char hex and `answerText` has at least 20 characters.
 * - Authentication Connection: Protected by `authenticateUser` middleware in
 *   `Backend/src/middleware/authentication.js`, ensuring only logged-in users can evaluate fit.
 * - Service Connection: Calls `assessAnswerAgainstQuestionService` in
 *   `Backend/src/api/question/service/geminiTextCoach.service.js`, which handles database
 *   lookup and Gemini AI API interactions.
 * - Error Handling Connection: Passes uncaught errors (such as 404 NotFoundError or 503
 *   ServiceUnavailableError) to `next(error)`, which is handled centrally by
 *   `Backend/src/middleware/error-handler.js`.
 *
 * @param {import('express').Request} req - The Express request object containing params & body.
 * @param {import('express').Response} res - The Express response object.
 * @param {import('express').NextFunction} next - The Express next function for error propagation.
 * @returns {Promise<void>}
 */
export const assessAnswerAgainstQuestionController = async (req, res, next) => {
  try {
    const { questionHash } = req.params;
    // Accept either answerText or answerContent alias
    const answerText = req.body.answerText || req.body.answerContent;

    // Delegate business logic & AI evaluation to the geminiTextCoach service
    const evaluation = await assessAnswerAgainstQuestionService({
      questionHash,
      answerText,
    });

    // Return standardized 200 OK JSON response per T-18 specification
    res.status(StatusCodes.OK).json({
      success: true,
      message: 'Answer fit assessed',
      data: {
        level: evaluation.level,
        note: evaluation.note,
      },
    });
  } catch (error) {
    // Forward any errors to the global error-handling middleware
    next(error);
  }
};
