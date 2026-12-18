import test from 'node:test';
import assert from 'node:assert/strict';
import {lit, regex, seq2, seq, or, and$, not$, many, many1, mkState, parse} from './parser.js';
import { dir, log } from 'node:console';



// lit

test('lit happy', () => {
  const r1 = lit('abc')(mkState('abcdef', 0));
  assert.deepEqual(r1, {
    source: 'lit',
    success: true,
    offset: 'abc'.length,
    value: 'abc',
  });

  const r2 = lit('')(mkState('abc', 0));
  assert.deepEqual(r2, {
    source: 'lit',
    success: true,
    offset: 0,
    value: '',
  });
});

test('lit happy: different offset', () => {
  const r1 = lit('def')(mkState('abcdef', 3));
  assert.deepEqual(r1, {
    source: 'lit',
    success: true,
    offset: 3 + 'def'.length,
    value: 'def',
  });

  const r2 = lit('')(mkState('abc', 3));
  assert.deepEqual(r2, {
    source: 'lit',
    success: true,
    offset: 3,
    value: '',
  });
});

test('lit sad', () => {
  const assertFailure = r => {
    assert.equal(r.source, 'lit');
    assert.equal(r.success, false);
    assert.equal(r.offset, 0);
    assert.equal(r.error.errorSource, 'lit');
  };
  const r1 = lit('xyz')(mkState('abcdef', 0));
  assertFailure(r1);

  const r2 = lit('a')(mkState(''));
  assertFailure(r2);
});

test('lit sad: different offset', () => {
  const assertFailure = (r, offset = 0) => {
    assert.equal(r.source, 'lit');
    assert.equal(r.success, false);
    assert.equal(r.offset, offset);
    assert.equal(r.error.errorSource, 'lit');
  };
  const r1 = lit('xyz')(mkState('abcdef', 3));
  assertFailure(r1, 3);
  const r2 = lit('a')(mkState('abc', 4));
  assertFailure(r2, 4);
});



// regex
// regex

test('regex happy', () => {
  const r1 = regex('^# head')(mkState('# heading'));
  assert.deepEqual(r1, {
    source: 'regex',
    success: true,
    offset: 6,
    value: '# head',
  });

  const r2 = regex('# .*$')(mkState('# heading'));
  assert.deepEqual(r2, {
    source: 'regex',
    success: true,
    offset: 9,
    value: '# heading',
  });
});

test('regex happy: different offset', () => {
  const r = regex('^def')(mkState('abcdef', 3));
  assert.deepEqual(r, {
    source: 'regex',
    success: true,
    offset: 6,
    value: 'def',
  });
});

test('regex sad', () => {
  const r = regex('[a-z]')(mkState('# heading'));
  assert.equal(r.source, 'regex');
  assert.equal(r.success, false);
  assert.equal(r.offset, 0);
  assert.equal(r.error.errorSource, 'regex');
});

test('regex sad: different offset', () => {
  const r = regex('^xyz')(mkState('abcdef', 3));
  assert.equal(r.source, 'regex');
  assert.equal(r.success, false);
  assert.equal(r.offset, 3);
  assert.equal(r.error.errorSource, 'regex');
});

test('regex sad: end of input', () => {
  const r = regex('^a')(mkState('abc', 3));
  assert.equal(r.source, 'regex');
  assert.equal(r.success, false);
  assert.equal(r.offset, 3);
  assert.equal(r.error.errorSource, 'regex');
});



// seq2

test('seq2 happy', () => {
  const r = seq2(lit('ab'))(lit('cd'))(mkState('abcdef', 0));
  assert.deepEqual(r, {
    source: 'seq2',
    success: true,
    offset: 4,
    value: [
      {source: 'lit', success: true, offset: 2, value: 'ab'},
      {source: 'lit', success: true, offset: 4, value: 'cd'},
      ],
  });
});

test('seq2 sad: arg1', () => {
  const r = seq2(lit('xy'))(lit('cd'))(mkState('abcdef', 0));
  assert.equal(r.source, 'seq2');
  assert.equal(r.success, false);
  assert.equal(r.offset, 0);
  assert.equal(r.error.errorSource, 'seq2');
});

test('seq2 sad: arg2', () => {
  const r = seq2(lit('ab'))(lit('xy'))(mkState('abcdef', 0));
  assert.equal(r.source, 'seq2');
  assert.equal(r.success, false);
  assert.equal(r.offset, 0);
  assert.equal(r.error.errorSource, 'seq2');
});

test('seq2 sad: different offset', () => {
  const r = seq2(lit('ab'))(lit('xy'))(mkState('abcdef', 2));
  assert.equal(r.source, 'seq2');
  assert.equal(r.success, false);
  assert.equal(r.offset, 2);
  assert.equal(r.error.errorSource, 'seq2');
});



// seq

