import test from 'node:test';
import assert from 'node:assert/strict';
import {extractMarkdownBlocks, extractMarkdownLines} from './markdown.js';



test('extractMarkdownBlocks', () => {
  const r = extractMarkdownBlocks('/-md#-/');

  assert.deepEqual(r, [
    [{ text: '#', offset: 4 }],
  ]);
});

// 基本的なブロック
test('block: simple', () => {
  const r = extractMarkdownBlocks('/-md# heading-/');

  assert.deepEqual(r, [
    [{ text: '# heading', offset: 4 }],
  ]);
});

// 複数行
test('block: multiple lines', () => {
  const r = extractMarkdownBlocks('/-md# heading\ntext\n-/');

  assert.deepEqual(r, [
    [
      { text: '# heading', offset: 4 },
      { text: 'text', offset: 14 },
    ],
  ]);
});

// 空行を含む
test('block: empty line', () => {
  const r = extractMarkdownBlocks('/-md# heading\n\ntext-/');

  assert.deepEqual(r, [
    [
      { text: '# heading', offset: 4 },
      { text: '', offset: 14 },
      { text: 'text', offset: 15 },
    ],
  ]);
});

// 複数ブロック
test('block: multiple blocks', () => {
  const r = extractMarkdownBlocks('/-md# first-/\n/-md# second-/');

  assert.deepEqual(r, [
    [{ text: '# first', offset: 4 }],
    [{ text: '# second', offset: 18 }],
  ]);
});

// ブロックが存在しない
test('block: no block', () => {
  const r = extractMarkdownBlocks('# heading\ntext');

  assert.deepEqual(r, []);
});

// 空のブロック
test('block: empty', () => {
  const r = extractMarkdownBlocks('/-md-/');

  assert.deepEqual(r, [
    [{ text: '', offset: 4 }],
  ]);
});

test('block: CRLF', () => {
  const r = extractMarkdownBlocks('/-md# heading\r\ntext\r\n-/');

  assert.deepEqual(r, [
    [
      { text: '# heading', offset: 4 },
      { text: 'text', offset: 15 },
    ],
  ]);
});



// 開始行と通常のコメント行
test('line: simple', () => {
  const doc = [
    '--md # heading',
    '-- text',
    '--/md',
  ].join('\n');

  assert.deepEqual(extractMarkdownLines(doc), [[
    { text: '# heading', offset: 5 },
    { text: 'text', offset: 18 },
  ]]);
});

// 空のコメント行
test('line: empty comment', () => {
  const doc = [
    '--md # heading',
    '--',
    '-- text',
    '--/md',
  ].join('\n');

  assert.deepEqual(extractMarkdownLines(doc), [[
    { text: '# heading', offset: 5 },
    { text: '', offset: 17 },
    { text: 'text', offset: 21 },
  ]]);
});

// インデントを含むコメント
test('line: indentation', () => {
  const doc = [
    '  --md # heading',
    '  -- text',
    '  --/md',
  ].join('\n');

  assert.deepEqual(extractMarkdownLines(doc), [[
    { text: '# heading', offset: 7 },
    { text: 'text', offset: 22 },
  ]]);
});

// 複数の Markdown 領域
test('line: multiple blocks', () => {
  const doc = [
    '--md first',
    '-- one',
    '--/md',
    'def foo := 1',
    '--md second',
    '-- two',
    '--/md',
  ].join('\n');

  assert.deepEqual(extractMarkdownLines(doc), [
    [
      { text: 'first', offset: 5 },
      { text: 'one', offset: 14 },
    ],
    [
      { text: 'second', offset: 34 },
      { text: 'two', offset: 44 },
    ],
  ]);
});

// 通常のコード行で Markdown 領域を終了
test('line: terminate on code', () => {
  const doc = [
    '--md first',
    '-- one',
    'def foo := 1',
    '-- ignored',
    '--md second',
    '-- two',
    '--/md',
  ].join('\n');

  assert.deepEqual(extractMarkdownLines(doc), [
    [
      { text: 'first', offset: 5 },
      { text: 'one', offset: 14 },
    ],
    [
      { text: 'second', offset: 44 },
      { text: 'two', offset: 54 },
    ],
  ]);
});

// 行末コメントは行頭コメントとして扱わない
test('line: trailing comment', () => {
  const doc = [
    '--md first',
    'def foo := 1 -- # heading',
    '-- ignored',
  ].join('\n');

  assert.deepEqual(extractMarkdownLines(doc), [[
    { text: 'first', offset: 5 },
  ]]);
});

// 領域外のコメントは無視
test('line: comments outside block', () => {
  const doc = [
    '-- ignored',
    '--md first',
    '-- second',
    '--/md',
    '-- ignored',
  ].join('\n');

  assert.deepEqual(extractMarkdownLines(doc), [[
    { text: 'first', offset: 16 },
    { text: 'second', offset: 25 },
  ]]);
});

// CRLF
test('line: CRLF', () => {
  const doc = [
    '--md first',
    '-- second',
    '--/md',
  ].join('\r\n');

  assert.deepEqual(extractMarkdownLines(doc), [[
    { text: 'first', offset: 5 },
    { text: 'second', offset: 15 },
  ]]);
});

// Markdown 領域がない
test('line: no block', () => {
  const doc = [
    '-- heading',
    'def foo := 1',
    '-- text',
  ].join('\n');

  assert.deepEqual(extractMarkdownLines(doc), []);
});

// 空文字列
test('line: empty document', () => {
  assert.deepEqual(extractMarkdownLines(''), []);
});
