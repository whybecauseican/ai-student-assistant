export const buildBookmarkKeyFromMessage = (conversationId, message = {}) => {
  if (!conversationId) return null;
  if (message.messageId) {
    return `${conversationId}:${message.messageId}`;
  }
  if (message.timestamp) {
    try {
      const ts =
        message.timestamp instanceof Date
          ? message.timestamp.getTime()
          : new Date(message.timestamp).getTime();
      if (!Number.isNaN(ts)) {
        return `${conversationId}:ts:${ts}`;
      }
    } catch (error) {
      // ignore parsing errors
    }
  }
  const text = message.text || '';
  if (text) {
    return `${conversationId}:text:${text.substring(0, 50)}`;
  }
  return `${conversationId}:index:${message.index ?? ''}`;
};

export const buildBookmarkKeyFromBookmark = (bookmark = {}) => {
  if (!bookmark.conversationId) return null;
  if (bookmark.messageId) {
    return `${bookmark.conversationId}:${bookmark.messageId}`;
  }
  if (bookmark.messageTimestamp) {
    try {
      const ts = new Date(bookmark.messageTimestamp).getTime();
      if (!Number.isNaN(ts)) {
        return `${bookmark.conversationId}:ts:${ts}`;
      }
    } catch (error) {
      // ignore
    }
  }
  if (bookmark.messageText) {
    return `${bookmark.conversationId}:text:${bookmark.messageText.substring(0, 50)}`;
  }
  return `${bookmark.conversationId}:id:${bookmark._id}`;
};