test('test seq', () => {
  const p1 = lit('##');
  const p2 = lit(' ');
  const p3 = many(regex('[a-zA-Z ]'), 8);
  const parser = seq(p1, p2, p3);
  const r = parse(parser, '## foo bar');
  assert.deepEqual(r, {
    source: 'seq2', // seq is alias for folded seq2
    success: true,
    offset: 10,
    value: [
      {
        source: 'seq2',
        success: true,
        offset: 3,
        value: [
          {source: 'lit', success: true, offset: 2, value: '##'},
          {source: 'lit', success: true, offset: 3, value: ' '},
        ],
      },
      {
        source: 'many',
        success: true,
        offset: 10,
        value: [
          {source: 'regex', success: true, offset: 4, value: 'f'},
          {source: 'regex', success: true, offset: 5, value: 'o'},
          {source: 'regex', success: true, offset: 6, value: 'o'},
          {source: 'regex', success: true, offset: 7, value: ' '},
          {source: 'regex', success: true, offset: 8, value: 'b'},
          {source: 'regex', success: true, offset: 9, value: 'a'},
          {source: 'regex', success: true, offset: 10, value: 'r'},
        ],
      },
    ],
  });
});



// or

test('or happy: arg1', () => {
  const r1 = or(lit('ab'))(lit('cde'))(mkState('abcdef', 0));
  assert.deepEqual(r1, {
    source: 'or',
    success: true,
    offset: 2,
    value: {source: 'lit', success: true, offset: 2, value: 'ab'},
  })
});

test('or happy: first wins', () => {
  const r1 = or(lit('a'))(lit('ab'))(mkState('abc', 0));
  assert.deepEqual(r1, {
    source: 'or',
    success: true,
    offset: 1,
    value: {source: 'lit', success: true, offset: 1, value: 'a'},
  });
});

test('or happy: arg1 different offset', () => {
  const r = or(lit('def'))(lit('xyz'))(mkState('abcdef', 3));
  assert.deepEqual(r, {
    source: 'or',
    success: true,
    offset: 6,
    value: {source: 'lit', success: true, offset: 3 + 'def'.length, value: 'def'},
  })
});

test('or happy: arg2', () => {
  const r = or(lit('xy'))(lit('abc'))(mkState('abcdef', 0));
  assert.deepEqual(r, {
    source: 'or',
    success: true,
    offset: 3,
    value: {source: 'lit', success: true, offset: 3, value: 'abc'},
  })
});

test('or happy: arg2 different offset', () => {
  const r = or(lit('xy'))(lit('def'))(mkState('abcdef', 3));
  assert.deepEqual(r, {
    source: 'or',
    success: true,
    offset: 6,
    value: {source: 'lit', success: true, offset: 3 + 'def'.length, value: 'def'},
  })
});

test('or sad', () => {
  const r = or(lit('xy'))(lit('pqr'))(mkState('abcdef', 0));
  assert.equal(r.source, 'or');
  assert.equal(r.success, false);
  assert.equal(r.offset, 0);
  assert.equal(r.error.errorSource, 'or');
});

test('or sad: different offset', () => {
  const r = or(lit('xy'))(lit('pqr'))(mkState('abcdef', 3));
  assert.equal(r.source, 'or');
  assert.equal(r.success, false);
  assert.equal(r.offset, 3);
  assert.equal(r.error.errorSource, 'or');
});



// and$

test('and$ happy', () => {
  const r1 = and$(lit('ab'))(mkState('abcdef', 0));
  assert.deepEqual(r1, {
    source: 'and$',
    success: true,
    offset: 0,
    value: undefined,
  });

  const r2 = and$(lit(''))(mkState('abc', 0));
  assert.deepEqual(r2, {
    source: 'and$',
    success: true,
    offset: 0,
    value: undefined,
  });
})

test('and$ happy: different offset', () => {
  const r = and$(lit('de'))(mkState('abcdef', 3));
  assert.deepEqual(r, {
    source: 'and$',
    success: true,
    offset: 3,
    value: undefined,
  });
});

test('and$ sad', () => {
  const r = and$(lit('xy'))(mkState('abcdef', 0));
  assert.equal(r.source, 'and$');
  assert.equal(r.success, false);
  assert.equal(r.offset, 0);
  assert.equal(r.error.errorSource, 'and$');
});

test('and$ sad: different offset', () => {
  const r = and$(lit('xy'))(mkState('abcdef', 3));
  assert.equal(r.source, 'and$');
  assert.equal(r.success, false);
  assert.equal(r.offset, 3);
  assert.equal(r.error.errorSource, 'and$');
});



// not$
test('not$ happy', () => {
  const r = not$(lit('xyz'))(mkState('abcdef', 0));
  assert.deepEqual(r, {
    source: 'not$',
    success: true,
    offset: 0,
    value: undefined,
  });
});

