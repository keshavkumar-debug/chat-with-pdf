
import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";
import { searchPDFChunks } from "../controllers/searchController.js";
import {
  askPDFQuestion,
  getPDFChat,
  getChatHistory
} from "../controllers/chatController.js";

import {
  generatePDFEmbeddings
} from "../controllers/embeddingController.js";

import {
    uploadPDF,
    getUserPDFs,
    deletePDF,
    processPDF,
    createPDFChunks
} from "../controllers/pdfController.js";

const router = express.Router();

router.post(
    "/upload",
    authMiddleware,
    upload.single("pdf"),
    uploadPDF
);

router.get("/chat/:chatId", authMiddleware, getChatHistory);
router.get("/:id/chat", authMiddleware, getPDFChat);
router.post("/:id/chat", authMiddleware, askPDFQuestion);
router.post("/:id/search", authMiddleware, searchPDFChunks);
router.post("/:id/embeddings", authMiddleware, generatePDFEmbeddings);
router.post("/:id/chunk", authMiddleware, createPDFChunks);
router.post(
    "/:id/extract",
    authMiddleware,
    processPDF
);

router.get(
    "/",
    authMiddleware,
    getUserPDFs
);

router.delete(
    "/:id",
    authMiddleware,
    deletePDF
);

export default router;
