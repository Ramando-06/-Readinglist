import { loadBookmarks, saveBookmarks, createBookmark } from "./storage.js";

const state = {
  bookmarks: loadBookmarks(),
  filter: "all",
  tagFilter: null,
  search: "",
  editingId: null,
};

const els = {
  list: document.getElementById("bookmark-list"),
  empty: document.getElementById("empty-state"),
  search: document.getElementById("search"),
  tagFilters: document.getElementById("tag-filters"),
  modal: document.getElementById("bookmark-modal"),
  form: document.getElementById("bookmark-form"),
  modalTitle: document.getElementById("modal-title"),
  fieldTitle: document.getElementById("field-title"),
  fieldUrl: document.getElementById("field-url"),
  fieldTags: document.getElementById("field-tags"),
  fieldNotes: document.getElementById("field-notes"),
};

function parseTags(raw) {
  return raw
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
}

function getAllTags() {
  const tags = new Set();
  for (const b of state.bookmarks) {
    for (const t of b.tags) tags.add(t);
  }
  return [...tags].sort();
}

function matchesFilter(bookmark) {
  if (state.filter !== "all" && bookmark.status !== state.filter) return false;
  if (state.tagFilter && !bookmark.tags.includes(state.tagFilter)) return false;

  const q = state.search.toLowerCase();
  if (!q) return true;

  return (
    bookmark.title.toLowerCase().includes(q) ||
    bookmark.url.toLowerCase().includes(q) ||
    bookmark.notes.toLowerCase().includes(q) ||
    bookmark.tags.some((t) => t.includes(q))
  );
}

function getFilteredBookmarks() {
  return state.bookmarks
    .filter(matchesFilter)
    .sort((a, b) => b.createdAt - a.createdAt);
}

function renderTagFilters() {
  const tags = getAllTags();
  els.tagFilters.innerHTML = tags
    .map(
      (tag) =>
        `<button type="button" class="tag-chip${state.tagFilter === tag ? " is-active" : ""}" data-tag="${escapeHtml(tag)}">${escapeHtml(tag)}</button>`
    )
    .join("");
}

function renderBookmarkCard(bookmark) {
  const tagsHtml = bookmark.tags
    .map((t) => `<span class="tag">${escapeHtml(t)}</span>`)
    .join("");

  const statusLabel = bookmark.status === "read" ? "Read" : "To read";
  const toggleLabel = bookmark.status === "read" ? "Mark to read" : "Mark read";
  const toggleStatus = bookmark.status === "read" ? "to-read" : "read";

  return `
    <li class="bookmark-card" data-id="${bookmark.id}">
      <div class="bookmark-card__top">
        <div>
          <h3 class="bookmark-card__title">
            <a href="${escapeHtml(bookmark.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(bookmark.title)}</a>
          </h3>
          <span class="bookmark-card__url">${escapeHtml(bookmark.url)}</span>
        </div>
        <span class="badge badge--${bookmark.status}">${statusLabel}</span>
      </div>
      ${bookmark.notes ? `<p class="bookmark-card__notes">${escapeHtml(bookmark.notes)}</p>` : ""}
      ${tagsHtml ? `<div class="bookmark-card__meta">${tagsHtml}</div>` : ""}
      <div class="bookmark-card__actions">
        <button type="button" class="btn btn--sm" data-action="toggle" data-status="${toggleStatus}">${toggleLabel}</button>
        <button type="button" class="btn btn--sm" data-action="edit">Edit</button>
        <button type="button" class="btn btn--sm btn--danger" data-action="delete">Delete</button>
      </div>
    </li>
  `;
}

function render() {
  const filtered = getFilteredBookmarks();

  els.list.innerHTML = filtered.map(renderBookmarkCard).join("");
  els.empty.hidden = filtered.length > 0 || state.bookmarks.length > 0;
  renderTagFilters();
}

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function openModal(bookmark = null) {
  state.editingId = bookmark?.id ?? null;
  els.modalTitle.textContent = bookmark ? "Edit bookmark" : "Add bookmark";
  els.fieldTitle.value = bookmark?.title ?? "";
  els.fieldUrl.value = bookmark?.url ?? "";
  els.fieldTags.value = bookmark?.tags?.join(", ") ?? "";
  els.fieldNotes.value = bookmark?.notes ?? "";
  const status = bookmark?.status ?? "to-read";
  els.form.querySelector(`input[name="status"][value="${status}"]`).checked = true;
  els.modal.showModal();
  els.fieldTitle.focus();
}

function closeModal() {
  state.editingId = null;
  els.modal.close();
  els.form.reset();
}

function handleSubmit(e) {
  e.preventDefault();

  const title = els.fieldTitle.value;
  const url = els.fieldUrl.value;
  const tags = parseTags(els.fieldTags.value);
  const notes = els.fieldNotes.value;
  const status = els.form.querySelector('input[name="status"]:checked').value;

  if (state.editingId) {
    state.bookmarks = state.bookmarks.map((b) =>
      b.id === state.editingId ? { ...b, title, url, tags, notes, status } : b
    );
  } else {
    state.bookmarks.push(createBookmark({ title, url, tags, notes, status }));
  }

  saveBookmarks(state.bookmarks);
  closeModal();
  render();
}

function handleListClick(e) {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;

  const card = btn.closest(".bookmark-card");
  const id = card?.dataset.id;
  const bookmark = state.bookmarks.find((b) => b.id === id);
  if (!bookmark) return;

  const action = btn.dataset.action;

  if (action === "toggle") {
    bookmark.status = btn.dataset.status;
    saveBookmarks(state.bookmarks);
    render();
  } else if (action === "edit") {
    openModal(bookmark);
  } else if (action === "delete") {
    if (confirm(`Delete "${bookmark.title}"?`)) {
      state.bookmarks = state.bookmarks.filter((b) => b.id !== id);
      saveBookmarks(state.bookmarks);
      render();
    }
  }
}

document.getElementById("btn-add").addEventListener("click", () => openModal());
document.getElementById("btn-close").addEventListener("click", closeModal);
document.getElementById("btn-cancel").addEventListener("click", closeModal);
els.form.addEventListener("submit", handleSubmit);
els.list.addEventListener("click", handleListClick);

els.search.addEventListener("input", (e) => {
  state.search = e.target.value;
  render();
});

document.querySelectorAll(".filter-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");
    state.filter = btn.dataset.filter;
    render();
  });
});

els.tagFilters.addEventListener("click", (e) => {
  const chip = e.target.closest(".tag-chip");
  if (!chip) return;
  const tag = chip.dataset.tag;
  state.tagFilter = state.tagFilter === tag ? null : tag;
  render();
});

render();
