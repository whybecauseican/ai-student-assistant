import { sanitizeStudentFacingText } from "../utils/text-utils.js";

export const buildConversationTranscript = (conversation, options = {}) => {
  if (!conversation?.messages?.length) {
    return '';
  }

  const maxMessages = Number.isFinite(options.maxMessages) ? options.maxMessages : 6;
  const selectedMessages = conversation.messages.slice(-maxMessages);

  const lines = selectedMessages
    .filter((message) => message?.text)
    .map((message) => {
      const sanitized = sanitizeStudentFacingText(message.text);
      const role = message.sender === "assistant" ? "assistant" : "user";
      return `${role}: ${sanitized}`;
    });

  return lines.join("\n");
};

