import mongoose from "mongoose";
import PDF from "../models/PDF.js";
import Chunk from "../models/Chunk.js";
import { generateEmbedding } from "../services/embeddingService.js";

export const searchPDFChunks = async (req, res) => {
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

    const queryVector = await generateEmbedding(
      question,
      "RETRIEVAL_QUERY"
    );

    const results = await Chunk.aggregate([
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
      },
      {
        $project: {
          text: 1,
          chunkIndex: 1,
          score: { $meta: "vectorSearchScore" }
        }
      }
    ]);

    res.status(200).json({
      message: "Relevant chunks found",
      results
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};