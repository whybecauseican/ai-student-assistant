import { basicModelNoTools } from './llm.js';

const SUMMARY_PROMPT = `You are an AI student assistant.
Create a concise, student-friendly summary (max 200 characters, 1-2 sentences) of the user's saved chat message.
Explain the essence or takeaway (e.g., "Week focuses on mobile dev, networking, and online labs.") without restating verbatim tables.
Never invent new facts. If the message is too short, restate it cleanly. Return only the summary sentence.`;

const FALLBACK_SUMMARIES = [
  'Saved a helpful response from the assistant—open to review the full details.',
  'Quick recap stored; open this bookmark to revisit the entire answer.',
  'Summary unavailable, but the original message is saved above.',
  'Assistant response bookmarked—open it to see the full context.',
];

const generateFallbackSummary = () =>
  FALLBACK_SUMMARIES[Math.floor(Math.random() * FALLBACK_SUMMARIES.length)];

const normalizeText = (text = '') => text.replace(/\s+/g, ' ').trim();

export const summarizeTextIfPossible = async (messageText) => {
  if (!messageText || typeof messageText !== 'string') return null;
  const cleaned = normalizeText(messageText);
  if (!cleaned) return null;

  try {
    const response = await basicModelNoTools.invoke([
      { role: 'system', content: SUMMARY_PROMPT },
      { role: 'user', content: cleaned.slice(0, 4000) },
    ]);

    const summary =
      typeof response?.content === 'string'
        ? response.content.trim()
        : Array.isArray(response?.content)
        ? response.content.map((part) => part?.text || '').join('').trim()
        : null;

    if (summary) {
      const finalSummary = normalizeText(summary);
      if (finalSummary) {
        return finalSummary.length > 220 ? `${finalSummary.slice(0, 220)}…` : finalSummary;
      }
    }
  } catch (error) {
    console.warn('⚠️ Failed to summarize bookmark message:', error.message);
  }

  const fallback = cleaned.length > 220 ? `${cleaned.slice(0, 220)}…` : cleaned;
  return fallback || generateFallbackSummary();
};

