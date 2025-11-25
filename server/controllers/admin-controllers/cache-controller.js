import {
  invalidateStudentDataCache,
  clearStudentDataCache,
} from '../../services/student-data-cache.js';

export const refreshStudentCacheByUser = (req, res) => {
  const { userId } = req.params;
  if (!userId) {
    return res.status(400).json({ message: 'userId is required' });
  }
  invalidateStudentDataCache(userId);
  return res.status(200).json({ message: `Cache cleared for user ${userId}` });
};

export const clearAllStudentCache = (_req, res) => {
  clearStudentDataCache();
  return res.status(200).json({ message: 'All student cache cleared' });
};

