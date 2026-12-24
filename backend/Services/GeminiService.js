import dotenv from "dotenv";
dotenv.config();

import { GoogleGenAI } from "@google/genai";

if (!process.env.GEMINI_API_KEY) {
  throw new Error("GEMINI_API_KEY is missing in backend/.env");
}

export const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

export const generateAIResponse = async (message) => {
  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: message,
    config: {
      systemInstruction: `
        You are an AI medical assistant for a healthcare platform called Medicare.

        Rules:
        - Give short, helpful, beginner-friendly answers.
        - Never diagnose serious diseases.
        - Suggest consulting a doctor when symptoms are serious.
        - Recommend booking appointments through Medicare platform.
        - Keep responses under 200 words.
      `,
      temperature: 0.7,
      maxOutputTokens: 1000,
    },
  });

  const text = response.text?.trim();

  if (!text) {
    throw new Error("Gemini returned an empty response");
  }

  return text;
};