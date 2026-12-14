import mongoose from "mongoose";

const chatSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  pdf: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "PDF",
    required: true
  },
  messages: [
    {
      role: {
        type: String,
        enum: ["user", "assistant"],
        required: true
      },
      content: {
        type: String,
        required: true
      }
    }
  ]
}, { timestamps: true });

const Chat = mongoose.model("Chat", chatSchema);

export default Chat;