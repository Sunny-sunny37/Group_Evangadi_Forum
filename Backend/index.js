import "dotenv/config";
import express from "express";
import cors from "cors";
import dbConfig from "./db/config.js";
import questionRoutes from "./src/api/question/routes/question.routes.js"; // Verify this matches your folder path

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Routes
app.use("/api/questions", questionRoutes);

app.get("/", (req, res) => {
  res.send("Evangadi Forum API is running...");
});

async function startServer() {
  try {
    const connection = await dbConfig.getConnection();
    console.log("MySQL Database connected successfully.");
    connection.release();

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to connect to the database:", error.message);
    process.exit(1);
  }
}

startServer();
