export const fetchBookmarks = async () => {
  const response = await fetch('/api/bookmarks', { credentials: 'include' });
  if (!response.ok) {
    throw new Error('Failed to load bookmarks');
  }
  return response.json();
};

export const createBookmark = async (payload) => {
  const response = await fetch('/api/bookmarks', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || 'Failed to save bookmark');
  }
  return response.json();
};

export const deleteBookmark = async (bookmarkId) => {
  const response = await fetch(`/api/bookmarks/${bookmarkId}`, {
    method: 'DELETE',
    credentials: 'include',
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || 'Failed to delete bookmark');
  }
  return response.json();
};

