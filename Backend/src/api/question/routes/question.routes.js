import express from "express";
import authMiddleware from "../../../middleware/authentication.js";
import {
  getUserQuestions,
  postQuestion,
  deleteUserQuestion,
} from "../controller/question.controller.js";

const router = express.Router();

router.get("/user-questions", authMiddleware, getUserQuestions);
router.post("/", authMiddleware, postQuestion);
router.delete("/:question_hash", authMiddleware, deleteUserQuestion);

export default router;
