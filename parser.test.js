import test from 'node:test';
import assert from 'node:assert/strict';
import {lit, regex, seq2, seq, or, and$, not$, many, option, mkState, mkResultOk, mkResultNg, parse} from './parser.js';
import { dir, log } from 'node:console';
import { sourceMapsEnabled } from 'node:process';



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



// many

test('many: succeeds with zero matches', () => {
  const r = many(lit('a'))(mkState('bbb', 0));

  assert.deepEqual(r, {
    source: 'many',
    success: true,
    offset: 0,
    value: [],
  });
});

test('many: succeeds with one match', () => {
  const r = many(lit('a'))(mkState('ab', 0));

  assert.deepEqual(r, {
    source: 'many',
    success: true,
    offset: 1,
    value: [
      { source: 'lit', success: true, offset: 1, value: 'a' },
    ],
  });
});

test('many: succeeds with multiple matches', () => {
  const r = many(lit('ab'))(mkState('abababc', 0));

  assert.deepEqual(r, {
    source: 'many',
    success: true,
    offset: 6,
    value: [
      { source: 'lit', success: true, offset: 2, value: 'ab' },
      { source: 'lit', success: true, offset: 4, value: 'ab' },
      { source: 'lit', success: true, offset: 6, value: 'ab' },
    ],
  });
});

test('many: stops when parser fails', () => {
  const r = many(lit('ab'))(mkState('ababac', 0));

  assert.deepEqual(r, {
    source: 'many',
    success: true,
    offset: 4,
    value: [
      { source: 'lit', success: true, offset: 2, value: 'ab' },
      { source: 'lit', success: true, offset: 4, value: 'ab' },
    ],
  });
});

test('many: throws on zero-width success', () => {
  const p = s => ({
    source: 'test',
    success: true,
    offset: s.offset, // no offset progress leads to loop
    value: 'x',
  });

  assert.throws(
    () => many(p)(mkState('abc', 0)),
    Error,
  );

  assert.throws(
    () => many(and$(lit('a')))(mkState('abc', 0)),
    Error,
  );
});

test('many: respects initial offset', () => {
  const r = many(lit('a'))(mkState('xxaab', 2));

  assert.deepEqual(r, {
    source: 'many',
    success: true,
    offset: 4,
    value: [
      { source: 'lit', success: true, offset: 3, value: 'a' },
      { source: 'lit', success: true, offset: 4, value: 'a' },
    ],
  });
});

test('many: restores offset when parser fails after consuming input', () => {
  const p = s => {
    if (s.input[s.offset] === 'a')
      return mkResultOk('test', s.offset + 1, 'a');

    return mkResultNg('test', s.offset + 1, 'unexpected character');
  };

  const r = many(p)(mkState('ab', 0));

  assert.deepEqual(r, {
    source: 'many',
    success: true,
    offset: 1,
    value: [
      { source: 'test', success: true, offset: 1, value: 'a' },
    ],
  });
});

test('many: restores non-zero offset when parser fails after consuming input', () => {
  const p = s => ({
    source: 'test',
    success: false,
    offset: s.offset + 1,
    error: 'unexpected character',
  });

  const r = many(p)(mkState('xab', 1));

  assert.deepEqual(r, {
    source: 'many',
    success: true,
    offset: 1,
    value: [],
  });
});



// option

test('option: combinatee succeeds with offset progress', () => {
  const r1 = option(lit('a'))(mkState('abc', 0));
  assert.deepEqual(r1, {
    source: 'option',
    success: true,
    offset: 1, // do progress
    value: {
      source: 'lit',
      success: true,
      offset: 1,
      value: 'a',
    },
  });
});

test('option: combinatee fails without offset progress', () => {
  const r1 = option(lit(' '))(mkState('abc', 0));
  assert.deepEqual(r1, {
    source: 'option',
    success: true,
    offset: 0, // no progress
    value: {
      source: 'lit',
      success: false,
      offset: 0,
      error: {
        errorSource: 'lit',
        errorOffset: undefined,
        expect: undefined,
        actual: undefined,
      },
    },
  });
});
