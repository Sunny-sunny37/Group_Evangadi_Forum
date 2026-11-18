import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import MyQuestions from "./pages/MyQuestions/MyQuestions";

function App() {
  return (
    <Router>
      <div className="app">
        <Routes>
          {/* Root path displays a simple welcome or redirects straight to your task page */}
          <Route
            path="/"
            element={
              <div style={{ textAlign: "center", marginTop: "15vh" }}>
                <h1>Evangadi Forum - My Questions Task</h1>
                <p>Click below to view your questions page:</p>
                <a
                  href="/my-questions"
                  style={{
                    color: "#516cf0",
                    fontSize: "1.1rem",
                    fontWeight: "bold",
                  }}
                >
                  Go to /my-questions
                </a>
              </div>
            }
          />

          {/* Your My Questions Task Route */}
          <Route path="/my-questions" element={<MyQuestions />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/my-questions" />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
