
import Groq from "groq-sdk";
import dotenv from "dotenv";
dotenv.config();

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export async function callLLM(messages) {
  try {

    const response = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
      temperature: 0,
      messages: messages
    });
    const assistantMessage = response.choices[0]?.message;

    return assistantMessage;
  } catch (error) {
    console.log("Error while calling LLM", error.message)
    new Error("Error while calling LLM", error.message)
   }

}
