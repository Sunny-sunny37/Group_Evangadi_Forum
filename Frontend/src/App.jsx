// import React from "react";
// import {
//   BrowserRouter as Router,
//   Routes,
//   Route,
//   Navigate,
// } from "react-router-dom";
// import MyQuestions from "./pages/MyQuestions/MyQuestions";

// function App() {
//   return (
//     <Router>
//       <div className="app">
//         <Routes>
//           {/* Public routes */}
//           <Route path="/" element={<Landing />} />
//           <Route path="/auth" element={<Auth />} />

//           {/* Protected routes with Layout */}
//           <Route element={<Layout />}>
//             <Route
//               path="/dashboard"
//               element={
//                 <ProtectedRoute>
//                   <Dashboard />
//                 </ProtectedRoute>
//               }
//             />
//             <Route
//               path="/questions/ask"
//               element={
//                 <ProtectedRoute>
//                   <h1>Ask a Question Page</h1>
//                 </ProtectedRoute>
//               }
//             />
//             <Route
//               path="/my-questions"
//               element={
//                 <ProtectedRoute>
//                   <h1>My Questions Page</h1>
//                 </ProtectedRoute>
//               }
//             />
//             <Route
//               path="/question/:id"
//               element={
//                 <ProtectedRoute>
//                   <h1>Question Detail Page</h1>
//                 </ProtectedRoute>
//               }
//             />
//             <Route
//               path="/rag-documents"
//               element={
//                 <ProtectedRoute>
//                   <h1>RAG Documents Page</h1>
//                 </ProtectedRoute>
//               }
//             />
//           </Route>

//           {/* Catch-all redirect */}
//           <Route path="*" element={<Navigate to="/" replace />} />
//         </Routes>
//       </div>
//     </Router>
//   );
// }

// export default App;

// // import React from "react";
// // import {
// //   BrowserRouter as Router,
// //   Routes,
// //   Route,
// //   Navigate,
// // } from "react-router-dom";

// // // Import your pages and components
// // import Auth from "./pages/Auth/Auth";
// // import Dashboard from "./pages/Dashboard/Dashboard";
// // import MyQuestions from "./pages/MyQuestions/MyQuestions";
// // import Layout from "./components/Layout/Layout";
// // import ProtectedRoute from "./components/ProtectedRoute/ProtectedRoute";

// // function App() {
// //   return (
// //     <Router>
// //       <div className="app">
// //         <Routes>
// //           {/* Public routes */}
// //           <Route path="/" element={<h1>Landing Page</h1>} />
// //           <Route path="/auth" element={<Auth />} />

// //           {/* Protected routes with Layout */}
// //           <Route element={<Layout />}>
// //             <Route
// //               path="/dashboard"
// //               element={
// //                 <ProtectedRoute>
// //                   <Dashboard />
// //                 </ProtectedRoute>
// //               }
// //             />
// //             <Route
// //               path="/questions/ask"
// //               element={
// //                 <ProtectedRoute>
// //                   <h1>Ask a Question Page</h1>
// //                 </ProtectedRoute>
// //               }
// //             />
// //             {/* Connected My Questions Page (T-21) */}
// //             <Route
// //               path="/my-questions"
// //               element={
// //                 <ProtectedRoute>
// //                   <MyQuestions />
// //                 </ProtectedRoute>
// //               }
// //             />
// //             <Route
// //               path="/question/:id"
// //               element={
// //                 <ProtectedRoute>
// //                   <h1>Question Detail Page</h1>
// //                 </ProtectedRoute>
// //               }
// //             />
// //             <Route
// //               path="/rag-documents"
// //               element={
// //                 <ProtectedRoute>
// //                   <h1>RAG Documents Page</h1>
// //                 </ProtectedRoute>
// //               }
// //             />
// //           </Route>

// //           {/* Catch-all redirect */}
// //           <Route path="*" element={<Navigate to="/" replace />} />
// //         </Routes>
// //       </div>
// //     </Router>
// //   );
// // }

// // export default App;

import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Auth from "./pages/Auth/Auth";
import Dashboard from "./pages/Dashboard/Dashboard";
import MyQuestions from "./pages/MyQuestions/MyQuestions";
import Layout from "./components/Layout/Layout";
import ProtectedRoute from "./components/ProtectedRoute/ProtectedRoute";

function App() {
  return (
    <Router>
      <div className="app">
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<h1>Landing Page</h1>} />
          <Route path="/auth" element={<Auth />} />

          {/* Protected routes with Layout */}
          <Route element={<Layout />}>
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/questions/ask"
              element={
                <ProtectedRoute>
                  <h1>Ask a Question Page</h1>
                </ProtectedRoute>
              }
            />
            {/* Your T-21 Deliverable */}
            <Route
              path="/my-questions"
              element={
                <ProtectedRoute>
                  <MyQuestions />
                </ProtectedRoute>
              }
            />
            <Route
              path="/question/:id"
              element={
                <ProtectedRoute>
                  <h1>Question Detail Page</h1>
                </ProtectedRoute>
              }
            />
            <Route
              path="/rag-documents"
              element={
                <ProtectedRoute>
                  <h1>RAG Documents Page</h1>
                </ProtectedRoute>
              }
            />
          </Route>

          {/* Catch-all redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
