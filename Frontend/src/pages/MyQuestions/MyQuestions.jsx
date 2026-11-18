// import React, { useEffect, useState } from "react";
// import { Link, useNavigate } from "react-router-dom";
// import axios from "axios";
// import styles from "./MyQuestions.module.css";

// const MyQuestions = () => {
//   const [questions, setQuestions] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState(null);
//   const navigate = useNavigate();

//   useEffect(() => {
//     const fetchMyQuestions = async () => {
//       try {
//         setLoading(true);
//         setError(null);

//         const token = localStorage.getItem("token");

//         if (!token) {
//           setError("No authentication token found. Please log in first.");
//           setLoading(false);
//           return;
//         }

//         const response = await axios.get(
//           "http://localhost:3777/api/questions/user-questions",
//           {
//             headers: { Authorization: `Bearer ${token}` },
//           }
//         );

//         setQuestions(response.data.questions || response.data || []);
//       } catch (err) {
//         console.error("Error fetching user questions from DB:", err);
//         setError(
//           err.response?.data?.msg ||
//             "Failed to fetch your questions from database. Please check if you are logged in."
//         );
//       } finally {
//         setLoading(false);
//       }
//     };

//     fetchMyQuestions();
//   }, []);

//   return (
//     <div className={styles.container}>
//       <div className={styles.header}>
//         <div>
//           <h2>My Questions</h2>
//           <p className={styles.subtitle}>
//             Welcome back! Here are my questions from the database.
//           </p>
//         </div>
//         <Link to="/" className={styles.askBtn}>
//           Back to Home
//         </Link>
//       </div>

//       <hr className={styles.divider} />

//       {loading && (
//         <div className={styles.statusBox}>
//           <p>Loading the questions from database...</p>
//         </div>
//       )}

//       {!loading && error && (
//         <div className={`${styles.statusBox} ${styles.errorBox}`}>
//           <h3>Connection / Auth Notice</h3>
//           <p>{error}</p>
//         </div>
//       )}

//       {!loading && !error && questions.length === 0 && (
//         <div className={styles.statusBox}>
//           <h3>You haven't asked any questions yet.</h3>
//           <p>Post your first question to see it listed here!</p>
//         </div>
//       )}

//       {!loading && !error && questions.length > 0 && (
//         <div className={styles.questionList}>
//           {questions.map((item) => (
//             <div
//               key={item.question_id || item.id}
//               className={styles.questionCard}
//             >
//               <div className={styles.questionInfo}>
//                 <Link
//                   to={`/question/${item.question_hash || item.id}`}
//                   className={styles.questionTitle}
//                 >
//                   {item.title}
//                 </Link>
//                 <p className={styles.questionDesc}>
//                   {item.content?.length > 140
//                     ? `${item.content.slice(0, 140)}...`
//                     : item.content}
//                 </p>
//                 <div className={styles.meta}>
//                   <span className={styles.date}>
//                     Posted on{" "}
//                     {item.created_at
//                       ? new Date(item.created_at).toLocaleDateString()
//                       : "Recent"}
//                   </span>
//                   <span className={styles.answersCount}>
//                     {item.answer_count || 0}{" "}
//                     {item.answer_count === 1 ? "Answer" : "Answers"}
//                   </span>
//                 </div>
//               </div>
//               <div className={styles.actions}>
//                 <Link
//                   to={`/question/${item.question_hash || item.id}`}
//                   className={styles.viewBtn}
//                 >
//                   View Question
//                 </Link>
//               </div>
//             </div>
//           ))}
//         </div>
//       )}
//     </div>
//   );
// };

// export default MyQuestions;

import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import styles from "./MyQuestions.module.css";

function MyQuestions() {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const fetchUserQuestions = async () => {
      try {
        setLoading(true);
        setError("");

        const token = localStorage.getItem("token");
        if (!token) {
          navigate("/auth");
          return;
        }

        const response = await fetch(
          "http://localhost:5000/api/questions/user-questions",
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to load your questions.");
        }

        setQuestions(Array.isArray(data) ? data : data.questions || []);
      } catch (err) {
        setError(
          err.message || "Something went wrong while fetching questions."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchUserQuestions();
  }, [navigate]);

  if (loading) {
    return (
      <div className={styles.container}>
        <p className={styles.statusMessage}>Loading your questions...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.container}>
        <div className={styles.errorBox}>
          <p>{error}</p>
          <button
            className={styles.retryBtn}
            onClick={() => window.location.reload()}
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>My Questions</h1>
          <p className={styles.subtitle}>
            View and manage the questions you have asked in the forum.
          </p>
        </div>
        <Link to="/questions/ask" className={styles.askBtn}>
          Ask a Question
        </Link>
      </div>

      {questions.length === 0 ? (
        <div className={styles.emptyState}>
          <h3>No questions found</h3>
          <p>You haven't posted any questions yet.</p>
          <Link to="/questions/ask" className={styles.askBtn}>
            Ask Your First Question
          </Link>
        </div>
      ) : (
        <div className={styles.list}>
          {questions.map((q) => (
            <div key={q.question_id || q.id} className={styles.card}>
              <div className={styles.cardContent}>
                <Link
                  to={`/question/${q.question_id || q.id}`}
                  className={styles.questionTitle}
                >
                  {q.title}
                </Link>
                {q.description && (
                  <p className={styles.description}>{q.description}</p>
                )}
                <div className={styles.meta}>
                  {q.tag && <span className={styles.tag}>{q.tag}</span>}
                  <span>
                    {q.answer_count ?? 0}{" "}
                    {(q.answer_count ?? 0) === 1 ? "Answer" : "Answers"}
                  </span>
                  {q.created_at && (
                    <span>
                      Posted on {new Date(q.created_at).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default MyQuestions;
