import Bookmark from '../models/bookmark.js';
import Conversation from '../models/conversation.js';
import { summarizeTextIfPossible } from '../services/summary-service.js';

const buildBookmarkSummaryFallback = (text = '') => {
  if (!text) return null;
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return null;
  if (clean.length <= 160) return clean;
  const sentenceEnd = clean.indexOf('.', 80);
  if (sentenceEnd !== -1 && sentenceEnd < 200) {
    return `${clean.slice(0, sentenceEnd + 1)}…`;
  }
  return `${clean.slice(0, 160)}…`;
};

export const listBookmarks = async (req, res) => {
  try {
    const bookmarks = await Bookmark.find({ userId: req.user._id })
      .sort({ savedAt: -1 })
      .lean();

    for (const bookmark of bookmarks) {
      const needsSummary =
        (!bookmark.summary || bookmark.summary === bookmark.messageText || bookmark.summary.length < 16) &&
        bookmark.messageText;
      if (!needsSummary) continue;
      try {
        const summaryText =
          (await summarizeTextIfPossible(bookmark.messageText)) ||
          buildBookmarkSummaryFallback(bookmark.messageText);
        if (summaryText) {
          await Bookmark.updateOne({ _id: bookmark._id }, { summary: summaryText });
          bookmark.summary = summaryText;
        }
      } catch (summaryError) {
        console.warn(`⚠️ Failed to summarize bookmark ${bookmark._id}:`, summaryError.message);
      }
    }

    res.json(bookmarks);
  } catch (error) {
    console.error('❌ Error fetching bookmarks:', error);
    res.status(500).json({ error: 'Failed to fetch bookmarks' });
  }
};

export const createBookmark = async (req, res) => {
  try {
    const {
      conversationId,
      messageId,
      messageText,
      messageSender,
      messageTimestamp,
      messageIndex,
      metadata,
      summary,
    } = req.body || {};

    if (!conversationId || !messageText) {
      return res.status(400).json({ error: 'conversationId and messageText are required' });
    }

    const conversation = await Conversation.findOne({
      _id: conversationId,
      userId: req.user._id,
    }).select('_id');

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    let summaryText = summary || null;
    if (!summaryText) {
      summaryText = await summarizeTextIfPossible(messageText);
    }

    const bookmark = await Bookmark.create({
      userId: req.user._id,
      conversationId,
      messageId: messageId || null,
      messageText,
      messageSender: messageSender || 'assistant',
      messageTimestamp: messageTimestamp ? new Date(messageTimestamp) : null,
      messageIndex: Number.isFinite(messageIndex) ? messageIndex : null,
      metadata: metadata || undefined,
      summary: summaryText || buildBookmarkSummaryFallback(messageText),
    });

    res.status(201).json(bookmark);
  } catch (error) {
    console.error('❌ Error creating bookmark:', error);
    res.status(500).json({ error: 'Failed to save bookmark' });
  }
};

export const deleteBookmark = async (req, res) => {
  try {
    const { bookmarkId } = req.params;
    if (!bookmarkId) {
      return res.status(400).json({ error: 'bookmarkId is required' });
    }
    const bookmark = await Bookmark.findOne({
      _id: bookmarkId,
      userId: req.user._id,
    });
    if (!bookmark) {
      return res.status(404).json({ error: 'Bookmark not found' });
    }
    await bookmark.deleteOne();
    res.json({ message: 'Bookmark removed' });
  } catch (error) {
    console.error('❌ Error deleting bookmark:', error);
    res.status(500).json({ error: 'Failed to delete bookmark' });
  }
};

