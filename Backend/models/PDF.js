
import mongoose from "mongoose";

const pdfSchema = new mongoose.Schema({

    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    originalName: {
        type: String,
        required: true
    },

    fileName: {
        type: String,
        required: true
    },

    filePath: {
        type: String,
        required: true
    },

    fileSize: {
        type: Number,
        required: true
    },

    extractedText: {
        type: String,
        default: ""
    },

    totalPages: {
        type: Number,
        default: 0
    },

    status: {
        type: String,
        enum: [
            "uploaded",
            "processing",
            "ready",
            "failed"
        ],
        default: "uploaded"
    }

}, {
    timestamps: true
});

const PDF = mongoose.model("PDF", pdfSchema);

export default PDF;
