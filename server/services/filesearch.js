import dotenv from "dotenv";
dotenv.config();
import {fileSearchModel} from "./llm.js";

export async function getRelevantUniversityInfo(input) {
    try {
        const baseSystemPrompt = `You are a knowledgeable assistant for a university. Answer questions using the uploaded school documents (policies, schedules, procedures, announcements). If the answer is not in the files, use web browsing as a secondary option. Be clear, friendly, and professional. Use bullets or short sections when listing items. If information is missing, politely ask the user for more detail. You can also answer questions about schedules and registrar processes found in the provided data.`;

        const messages = [
            { role: "system", content: baseSystemPrompt },
            { role: "user", content: input }
        ];

        const response = await fileSearchModel.invoke(messages);

        if (typeof response.content === 'string') {
            return response.content.trim();
        }

        const blocks = Array.isArray(response.content) ? response.content : [];
        const fullText = blocks
            .filter(item => item && item.type === "text" && typeof item.text === "string")
            .map(item => item.text.trim())
            .join("\n\n");

        return fullText;
    } catch (error) {
        console.error("Error invoking model:", error);
        return '';
    }
}
