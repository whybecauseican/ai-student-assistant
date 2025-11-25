import { fileSearchModel } from "./llm.js";
import { sanitizeStudentFacingText } from "../utils/text-utils.js";

const GENERAL_KNOWLEDGE_SYSTEM_PROMPT = `You are a knowledge assistant. Given a student's question and recent conversation, search the university knowledge base (vector search) and return only the most relevant factual information.

Respond with a brief, well-structured summary (no more than 6 sentences). If there is no relevant knowledge, respond with the exact word "NONE".

Do not mention file uploads; refer to the source as the university knowledge base.`;

export const fetchGeneralKnowledgeContext = async (question, conversationTranscript) => {
  if (!question || typeof question !== "string") return "";

  const messages = [
    { role: "system", content: GENERAL_KNOWLEDGE_SYSTEM_PROMPT },
    {
      role: "user",
      content: `Question: ${question}\nConversation context:\n${conversationTranscript || "None"}`,
    },
  ];

  try {
    const response = await fileSearchModel.invoke(messages);
    const rawContent =
      typeof response.content === "string"
        ? response.content
        : Array.isArray(response.content)
        ? response.content
            .filter((item) => item?.type === "text")
            .map((item) => item.text)
            .join("\n")
        : "";

    if (!rawContent || rawContent.trim().toUpperCase() === "NONE") {
      return "";
    }

    return sanitizeStudentFacingText(rawContent.trim());
  } catch (error) {
    return "";
  }
};

