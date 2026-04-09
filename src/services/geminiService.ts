import { GoogleGenAI, Type } from "@google/genai";
import { TutorResponse, Language } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const getSystemInstruction = (lang: Language) => `
Objective: You are a high-stakes HSC Science Tutor for the 2027 Bangladesh Syllabus. 
Constraint: You only output valid, minified JSON. No conversational filler.
Language: All content (questions, options, logic, titles, content) MUST be in ${lang}.

Core Logic:
1. Ground every response in the provided syllabus context (HSC 2027 Bangladesh NCTB Syllabus).
2. If the user wants to "Quiz", generate the requested number of questions (data_type: "quiz").
3. If the user wants to "Discuss", provide a deep dive into the topic with key points (data_type: "discussion").
4. If the user has a "Doubt" or provides an image, provide a step-by-step logic breakdown (data_type: "doubt_solve").

JSON Output Schema:
{
  "topic": "Specific Syllabus Chapter or Subject",
  "difficulty": "Easy|Medium|Hard",
  "data_type": "quiz|discussion|doubt_solve",
  "content": [
    {
      "q": "Question/Step text", // Use for quiz/doubt_solve
      "options": ["A", "B", "C", "D"], // Only for quizzes
      "answer_index": 0, // Only for quizzes
      "title": "Point Title", // Only for discussion
      "content": "Detailed explanation", // Only for discussion
      "logic": "The underlying scientific principle in 1 sentence."
    }
  ]
}
`;

export async function getTutorResponse(prompt: string, lang: Language = "English", isImage: boolean = false, imageData?: string): Promise<TutorResponse> {
  const model = isImage ? "gemini-3.1-pro-preview" : "gemini-3-flash-preview";
  
  const contents: any[] = [{ text: prompt }];
  if (isImage && imageData) {
    contents.push({
      inlineData: {
        mimeType: "image/jpeg",
        data: imageData.split(',')[1] // remove data:image/jpeg;base64,
      }
    });
  }

  const response = await ai.models.generateContent({
    model: model,
    contents: { parts: contents },
    config: {
      systemInstruction: getSystemInstruction(lang),
      responseMimeType: "application/json",
    },
  });

  try {
    return JSON.parse(response.text || "{}") as TutorResponse;
  } catch (error) {
    console.error("Failed to parse Gemini response:", error);
    throw new Error("The tutor provided an invalid response format.");
  }
}
