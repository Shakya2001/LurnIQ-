import dotenv from "dotenv";
import express from "express";
import connectDB from "./utils/db.js";
import { seedSuperAdmin } from "./utils/seedAdmin.js";
import userRoute from "./routes/user.route.js";
import courseRoute from "./routes/course.route.js";
import mediaRoute from "./routes/media.route.js";
import chatFeedbackRoute from "./routes/chatFeedback.route.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import path from "path";

dotenv.config();

const app = express();

const PORT = process.env.PORT || 3000;

// default middleware
app.use(express.json());
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);

const _dirname = path.resolve();

// apis
app.use("/api/v1/media", mediaRoute);
app.use("/api/v1/user", userRoute);
app.use("/api/v1/course", courseRoute);
app.use("/api/v1/feedback", chatFeedbackRoute);

app.use(express.static(path.join(_dirname, "/Client/dist")));
app.get("*", (_, res) => {
  res.sendFile(path.resolve(_dirname, "Client", "dist", "index.html"));
});

app.listen(PORT, () => {
  connectDB();
  // Seed super admin after database connection
  seedSuperAdmin();
  console.log(`Server listen at port ${PORT}`);
});
