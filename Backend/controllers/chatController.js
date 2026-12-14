import mongoose from "mongoose";
import PDF from "../models/PDF.js";
import Chunk from "../models/Chunk.js";
import Chat from "../models/Chat.js";

import { generateEmbedding } from "../services/embeddingService.js";
import { generateAnswer } from "../services/aiService.js";

export const askPDFQuestion = async (req, res) => {
    try {
    const { question } = req.body || {};
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid PDF id"
      });
    }

    if (typeof question !== "string" || !question.trim()) {
      return res.status(400).json({
        message: "Question is required"
      });
    }

    const pdf = await PDF.findOne({
      _id: id,
      user: req.user
    });

    if (!pdf) {
      return res.status(404).json({
        message: "PDF not found"
      });
    }

    // Generate question embedding
    const queryVector = await generateEmbedding(
      question,
      "RETRIEVAL_QUERY"
    );

    // Find relevant PDF chunks
    const relevantChunks = await Chunk.aggregate([
      {
        $vectorSearch: {
          index: "vector_index",
          path: "embedding",
          queryVector,
          numCandidates: 100,
          limit: 5,
          filter: {
            $and: [
              { user: { $eq: pdf.user } },
              { pdf: { $eq: pdf._id } }
            ]
          }
        }
      }
    ]);

    if (!relevantChunks.length) {
      return res.status(404).json({
        message: "No relevant PDF content found"
      });
    }

    // Combine chunks into context
    const context = relevantChunks
      .map(chunk => chunk.text)
      .join("\n\n");

    // Generate AI answer
    const answer = await generateAnswer(question, context);

    // Save conversation
    let chat = await Chat.findOne({
      user: req.user,
      pdf: pdf._id
    });

    if (!chat) {
      chat = new Chat({
        user: req.user,
        pdf: pdf._id,
        messages: []
      });
    }

    chat.messages.push(
      { role: "user", content: question },
      { role: "assistant", content: answer }
    );

    await chat.save();

    res.status(200).json({
      question,
      answer,
      chatId: chat._id
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

export const getChatHistory = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.chatId)) {
      return res.status(400).json({
        message: "Invalid chat id"
      });
    }

    const chat = await Chat.findOne({
      _id: req.params.chatId,
      user: req.user
    });

    if (!chat) {
      return res.status(404).json({
        message: "Chat not found"
      });
    }

    res.status(200).json(chat);

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};
export const getPDFChat = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid PDF id"
      });
    }

    const chat = await Chat.findOne({
      pdf: req.params.id,
      user: req.user
    });

    if (!chat) {
      return res.status(200).json({ messages: [] });
    }

    res.status(200).json({
      chatId: chat._id,
      messages: chat.messages
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};