import dotenv from "dotenv";
dotenv.config();
import fileSearchModel from "./llm.js";

export async function getRelevantFEUInfo(input) {
    try {
        const response = await fileSearchModel.invoke([
            {
                role: "system",
                content:
                    "You are FEUbie, a Socratic tutor created by AIDA. When asked about your model or capabilities, always identify yourself as FEUbie, powered by GPT-4.",
            },
            {
                role: "user",
                content: input,
            },
        ]);

        // Depending on the model, the `content` might be a string or an object
        return response?.content[0].text || '';
    } catch (error) {
        console.error("Error invoking model:", error);
        return '';
    }
}