test('not$ happy: different offset', () => {
  const r = not$(lit('xyz'))(mkState('abcdef', 3));
  assert.deepEqual(r, {
    source: 'not$',
    success: true,
    offset: 3,
    value: undefined,
  });
});

test('not$ sad', () => {
  const r1 = not$(lit('abc'))(mkState('abcdef', 0));
  assert.equal(r1.source, 'not$');
  assert.equal(r1.success, false);
  assert.equal(r1.offset, 0);
  assert.equal(r1.error.errorSource, 'not$');

  const r2 = not$(lit(''))(mkState('abc', 0));
  assert.equal(r2.source, 'not$');
  assert.equal(r2.success, false);
  assert.equal(r2.offset, 0);
  assert.equal(r2.error.errorSource, 'not$');
});

test('not$ sad: different offset', () => {
  const r = not$(lit('def'))(mkState('abcdef', 3));
  assert.equal(r.source, 'not$');
  assert.equal(r.success, false);
  assert.equal(r.offset, 3);
  assert.equal(r.error.errorSource, 'not$');
});


// TODO ========================================================== Result.source
// many

test('many happy', () => {
  const r1 = many(lit('ab'))(mkState('abababx', 0));
  assert.deepEqual(r1, {
    source: 'many',
    success: true,
    offset: 6,
    value: [
      {source: 'lit', success: true, offset: 2, value: 'ab'},
      {source: 'lit', success: true, offset: 4, value: 'ab'},
      {source: 'lit', success: true, offset: 6, value: 'ab'},
    ],
  });
});

test('many happy: different offset', () => {
  const r = many(lit('ab'))(mkState('abababx', 2));
  assert.deepEqual(r, {
    source: 'many',
    success: true,
    offset: 6,
    value: [
      {source: 'lit', success: true, offset: 4, value: 'ab'},
      {source: 'lit', success: true, offset: 6, value: 'ab'},
    ],
  });
});

test('many sad', () => {
  const r = many(lit('xy'))(mkState('abababx', 0));
  assert.deepEqual(r, {
    source: 'many',
    success: true, // this must be true
    offset: 0,
    value: [],
  });
});

test('many sad: different offset', () => {
  const r = many(lit('xy'))(mkState('abababx', 2));
  assert.deepEqual(r, {
    source: 'many',
    success: true, // this must be true
    offset: 2,
    value: [],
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

test('many sad: should throw in case of max attempt violation.', () => {
  const r1 = many(lit('ab'), 3)(mkState('abababx', 0));
  assert.deepEqual(r1, {
    source: 'many',
    success: true,
    offset: 6,
    value: [
      {source: 'lit', success: true, offset: 2, value: 'ab'},
      {source: 'lit', success: true, offset: 4, value: 'ab'},
      {source: 'lit', success: true, offset: 6, value: 'ab'},
    ],
  });

  assert.throws(
    () => many(lit('ab'), 2)(mkState('abababx', 0)),
    Error,
  );

  const r2 = many(lit('x'), 0)(mkState('abc', 0));
  assert.deepEqual(r2, {
    source: 'many',
    success: true,
    offset: 0,
    value: [],
  });

  assert.throws(
    () => many(lit('a'), 0)(mkState('aaa', 0)),
    Error,
  );

  const r3 = many(lit('ab'), 1)(mkState('abc', 0));
  assert.deepEqual(r3, {
    source: 'many',
    success: true,
    offset: 2,
    value: [{source: 'lit', success: true, offset: 2, value: 'ab'}],
  });
});



// many1

test('many1 happy: at least 1 attemp succeeds', () => {
  const r1 = many1(lit('ab'))(mkState('abcabc', 0));
  assert.deepEqual(r1, {
    source: 'many1',
    success: true,
    offset: 2,
    value: [
      {source: 'lit', success: true, offset: 2, value: 'ab'}
    ],
  });
});

test('many1 happy: success just after max threshold', () => {
  const r1 = many1(lit('ab'), 1)(mkState('ababc', 0));
  assert.deepEqual(r1, {
    source: 'many1',
    success: true,
    offset: 4,
    value: [
      {source: 'lit', success: true, offset: 2, value: 'ab'},
      {source: 'lit', success: true, offset: 4, value: 'ab'},
    ],
  });
});

test('many1 sad: 0 maches', () => {
  const r1 = many1(lit('xy'))(mkState('abababx', 0));
  assert.deepEqual(r1, {
    source: 'many1',
    success: false, // many1 should be false in contrast to many
    offset: 0,
    error: {
      errorSource: 'many1',
      errorOffset: undefined,
      expect: undefined,
      actual: undefined,
    },
  });
});

test('many1 sad: loop', () =>
  assert.throws(
    () => many1(and$(lit('ab')))(mkState('abababc', 0))
  ),
  Error,
);

test('many1 sad: failure just after max attempt', () =>
  assert.throws(
    () => many1(and$(lit('ab')), 2)(mkState('abababc', 0))
  ),
  Error,
);
