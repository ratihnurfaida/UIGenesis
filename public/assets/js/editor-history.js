// Menyimpan riwayat undo dan redo editor.
/* Session-only template editor history. No database revisions or storage. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.UIGEditorHistory = api;
})(globalThis, function () {
  class EditorHistory {
    constructor({ maxSteps = 40, maxBytes = 12 * 1024 * 1024, groupMs = 800 } = {}) {
      this.maxSteps = maxSteps; this.maxBytes = maxBytes; this.groupMs = groupMs;
      this.reset();
    }
    reset() { this.current = null; this.undoStack = []; this.redoStack = []; this.group = null; }
    snapshot(design, page) { return { data: JSON.stringify(design), page }; }
    start(design, page) { this.reset(); this.current = this.snapshot(design, page); }
    rebase(design, page) {
      if (this.current) { this.current = this.snapshot(design, page); this.group = null; }
    }
    record(design, page, key = null, now = Date.now()) {
      if (!this.current) return false;
      const next = this.snapshot(design, page);
      if (next.data === this.current.data) { this.current.page = page; return false; }
      const last = this.undoStack.at(-1);
      if (key && this.group?.key === key && now - this.group.time <= this.groupMs && last && !this.redoStack.length) {
        last.after = next;
      } else this.undoStack.push({ before: this.current, after: next });
      this.current = next; this.redoStack = []; this.group = key ? { key, time: now } : null;
      this.trim(); return true;
    }
    trim() {
      const bytes = () => [...this.undoStack, ...this.redoStack].reduce((n, e) => n + 2 * (e.before.data.length + e.after.data.length), 0);
      while (this.undoStack.length > this.maxSteps || bytes() > this.maxBytes) {
        if (!this.undoStack.length) break;
        this.undoStack.shift();
      }
    }
    undo() {
      const entry = this.undoStack.pop(); if (!entry) return null;
      this.redoStack.push(entry); this.current = entry.before; this.group = null;
      return { design: JSON.parse(this.current.data), page: this.current.page };
    }
    redo() {
      const entry = this.redoStack.pop(); if (!entry) return null;
      this.undoStack.push(entry); this.current = entry.after; this.group = null;
      return { design: JSON.parse(this.current.data), page: this.current.page };
    }
  }
  return { EditorHistory };
});
