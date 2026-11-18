import db from "../../../../db/config.js";
import crypto from "crypto";

// 1. Get questions for the logged-in user
async function getUserQuestions(req, res) {
  const userId = req.user.user_id;

  try {
    const query = `
      SELECT 
        q.question_id, 
        q.question_hash, 
        q.title, 
        q.content, 
        q.created_at,
        (SELECT COUNT(*) FROM answers a WHERE a.question_id = q.question_id) AS answer_count
      FROM questions q
      WHERE q.user_id = ?
      ORDER BY q.created_at DESC;
    `;

    const [questions] = await db.query(query, [userId]);

    return res.status(200).json({
      count: questions.length,
      questions,
    });
  } catch (error) {
    console.error("Error fetching user questions:", error);
    return res.status(500).json({
      msg:
        error.message ||
        "An unexpected error occurred while fetching your questions.",
    });
  }
}

// 2. Post / Create a new question
async function postQuestion(req, res) {
  try {
    const { title, content } = req.body;

    // Check how user_id is structured in your authMiddleware (e.g. req.user.user_id or req.user.userid)
    const userId = req.user.user_id || req.user.userid;

    if (!title || !content) {
      return res
        .status(400)
        .json({ msg: "Please provide both a title and content." });
    }

    if (title.length < 5) {
      return res
        .status(400)
        .json({ msg: "Title must be at least 5 characters long." });
    }

    if (content.length < 10) {
      return res
        .status(400)
        .json({ msg: "Content must be at least 10 characters long." });
    }

    const questionHash = crypto.randomBytes(8).toString("hex");

    const query = `
      INSERT INTO questions (question_hash, user_id, title, content) 
      VALUES (?, ?, ?, ?)
    `;

    await db.query(query, [questionHash, userId, title, content]);

    return res.status(201).json({
      msg: "Question created successfully!",
      question_hash: questionHash,
    });
  } catch (error) {
    console.error("FULL ERROR DETAILS DURING POST:", error); // This will show the exact reason in your terminal
    return res.status(500).json({
      msg:
        error.message ||
        "An unexpected error occurred while creating the question.",
    });
  }
}

// 3. Delete a question
async function deleteUserQuestion(req, res) {
  const { question_hash } = req.params;
  const userId = req.user.user_id || req.user.userid;

  try {
    const [result] = await db.query(
      "DELETE FROM questions WHERE question_hash = ? AND user_id = ?",
      [question_hash, userId]
    );

    if (result.affectedRows === 0) {
      return res
        .status(404)
        .json({ msg: "Question not found or unauthorized." });
    }

    return res.status(200).json({ msg: "Question deleted successfully." });
  } catch (error) {
    console.error("Error deleting question:", error);
    return res
      .status(500)
      .json({ msg: error.message || "Server error while deleting question." });
  }
}

export { getUserQuestions, postQuestion, deleteUserQuestion };
