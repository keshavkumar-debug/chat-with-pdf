
import mongoose from "mongoose";
import PDF from "../models/PDF.js";
import fs from "fs/promises";
import { extractPDFText } from "../services/pdfServices.js";
import Chunk from "../models/Chunk.js";
import { splitTextIntoChunks } from "../services/chunkService.js";

export const uploadPDF = async (req, res) => {

    try {

        if (!req.file) {
            return res.status(400).json({
                message: "Please upload a PDF file"
            });
        }

        const pdf = await PDF.create({

            user: req.user,

            originalName: req.file.originalname,

            fileName: req.file.filename,

            filePath: req.file.path,

            fileSize: req.file.size

        });

        const { filePath, ...safePdf } = pdf.toObject();

        res.status(201).json({

            message: "PDF uploaded successfully",

            pdf: safePdf

        });

    }
    catch (error) {

        if (req.file) {
            await fs.unlink(req.file.path).catch(() => {});
        }

        console.error(error);
        res.status(500).json({
            message: "Internal server error"
        });

    }

};


export const getUserPDFs = async (req, res) => {

    try {

        const pdfs = await PDF.find({
            user: req.user
        })
        .select("-extractedText -filePath")
        .sort({ createdAt: -1 });

        res.status(200).json({

            count: pdfs.length,

            pdfs

        });

    }
    catch (error) {

        console.error(error);
        res.status(500).json({
            message: "Internal server error"
        });

    }

};

export const deletePDF = async (req, res) => {

    try {

        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid PDF id"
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

        await Chunk.deleteMany({ pdf: pdf._id, user: req.user });
        await pdf.deleteOne();

        await fs.unlink(pdf.filePath).catch(error => {
            if (error.code !== "ENOENT") {
                console.error("Failed to delete PDF file:", error);
            }
        });

        res.status(200).json({
            message: "PDF deleted successfully"
        });

    }
    catch (error) {

        console.error(error);
        res.status(500).json({
            message: "Internal server error"
        });

    }
};

export const processPDF = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid PDF id"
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

        if (pdf.status === "processing") {
            return res.status(409).json({
                message: "PDF is already being processed"
            });
        }

        pdf.status = "processing";
        await pdf.save();

        const result = await extractPDFText(pdf.filePath);

        pdf.extractedText = result.text;

        pdf.totalPages = result.totalPages;

        pdf.status = "ready";

        await pdf.save();

        res.status(200).json({

            message: "PDF text extracted successfully",

            pdfId: pdf._id,

            originalName: pdf.originalName,

            totalPages: pdf.totalPages,

            extractedCharacters: pdf.extractedText.length,

            textPreview: pdf.extractedText.slice(0, 1000),

            status: pdf.status

        });

    }
    catch (error) {

        if (mongoose.Types.ObjectId.isValid(req.params.id)) {
            await PDF.findOneAndUpdate(
                {
                    _id: req.params.id,
                    user: req.user
                },
                {
                    status: "failed"
                }
            ).catch(() => {});
        }

        const isClientPdfError =
            error.message === "Invalid PDF file" ||
            error.message.startsWith("No readable text found");

        if (isClientPdfError) {
            return res.status(400).json({
                message: error.message
            });
        }

        console.error(error);
        res.status(500).json({
            message: "Internal server error"
        });

    }

};

export const createPDFChunks = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid PDF id" });
    }

    const pdf = await PDF.findOne({
      _id: id,
      user: req.user
    });

    if (!pdf) {
      return res.status(404).json({ message: "PDF not found" });
    }

    if (pdf.status !== "ready" || !pdf.extractedText) {
      return res.status(400).json({
        message: "Extract PDF text first"
      });
    }

    const chunks = splitTextIntoChunks(pdf.extractedText);

    if (!chunks.length) {
      return res.status(400).json({
        message: "No text chunks could be created"
      });
    }

    await Chunk.deleteMany({ pdf: pdf._id, user: req.user });

    const documents = chunks.map((text, index) => ({
      pdf: pdf._id,
      user: req.user,
      chunkIndex: index,
      text
    }));

    await Chunk.insertMany(documents);

    res.status(201).json({
      message: "PDF chunking completed",
      totalChunks: chunks.length,
      preview: chunks.slice(0, 2)
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
};