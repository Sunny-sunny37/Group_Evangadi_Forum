import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import styles from "./MyQuestions.module.css";

const MyQuestions = () => {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchMyQuestions = async () => {
      try {
        setLoading(true);
        setError(null);

        const token = localStorage.getItem("token");

        if (!token) {
          setError("No authentication token found. Please log in first.");
          setLoading(false);
          return;
        }

        const response = await axios.get(
          "http://localhost:3777/api/questions/user-questions",
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        setQuestions(response.data.questions || response.data || []);
      } catch (err) {
        console.error("Error fetching user questions from DB:", err);
        setError(
          err.response?.data?.msg ||
            "Failed to fetch your questions from database. Please check if you are logged in."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchMyQuestions();
  }, []);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h2>My Questions</h2>
          <p className={styles.subtitle}>
            Welcome back! Here are my questions from the database.
          </p>
        </div>
        <Link to="/" className={styles.askBtn}>
          Back to Home
        </Link>
      </div>

      <hr className={styles.divider} />

      {loading && (
        <div className={styles.statusBox}>
          <p>Loading the questions from database...</p>
        </div>
      )}

      {!loading && error && (
        <div className={`${styles.statusBox} ${styles.errorBox}`}>
          <h3>Connection / Auth Notice</h3>
          <p>{error}</p>
        </div>
      )}

      {!loading && !error && questions.length === 0 && (
        <div className={styles.statusBox}>
          <h3>You haven't asked any questions yet.</h3>
          <p>Post your first question to see it listed here!</p>
        </div>
      )}

      {!loading && !error && questions.length > 0 && (
        <div className={styles.questionList}>
          {questions.map((item) => (
            <div
              key={item.question_id || item.id}
              className={styles.questionCard}
            >
              <div className={styles.questionInfo}>
                <Link
                  to={`/question/${item.question_hash || item.id}`}
                  className={styles.questionTitle}
                >
                  {item.title}
                </Link>
                <p className={styles.questionDesc}>
                  {item.content?.length > 140
                    ? `${item.content.slice(0, 140)}...`
                    : item.content}
                </p>
                <div className={styles.meta}>
                  <span className={styles.date}>
                    Posted on{" "}
                    {item.created_at
                      ? new Date(item.created_at).toLocaleDateString()
                      : "Recent"}
                  </span>
                  <span className={styles.answersCount}>
                    {item.answer_count || 0}{" "}
                    {item.answer_count === 1 ? "Answer" : "Answers"}
                  </span>
                </div>
              </div>
              <div className={styles.actions}>
                <Link
                  to={`/question/${item.question_hash || item.id}`}
                  className={styles.viewBtn}
                >
                  View Question
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyQuestions;
