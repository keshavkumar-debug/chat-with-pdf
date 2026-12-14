import mongoose from "mongoose";

const chunkSchema = new mongoose.Schema({
  pdf: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "PDF",
    required: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  chunkIndex: {
    type: Number,
    required: true
  },
  text: {
    type: String,
    required: true
  },
  embedding: {
    type: [Number],
    default: []
  }
}, { timestamps: true });

chunkSchema.index({ pdf: 1, chunkIndex: 1 });

const Chunk = mongoose.model("Chunk", chunkSchema);

export default Chunk;