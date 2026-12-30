// Menguji riwayat undo dan redo.
const test = require('node:test');
const assert = require('node:assert/strict');
const { EditorHistory } = require('../../public/assets/js/editor-history.js');

test('undo, redo, branching and independent snapshots', () => {
  const h = new EditorHistory(), d = { text:'A', pages:{} };
  h.start(d, 'Home'); d.text = 'B'; h.record(d, 'Home');
  d.text = 'C'; h.record(d, 'Home');
  assert.equal(h.undo().design.text, 'B');
  assert.equal(h.undo().design.text, 'A');
  assert.equal(h.redo().design.text, 'B');
  d.text = 'D'; h.record(d, 'Home');
  assert.equal(h.redo(), null);
  assert.equal(h.undo().design.text, 'B');
});
test('typing groups, navigation and project reset', () => {
  const h = new EditorHistory();
  h.start({text:''}, 'Home');
  h.record({text:'a'}, 'Home', 'text:1', 100);
  h.record({text:'ab'}, 'Home', 'text:1', 500);
  assert.equal(h.undoStack.length, 1);
  h.rebase({text:'ab'}, 'About');
  h.record({text:'ab', title:'X'}, 'About');
  assert.equal(h.undo().page, 'About');
  assert.equal(h.undo().page, 'Home');
  h.reset(); h.start({text:'other project'}, 'Home');
  assert.equal(h.undo(), null); assert.equal(h.redo(), null);
});
test('step and byte limits discard oldest entries', () => {
  const h = new EditorHistory({maxSteps:2, maxBytes:1000});
  h.start({n:0}, 'Home');
  for(let n=1;n<=5;n++) h.record({n}, 'Home');
  assert.equal(h.undoStack.length, 2);
  h.record({text:'x'.repeat(2000)}, 'Home');
  assert.equal(h.undoStack.length, 0);
});
