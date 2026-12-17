import test from 'node:test';
import assert from 'node:assert/strict';
import {lit, seq, or, and$, not$, ctorState} from './parser.js';



// lit

test('lit happy', () => {
  const r = lit('abc')(ctorState('abcdef', 0));
  assert.deepEqual(r, {
    success: true,
    offset: 'abc'.length,
    value: 'abc',
  });
});

test('lit happy: different offset', () => {
  const r = lit('def')(ctorState('abcdef', 3));
  assert.deepEqual(r, {
    success: true,
    offset: 3 + 'def'.length,
    value: 'def',
  });
});

test('lit sad', () => {
  const r = lit('xyz')(ctorState('abcdef', 0));
  assert.deepEqual(r, {
    success: false,
    offset: 0,
    value: '',
  });
});

test('lit sad: different offset', () => {
  const r = lit('xyz')(ctorState('abcdef', 3));
  assert.deepEqual(r, {
    success: false,
    offset: 3,
    value: '',
  });
});



// seq

test('seq happy', () => {
  const r = seq(lit('ab'))(lit('cd'))(ctorState('abcdef', 0));
  assert.deepEqual(r, {
    success: true,
    offset: 4,
    value: 'abcd',
  });
});

test('seq sad: arg1', () => {
  const r = seq(lit('xy'))(lit('cd'))(ctorState('abcdef', 0));
  assert.deepEqual(r, {
    success: false,
    offset: 0,
    value: '',
  });
});

test('seq sad: arg2', () => {
  const r = seq(lit('ab'))(lit('xy'))(ctorState('abcdef', 0));
  assert.deepEqual(r, {
    success: false,
    offset: 0,
    value: '',
  });
});



// or

test('or happy: arg1', () => {
  const r = or(lit('ab'))(lit('cde'))(ctorState('abcdef', 0));
  assert.deepEqual(r, {
    success: true,
    offset: 2,
    value: 'ab',
  })
});

test('or happy: arg1 different offset', () => {
  const r = or(lit('def'))(lit('xyz'))(ctorState('abcdef', 3));
  assert.deepEqual(r, {
    success: true,
    offset: 3 + 'def'.length,
    value: 'def',
  })
});

test('or happy: arg2', () => {
  const r = or(lit('xy'))(lit('abc'))(ctorState('abcdef', 0));
  assert.deepEqual(r, {
    success: true,
    offset: 3,
    value: 'abc',
  })
});

test('or happy: arg2 different offset', () => {
  const r = or(lit('xy'))(lit('def'))(ctorState('abcdef', 3));
  assert.deepEqual(r, {
    success: true,
    offset: 3 + 'def'.length,
    value: 'def',
  })
});

test('or sad', () => {
  const r = or(lit('xy'))(lit('pqr'))(ctorState('abcdef', 0));
  assert.deepEqual(r, {
    success: false,
    offset: 0,
    value: '',
  })
});

test('or sad: different offset', () => {
  const r = or(lit('xy'))(lit('pqr'))(ctorState('abcdef', 3));
  assert.deepEqual(r, {
    success: false,
    offset: 3,
    value: '',
  })
});



// and$

test('and$ happy', () => {
  const r = and$(lit('ab'))(ctorState('abcdef', 0));
  assert.deepEqual(r, {
    success: true,
    offset: 0,
    value: '',
  });
})

test('and$ happy: different offset', () => {
  const r = and$(lit('de'))(ctorState('abcdef', 3));
  assert.deepEqual(r, {
    success: true,
    offset: 3,
    value: '',
  });
});

test('and$ sad', () => {
  const r = and$(lit('xy'))(ctorState('abcdef', 0));
  assert.deepEqual(r, {
    success: false,
    offset: 0,
    value: '',
  });
});

  test('and$ sad: different offset', () => {
  const r = and$(lit('xy'))(ctorState('abcdef', 3));
  assert.deepEqual(r, {
    success: false,
    offset: 3,
    value: '',
  });
});



// not$
test('not happy', () => {
  const r = not$(lit('xyz'))(ctorState('abcdef', 0));
  assert.deepEqual(r, {
    success: true,
    offset: 0,
    value: '',
  });
});

test('not happy: different offset', () => {
  const r = not$(lit('xyz'))(ctorState('abcdef', 3));
  assert.deepEqual(r, {
    success: true,
    offset: 3,
    value: '',
  });
});

test('not sad', () => {
  const r = not$(lit('abc'))(ctorState('abcdef', 0));
  assert.deepEqual(r, {
    success: false,
    offset: 0,
    value: '',
  });
});

test('not sad: different offset', () => {
  const r = not$(lit('def'))(ctorState('abcdef', 3));
  assert.deepEqual(r, {
    success: false,
    offset: 3,
    value: '',
  });
});



// many
