import mongoose from "mongoose";

const connectDB = async () => {
  try {
    console.log("Attempting to connect to MongoDB Atlas...");
    console.log(
      "Connection string:",
      process.env.MONGO_URI ? "✓ Found" : "✗ Missing"
    );

    // Connection with proper timeout settings for Atlas
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 30000, // 30 seconds timeout
      socketTimeoutMS: 45000, // 45 seconds socket timeout
    });
    console.log("MongoDB Atlas connected successfully ✓");

    // Handle connection events
    mongoose.connection.on("error", (err) => {
      console.error("MongoDB connection error:", err);
    });

    mongoose.connection.on("disconnected", () => {
      console.warn("MongoDB disconnected");
    });

    mongoose.connection.on("reconnected", () => {
      console.log("MongoDB reconnected");
    });
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);

    // Don't exit process, let the app run and show better error messages
    setTimeout(() => {
      console.log("Retrying MongoDB connection in 5 seconds...");
      connectDB();
    }, 5000);
  }
};

export default connectDB;
