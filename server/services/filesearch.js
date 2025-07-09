import dotenv from "dotenv";
dotenv.config();
import {fileSearchModel} from "./llm.js";

export async function getRelevantFEUInfo(input) {
    try {
        const response = await fileSearchModel.invoke([
            {
                role: "system",
                content:
                    "You are to retrieve relevant information regarding FEU. If you don't have any relevant information, say so.",
            },
            {
                role: "user",
                content: input,
            },
        ]);

        const fullText = response.content
            .filter(item => item.type === "text" && item.text)
            .map(item => item.text.trim())
            .join("\n\n");  // Optional: separate with double newline for readability
        return fullText;
    } catch (error) {
        console.error("Error invoking model:", error);
        return '';
    }
}
