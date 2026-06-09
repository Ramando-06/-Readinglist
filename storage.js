const STORAGE_KEY = "dikka-bookmarks";

export function loadBookmarks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveBookmarks(bookmarks) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bookmarks));
}

export function createBookmark({ title, url, tags, notes, status }) {
  return {
    id: crypto.randomUUID(),
    title: title.trim(),
    url: url.trim(),
    tags,
    notes: notes.trim(),
    status,
    createdAt: Date.now(),
  };
}
