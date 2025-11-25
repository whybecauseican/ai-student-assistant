const DEFAULT_TTL_MS = 5 * 60 * 1000; // 5 minutes

class StudentDataCache {
  constructor(ttlMs = DEFAULT_TTL_MS) {
    this.ttlMs = ttlMs;
    this.cache = new Map(); // key: userId, value: { data, fetchedAt }
  }

  get(userId) {
    const entry = this.cache.get(userId);
    if (!entry) {
      return null;
    }

    const isExpired = Date.now() - entry.fetchedAt > this.ttlMs;
    if (isExpired) {
      this.cache.delete(userId);
      return null;
    }

    return entry.data;
  }

  set(userId, data) {
    this.cache.set(userId, {
      data,
      fetchedAt: Date.now(),
    });
  }

  delete(userId) {
    this.cache.delete(userId);
  }

  clear() {
    this.cache.clear();
  }
}

export const studentDataCache = new StudentDataCache();

export const getCachedStudentData = (userId) => studentDataCache.get(userId);
export const setCachedStudentData = (userId, data) => studentDataCache.set(userId, data);
export const invalidateStudentDataCache = (userId) => studentDataCache.delete(userId);
export const clearStudentDataCache = () => studentDataCache.clear();

