import { GoogleGenAI } from "@google/genai";

export const generateAnswer = async (question, context) => {
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
  });

  const response = await ai.models.generateContent({
    model: "gemini-3.8-flash",
    contents: `
      You are a PDF question-answering assistant.

      Answer using only the provided PDF context.
      If the answer is not available, say so clearly.

      PDF Context:
      ${context}

      Question:
      ${question}
    `
  });

  return response.text;
};