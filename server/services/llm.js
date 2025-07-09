import dotenv from "dotenv";
dotenv.config();

import { ChatOpenAI } from "@langchain/openai";
const vectorStoreId = process.env.OPENAI_VECTOR_STORE_ID;

// ✅ OpenAI Configuration
if (!process.env.OPENAI_API_KEY) {
  throw new Error('OpenAI API key is not configured. Please check your .env file.');
}

// Initialize LLM generic model
export const basicModel = new ChatOpenAI({
  modelName: "gpt-4",  // Using GPT-4 model
  temperature: 0.7,
  maxTokens: 4096,
  streaming: true,
  openAIApiKey: process.env.OPENAI_API_KEY,
  configuration: {
    baseOptions: {
      timeout: 120000,
      retry: true,
      retries: 5,
      backoff: {
        initial: 1000,
        maximum: 10000,
        factor: 2
      }
    }
  }
});

// Initialize LLM model with file search capability
export const fileSearchModel = new ChatOpenAI({
  modelName: "gpt-4.1",  // Using GPT-4 model
  temperature: 0.7,
  maxTokens: 4096,
  streaming: false,
  openAIApiKey: process.env.OPENAI_API_KEY,
  configuration: {
    baseOptions: {
      timeout: 120000,
      retry: true,
      retries: 5,
      backoff: {
        initial: 1000,
        maximum: 10000,
        factor: 2
      }
    }
  }
}).bindTools([
  { type: "file_search", vector_store_ids: [vectorStoreId] },
]);

