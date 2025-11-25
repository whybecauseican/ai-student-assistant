/**
 * Cost calculation utilities for OpenAI API usage
 * Based on OpenAI pricing as of 2024-2025
 */

// Model pricing per 1M tokens (input/output)
const MODEL_PRICING = {
  'gpt-4o-mini': {
    input: 0.15,  // $0.15 per 1M input tokens
    output: 0.60, // $0.60 per 1M output tokens
  },
  'gpt-3.5-turbo': {
    input: 0.50,  // $0.50 per 1M input tokens
    output: 1.50, // $1.50 per 1M output tokens
  },
  // Rule-based responses have no cost
  'rule_based': {
    input: 0,
    output: 0,
  },
};

/**
 * Calculate the cost of an API call based on model and token usage
 * @param {string} modelId - Model ID (e.g., 'basic_with_tools', 'basic_no_tools', 'rule_based')
 * @param {object} tokenUsage - Token usage object with prompt_tokens, completion_tokens, total_tokens
 * @returns {number} - Cost in USD
 */
export const calculateCost = (modelId, tokenUsage) => {
  if (!tokenUsage || !tokenUsage.total_tokens) {
    return 0;
  }

  // Map model IDs to actual model names for pricing lookup
  let modelName = null;
  if (modelId === 'basic_with_tools') {
    modelName = 'gpt-4o-mini';
  } else if (modelId === 'basic_no_tools') {
    modelName = 'gpt-4o-mini';
  } else if (modelId === 'rule_based') {
    return 0; // Rule-based responses are free
  } else {
    // Default to gpt-4o-mini pricing if unknown model
    console.warn(`⚠️ Unknown model ID: ${modelId}, using gpt-4o-mini pricing`);
    modelName = 'gpt-4o-mini';
  }

  const pricing = MODEL_PRICING[modelName];
  if (!pricing) {
    console.warn(`⚠️ No pricing found for model: ${modelName}, returning 0 cost`);
    return 0;
  }

  const inputTokens = tokenUsage.prompt_tokens || 0;
  const outputTokens = tokenUsage.completion_tokens || 0;

  // Calculate cost: (tokens / 1M) * price per 1M tokens
  const inputCost = (inputTokens / 1000000) * pricing.input;
  const outputCost = (outputTokens / 1000000) * pricing.output;

  const totalCost = inputCost + outputCost;

  return Math.round(totalCost * 100000) / 100000; // Round to 5 decimal places for precision
};

/**
 * Format cost for display
 * @param {number} cost - Cost in USD
 * @returns {string} - Formatted cost string (e.g., "$0.00123")
 */
export const formatCost = (cost) => {
  return `$${cost.toFixed(5)}`;
};

/**
 * Calculate approximate token limit from spending limit
 * Uses average cost per token for gpt-4o-mini (conservative estimate using output pricing)
 * @param {number} spendingLimit - Spending limit in USD (e.g., 5.0)
 * @returns {number} - Approximate token limit
 */
export const calculateTokenLimit = (spendingLimit) => {
  if (!spendingLimit || spendingLimit <= 0) {
    return 0;
  }
  
  // Use output pricing (0.60 per 1M tokens) as conservative estimate
  // This gives a lower token limit but safer for budget management
  const costPerMillionTokens = 0.60; // $0.60 per 1M tokens (output pricing)
  const tokenLimit = (spendingLimit / costPerMillionTokens) * 1000000;
  
  return Math.floor(tokenLimit); // Round down to whole tokens
};

