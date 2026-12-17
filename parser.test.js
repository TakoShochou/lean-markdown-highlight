import test from 'node:test';
import assert from 'node:assert/strict';
import {lit, seq, or, and$, not$, many, mkState} from './parser.js';



// lit

test('lit happy', () => {
  const r = lit('abc')(mkState('abcdef', 0));
  assert.deepEqual(r, {
    success: true,
    offset: 'abc'.length,
    value: 'abc',
  });
});

test('lit happy: different offset', () => {
  const r = lit('def')(mkState('abcdef', 3));
  assert.deepEqual(r, {
    success: true,
    offset: 3 + 'def'.length,
    value: 'def',
  });
});

test('lit sad', () => {
  const r = lit('xyz')(mkState('abcdef', 0));
  assert.deepEqual(r, {
    success: false,
    offset: 0,
    value: '',
  });
});

test('lit sad: different offset', () => {
  const r = lit('xyz')(mkState('abcdef', 3));
  assert.deepEqual(r, {
    success: false,
    offset: 3,
    value: '',
  });
});



// seq

test('seq happy', () => {
  const r = seq(lit('ab'))(lit('cd'))(mkState('abcdef', 0));
  assert.deepEqual(r, {
    success: true,
    offset: 4,
    value: 'abcd',
  });
});

test('seq sad: arg1', () => {
  const r = seq(lit('xy'))(lit('cd'))(mkState('abcdef', 0));
  assert.deepEqual(r, {
    success: false,
    offset: 0,
    value: '',
  });
});

test('seq sad: arg2', () => {
  const r = seq(lit('ab'))(lit('xy'))(mkState('abcdef', 0));
  assert.deepEqual(r, {
    success: false,
    offset: 0,
    value: '',
  });
});



// or

test('or happy: arg1', () => {
  const r = or(lit('ab'))(lit('cde'))(mkState('abcdef', 0));
  assert.deepEqual(r, {
    success: true,
    offset: 2,
    value: 'ab',
  })
});

test('or happy: arg1 different offset', () => {
  const r = or(lit('def'))(lit('xyz'))(mkState('abcdef', 3));
  assert.deepEqual(r, {
    success: true,
    offset: 3 + 'def'.length,
    value: 'def',
  })
});

test('or happy: arg2', () => {
  const r = or(lit('xy'))(lit('abc'))(mkState('abcdef', 0));
  assert.deepEqual(r, {
    success: true,
    offset: 3,
    value: 'abc',
  })
});

test('or happy: arg2 different offset', () => {
  const r = or(lit('xy'))(lit('def'))(mkState('abcdef', 3));
  assert.deepEqual(r, {
    success: true,
    offset: 3 + 'def'.length,
    value: 'def',
  })
});

test('or sad', () => {
  const r = or(lit('xy'))(lit('pqr'))(mkState('abcdef', 0));
  assert.deepEqual(r, {
    success: false,
    offset: 0,
    value: '',
  })
});

test('or sad: different offset', () => {
  const r = or(lit('xy'))(lit('pqr'))(mkState('abcdef', 3));
  assert.deepEqual(r, {
    success: false,
    offset: 3,
    value: '',
  })
});



// and$

test('and$ happy', () => {
  const r = and$(lit('ab'))(mkState('abcdef', 0));
  assert.deepEqual(r, {
    success: true,
    offset: 0,
    value: '',
  });
})

test('and$ happy: different offset', () => {
  const r = and$(lit('de'))(mkState('abcdef', 3));
  assert.deepEqual(r, {
    success: true,
    offset: 3,
    value: '',
  });
});

test('and$ sad', () => {
  const r = and$(lit('xy'))(mkState('abcdef', 0));
  assert.deepEqual(r, {
    success: false,
    offset: 0,
    value: '',
  });
});

  test('and$ sad: different offset', () => {
  const r = and$(lit('xy'))(mkState('abcdef', 3));
  assert.deepEqual(r, {
    success: false,
    offset: 3,
    value: '',
  });
});



// not$
test('not happy', () => {
  const r = not$(lit('xyz'))(mkState('abcdef', 0));
  assert.deepEqual(r, {
    success: true,
    offset: 0,
    value: '',
  });
});

test('not happy: different offset', () => {
  const r = not$(lit('xyz'))(mkState('abcdef', 3));
  assert.deepEqual(r, {
    success: true,
    offset: 3,
    value: '',
  });
});

test('not sad', () => {
  const r = not$(lit('abc'))(mkState('abcdef', 0));
  assert.deepEqual(r, {
    success: false,
    offset: 0,
    value: '',
  });
});

test('not sad: different offset', () => {
  const r = not$(lit('def'))(mkState('abcdef', 3));
  assert.deepEqual(r, {
    success: false,
    offset: 3,
    value: '',
  });
});



// many

test('many happy', () => {
  const r = many(lit('ab'))(mkState('abababx', 0));
  assert.deepEqual(r, {
    success: true,
    offset: 6,
    value: 'ababab',
  });
});

test('many happy: different offset', () => {
  const r = many(lit('ab'))(mkState('abababx', 2));
  assert.deepEqual(r, {
    success: true,
    offset: 6,
    value: 'abab',
  });
});

test('many sad', () => {
  const r = many(lit('xy'))(mkState('abababx', 0));
  assert.deepEqual(r, {
    success: true, // this must be true
    offset: 0,
    value: '',
  });
});

test('many sad: different offset', () => {
  const r = many(lit('xy'))(mkState('abababx', 2));
  assert.deepEqual(r, {
    success: true, // this must be true
    offset: 2,
    value: '',
  });
});

test('many sad: should throw if max is not natural number.', () => {
  assert.throws(
    () => many(lit('ab'), -1)(mkState('abababx', 0))
  );

  assert.throws(
    () => many(lit('ab'), 1.5)(mkState('abababx', 0))
  );
});

test('many sad: should throw to prevent from loop by non consuming success.', () => {
  assert.throws(
    () => many(and$(lit('ab')))(mkState('abababx', 0)),
    Error,
  );
});

test('many sad: should throw in case of max attempt over run.', () => {
  const r = many(lit('ab'), 3)(mkState('abababx', 0));
  assert.deepEqual(r, {
    success: true,
    offset: 6,
    value: 'ababab',
  });

  assert.throws(
    () => many(lit('ab'), 2)(mkState('abababx', 0)),
    Error,
  );
});
