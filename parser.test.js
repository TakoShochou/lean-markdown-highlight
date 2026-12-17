import test from 'node:test';
import assert from 'node:assert/strict';
import {lit, regex, seq2, seq, or, and$, not$, many, mkState, parse} from './parser.js';



// lit

test('lit happy', () => {
  const r1 = lit('abc')(mkState('abcdef', 0));
  assert.deepEqual(r1, {
    success: true,
    offset: 'abc'.length,
    value: 'abc',
  });

  const r2 = lit('')(mkState('abc', 0));
  assert.deepEqual(r2, {
    success: true,
    offset: 0,
    value: '',
  });
});

test('lit happy: different offset', () => {
  const r1 = lit('def')(mkState('abcdef', 3));
  assert.deepEqual(r1, {
    success: true,
    offset: 3 + 'def'.length,
    value: 'def',
  });

  const r2 = lit('')(mkState('abc', 3));
  assert.deepEqual(r2, {
    success: true,
    offset: 3,
    value: '',
  });
});

test('lit sad', () => {
  const r1 = lit('xyz')(mkState('abcdef', 0));
  assert.deepEqual(r1, {
    success: false,
    offset: 0,
    value: '',
  });

  const r2 = lit('a')(mkState(''));
  assert.deepEqual(r2, {
    success: false,
    offset: 0,
    value: '',
  });
});

test('lit sad: different offset', () => {
  const r1 = lit('xyz')(mkState('abcdef', 3));
  assert.deepEqual(r1, {
    success: false,
    offset: 3,
    value: '',
  });

  const r2 = lit('a')(mkState('abc', 4));
  assert.deepEqual(r2, {
    success: false,
    offset: 4,
    value: '',
  });
});



// regex
// regex

test('regex happy', () => {
  const r1 = regex('^# head')(mkState('# heading'));
  assert.deepEqual(r1, {
    success: true,
    offset: 6,
    value: '# head',
  });

  const r2 = regex('# .*$')(mkState('# heading'));
  assert.deepEqual(r2, {
    success: true,
    offset: 9,
    value: '# heading',
  });
});

test('regex happy: different offset', () => {
  const r = regex('^def')(mkState('abcdef', 3));
  assert.deepEqual(r, {
    success: true,
    offset: 6,
    value: 'def',
  });
});

test('regex sad', () => {
  const r = regex('[a-z]')(mkState('# heading'));
  assert.deepEqual(r, {
    success: false,
    offset: 0,
    value: '',
  });
});

test('regex sad: different offset', () => {
  const r = regex('^xyz')(mkState('abcdef', 3));
  assert.deepEqual(r, {
    success: false,
    offset: 3,
    value: '',
  });
});

test('regex sad: end of input', () => {
  const r = regex('^a')(mkState('abc', 3));
  assert.deepEqual(r, {
    success: false,
    offset: 3,
    value: '',
  });
});



// seq2

test('seq2 happy', () => {
  const r = seq2(lit('ab'))(lit('cd'))(mkState('abcdef', 0));
  assert.deepEqual(r, {
    success: true,
    offset: 4,
    value: 'abcd',
  });
});

test('seq2 sad: arg1', () => {
  const r = seq2(lit('xy'))(lit('cd'))(mkState('abcdef', 0));
  assert.deepEqual(r, {
    success: false,
    offset: 0,
    value: '',
  });
});

test('seq2 sad: arg2', () => {
  const r = seq2(lit('ab'))(lit('xy'))(mkState('abcdef', 0));
  assert.deepEqual(r, {
    success: false,
    offset: 0,
    value: '',
  });
});

test('seq2 sad: different offset', () => {
  const r1 = seq2(lit('ab'))(lit('xy'))(mkState('abcdef', 2));
  assert.deepEqual(r1, {
    success: false,
    offset: 2,
    value: '',
  });
});



// seq

test('test seq', () => {
  const p1 = lit('##');
  const p2 = lit(' ');
  const p3 = many(regex('[a-zA-Z ]'), 15);
  const parser = seq(p1, p2, p3);
  const r = parse(parser, '## quick brown fox');
  assert.deepEqual(r, {
    success: true,
    offset: 18,
    value: "## quick brown fox",
  });
});



// or

test('or happy: arg1', () => {
  const r1 = or(lit('ab'))(lit('cde'))(mkState('abcdef', 0));
  assert.deepEqual(r1, {
    success: true,
    offset: 2,
    value: 'ab',
  })
});

test('or happy: first wins', () => {
  const r1 = or(lit('a'))(lit('ab'))(mkState('abc', 0));
  assert.deepEqual(r1, {
    success: true,
    offset: 1,
    value: 'a',
  });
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
  const r1 = and$(lit('ab'))(mkState('abcdef', 0));
  assert.deepEqual(r1, {
    success: true,
    offset: 0,
    value: '',
  });

  const r2 = and$(lit(''))(mkState('abc', 0));
  assert.deepEqual(r2, {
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
  const r1 = not$(lit('abc'))(mkState('abcdef', 0));
  assert.deepEqual(r1, {
    success: false,
    offset: 0,
    value: '',
  });

  const r2 = not$(lit(''))(mkState('abc', 0));
  assert.deepEqual(r2, {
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
  const r1 = many(lit('ab'))(mkState('abababx', 0));
  assert.deepEqual(r1, {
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
  const r1 = many(lit('ab'), 3)(mkState('abababx', 0));
  assert.deepEqual(r1, {
    success: true,
    offset: 6,
    value: 'ababab',
  });

  assert.throws(
    () => many(lit('ab'), 2)(mkState('abababx', 0)),
    Error,
  );

  const r2 = many(lit('x'), 0)(mkState('abc', 0));
  assert.deepEqual(r2, {
    success: true,
    offset: 0,
    value: '',
  });

  assert.throws(
    () => many(lit('a'), 0)(mkState('aaa', 0)),
    Error,
  );

  const r3 = many(lit('ab'), 1)(mkState('abc', 0));
  assert.deepEqual(r3, {
    success: true,
    offset: 2,
    value: 'ab',
  });
});
