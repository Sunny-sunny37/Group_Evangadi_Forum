import express from "express";
import cors from "cors";
import dotenv from "dotenv";
dotenv.config();

import dbConfig from "./db/config.js";
import questionRoutes from "./src/api/question/routes/question.routes.js";
import dotenv from "dotenv/config";

const app = express();

app.use(express.json());
app.use(cors());

// Mount question routes under /api/questions
app.use("/api/questions", questionRoutes);

const port = process.env.PORT || 3777;

async function startServer() {
  try {
    await dbConfig.execute("SELECT 'test'");
    console.log("Database connection established successfully.");

    app.listen(port, () => {
      console.log(`Server running on port http://localhost:${port}`);
    });
  } catch (error) {
    console.error("Database connection failed:", error.message);
  }
}

startServer();
