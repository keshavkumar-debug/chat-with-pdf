import mongoose from "mongoose";
import PDF from "../models/PDF.js";
import Chunk from "../models/Chunk.js";
import { generateEmbedding } from "../services/embeddingService.js";

export const generatePDFEmbeddings = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid PDF id" });
    }

    const pdf = await PDF.findOne({
      _id: req.params.id,
      user: req.user
    });

    if (!pdf) {
      return res.status(404).json({ message: "PDF not found" });
    }

    const chunks = await Chunk.find({
      pdf: pdf._id,
      user: req.user
    });

    if (!chunks.length) {
      return res.status(400).json({
        message: "Generate chunks first"
      });
    }

    for (const chunk of chunks) {
      const embedding = await generateEmbedding(chunk.text);

      chunk.embedding = embedding;
      await chunk.save();
    }

    res.status(200).json({
      message: "Embeddings generated successfully",
      totalEmbeddings: chunks.length
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};