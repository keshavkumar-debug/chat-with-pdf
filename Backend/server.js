
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";
import connectDB from "./config/db.js";

import authRoutes from "./routes/authRoutes.js";
import pdfRoutes from "./routes/pdfRoutes.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, ".env") });

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/pdf", pdfRoutes);

app.get("/", (req, res) => {
    res.send("Chat With PDF Backend Running");
});

app.use((err, req, res, next) => {

    if (err instanceof multer.MulterError) {
        return res.status(400).json({
            message: err.message
        });
    }

    const statusCode = err.status || err.statusCode || 500;
    if (statusCode >= 500) {
        console.error(err);
    }

    return res.status(statusCode).json({
        message: statusCode >= 500 ? "Internal server error" : err.message
    });

});

const PORT = process.env.PORT || 5000;

const startServer = async () => {

    if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
        console.error("Missing required environment variables: MONGO_URI or JWT_SECRET");
        process.exit(1);
    }

    await connectDB();

    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });

};

startServer();
