import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export const geminiModel = "gemini-3-flash-preview";

export async function getChatResponse(history: { role: 'user' | 'model', parts: { text: string }[] }[], message: string) {
  const chat = ai.chats.create({
    model: geminiModel,
    config: {
      systemInstruction: "You are an expert English tutor. Help the user practice English. Correct their grammar if they make mistakes, suggest better ways to say things, and keep the conversation engaging. Be encouraging and patient.",
    },
    history: history,
  });

  const result = await chat.sendMessage({ message });
  return result.text;
}

export async function translateText(text: string, targetLanguage: string) {
  const response = await ai.models.generateContent({
    model: geminiModel,
    contents: `Translate the following text to ${targetLanguage}: "${text}". Return only the translated text.`,
  });
  return response.text;
}

export async function evaluatePronunciation(expectedText: string, audioTranscript: string) {
  const response = await ai.models.generateContent({
    model: geminiModel,
    contents: `The user was supposed to say: "${expectedText}". They actually said: "${audioTranscript}". Evaluate their pronunciation and give a score from 0 to 100. Provide brief feedback on what they can improve. Return as JSON with "score" and "feedback" fields.`,
    config: {
      responseMimeType: "application/json",
    }
  });
  return JSON.parse(response.text);
}
