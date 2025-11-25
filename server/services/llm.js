import dotenv from "dotenv";
dotenv.config();

import { ChatOpenAI } from "@langchain/openai";
// Support multiple vector store IDs via CSV or single var
const vectorStoreIds = (
  process.env.OPENAI_VECTOR_STORE_IDS ||
  process.env.OPENAI_VECTOR_STORE_ID ||
  ""
)
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

// ✅ OpenAI Configuration
if (!process.env.OPENAI_API_KEY) {
  throw new Error('OpenAI API key is not configured. Please check your .env file.');
}
// Ensure the vector store is configured; otherwise file search will never return results
if (vectorStoreIds.length === 0) {
  throw new Error('No vector store IDs configured. Set OPENAI_VECTOR_STORE_IDS (CSV) or OPENAI_VECTOR_STORE_ID.');
}

// console.log('🔍 Vector Store IDs configured:', vectorStoreIds);

// Initialize LLM generic model with file search capability
export const basicModel = new ChatOpenAI({
  modelName: "gpt-4o-mini",  // Using GPT-4o model
  temperature: 0.7,
  maxTokens: 4096,
  streaming: false,  // Disable streaming for file_search compatibility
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
  { type: "file_search", vector_store_ids: vectorStoreIds }
]);

// Initialize LLM model with file search capability
export const fileSearchModel = new ChatOpenAI({
  modelName: "gpt-4o-mini",  // Model that supports tool-use with file_search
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
  { type: "file_search", vector_store_ids: vectorStoreIds }
]);

// Initialize LLM model WITHOUT tools (for personal questions when student data is available)
export const basicModelNoTools = new ChatOpenAI({
  modelName: "gpt-4o-mini",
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
});

