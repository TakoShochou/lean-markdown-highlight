//@ts-check



const log = console.log.bind(null, '[parser info]');
const elog = console.error.bind({}, '[parser error]');



/**
 * @typedef {{
 *   input : string,
 *   offset: number,
 * }} State
 */

/**
 * @typedef {   'lit'   | 'regex'
 *   | 'seq2' | 'seq'
 *   | 'or'   | 'and$'  | 'not$'
 *   | 'many' | 'many1' | 'option'
 * } ParserName
 */
/**
 * @template A
 * @typedef {{
 *   source : ParserName,
 *   success: true,
 *   offset : number,
 *   value  : A,
 * } | {
  *  source: ParserName,
 *   success: false,
 *   offset: number,
 *   error: ParseError,
 * }} Result<A>
 */

/**
 * @typedef {{
 *   errorSource: ParserName,
 *   errorOffset?: number;
 *   expect?: Array<string>,
 *   actual?: string,
 * }} ParseError
 */

/**
 * @template A
 * @typedef {(s: State) => Result<A>} Parser<A>
 */

/**
 * @typedef {{value: string}} Error
 */

/**
 * terminal
 *
 * @param {string} a
 * @returns {Parser<string>}
 */
const lit = a => s => {
  if (s.input.startsWith(a, s.offset))
    return mkResultOk('lit', s.offset + a.length, a);
  return mkResultNg('lit', s.offset, 'lit');
};

/**
 * regular expression for terminal
 *
 * matches a regular expression pattern at the offset.
 * the pattern should be string, and not include flags.
 * '^' is automatically paired with the pattern.
 *
 * @param {string} pattern
 * @returns {Parser<string>}
 */
const regex = pattern => s => {
  const r = new RegExp('^'.concat(pattern));
  const m = r.exec(s.input.slice(s.offset));
  if (m === null)
      return mkResultNg('regex', s.offset, 'regex');
  return mkResultOk('regex', s.offset + m[0].length, m[0]);
};

/**
 * sequence
 *
 * @template A
 * @template B
 * @type {(a: Parser<A>) => (b: Parser<B>) => Parser<[Result<A>, Result<B>]>}
 */
const seq2 = a => b => s => {
  const ra = a(s);
  if (ra.success === false)
      return mkResultNg('seq2', s.offset, 'seq2');
  const s1 = mkState(s.input, ra.offset);
  const rb = b(s1);
  if (rb.success === false)
    return mkResultNg('seq2', s.offset, 'seq2');
  return mkResultOk('seq2', rb.offset, [ra, rb]);
};

/**
 * variadic sequence
 *
 * this doesn't produce its own result but returns folded seq2 results.
 * because of this, result AST doesn't contain seq but folded seq2.
 *
 * @param  {...Parser<*>} ps
 * @returns {Parser<[...*]>}
 */
const seq = (...ps) => ps.reduce((acc, p) => seq2(acc)(p));

/**
 * early win choice
 *
 * @template A
 * @template B
 * @type {(a: Parser<A>) => (b: Parser<B>) => Parser<Result<A>|Result<B>>}
 */
const or = a => b => s => {
  const ra = a(s);
  if (ra.success)
    return mkResultOk('or', ra.offset, ra);
  const rb = b(s);
  if (rb.success)
    return mkResultOk('or', rb.offset, rb);
  return mkResultNg('or', s.offset, 'or');
};

/**
 * peek and
 *
 * this doesn't consume input.
 *
 * @template A
 * @type {(a: Parser<A>) => Parser<void>}
 */
const and$ = a => s => {
  const ra = a(s);
  return ra.success
    ? mkResultOk('and$', s.offset, undefined)
    : mkResultNg('and$', s.offset, 'and$');
}

/**
 * peek not
 *
 * this doesn't consume input.
 *
 * @template A
 * @type {(a: Parser<A>) => Parser<void>}
 */
const not$ = a => s => {
  const ra = a(s);
  return ra.success
    ? mkResultNg('not$', s.offset, 'not$')
    : mkResultOk('not$', s.offset, undefined);
}

/**
 * many (0 matching succeeds)
 *
 * this always returns success as true.
 * this, however, may throw in case of loop and max attempt.
 * if max = 3, and input is 'ababab' with offset 0, many(lit('ab')) succeeds.
 * but under the same conditions, except for max = 2, many(lit('ab')) throws.
 * this behavior is required to distinguish max attempt violation from normal
 * termination: normal termination occurs when attempt max + 1 fails, after
 * exactly max successful matches.
 *
 * @template A
 * @param {Parser<A>} a
 * @param {number} [max=10]
 * @returns {Parser<Array<Result<A>>>}
 * @throws {Error}
 */
const many = (a, max = 10) => {
  if (!Number.isSafeInteger(max))
      throw new Error(`many: invalid argument max=${max}`);
  if (max < 0) throw new Error(`many: invalid argument max=${max}`);

  /** @type {(s: State, n: number, v: Array<Result<A>>) => Result<Array<Result<A>>>} */
  const go = (s, n, v) => {
    const ra = a(s);
    if(!ra.success)
      return mkResultOk('many', s.offset, v);
    if(ra.offset === s.offset)
      throw new Error(`many: loop detected. value=${ra.value} input=${s.input}`);
    if(n >= max) {
      throw new Error(`many: max attempt reached. value=${ra.value} input=${s.input}`);
    }

    return go(mkState(s.input, ra.offset), n + 1, [...v, ra]);
  };

  return s => go(s, 0, []);
};

/**
 * many (at least 1 matching succeeds)
 *
 * this returns success as false if it fails in contrast to many.
 *
 * @template A
 * @param {Parser<A>} a
 * @param {number} [max=10]
 * @returns {Parser<Array<Result<A>>>}
 */
const many1 = (a, max = 10) => s => {
  if (!Number.isSafeInteger(max))
    throw new Error(`many: invalid argument max=${max}`);
  if (max < 0) throw new Error(`many: invalid argument max=${max}`);

  const ra = a(s);
  if (ra.success === false) return mkResultNg('many1', s.offset, 'many1');

  /** @type {(s: State, n: number, v: Array<Result<A>>) => Result<Array<Result<A>>>} */
  const go = (s1, n, v) => {
    const r1 = a(s1);
    if(!r1.success) return mkResultOk('many1', s1.offset, v);
    if(r1.offset === s1.offset)
      throw new Error(`many: loop detected. value=${r1.value} input=${s1.input}`);
    if(n >= max) {
      throw new Error(`many: max attempt reached. max=${max} value=${r1.value} input=${s1.input}`);
    }

    return go(mkState(s1.input, r1.offset), n + 1, [...v, r1]);
  };

  const s1 = mkState(s.input, ra.offset);
  return go(s1, 1, [ra]);
}

/**
 *
 * @template A
 * @param {Parser<A>} a
 * @returns {Parser<Result<A>>}
 */
const option = a => s => {
  // TODO
  return mkResultNg('option', 0, 'option');
}

/**
 * @template A
 * @template B
 * @param {Parser<A>} p
 * @param {(_: A) => B} f
 * @returns {Parser<B>}
 */
const map = (p, f) => ({

});


/**
 *
 * @param {string} input
 * @param {number} [offset=0]
 * @returns {State}
 */
function mkState(input, offset = 0) {
  return {
    input,
    offset,
  };
}

/**
 * @template A
 * @param {ParserName} source
 * @param {number} offset
 * @param {A} value
 * @returns {Result<A>}
 */
function mkResultOk(source, offset, value) {
  return {
    source,
    success: true,
    offset,
    value,
  }
}

/**
 * @template A
 * @param {ParserName} source
 * @param {number} offset
 * @param {ParserName} errorSource
 * @param {number=} errorOffset
 * @param {Array<string>=} expect
 * @param {string=} actual
 * @returns {Result<A>}
 */
function mkResultNg(source, offset , errorSource, errorOffset, expect, actual) {
  const error = {
    errorSource,
    errorOffset,
    expect,
    actual,
  };
  return {
    source,
    success: false,
    offset,
    error,
  };
}

/**
 * @template A
 * @param {Parser<A>} parser
 * @param {string} input
 * @returns {Result<A>}
 * @throws {Error}
 */
function parse(parser, input) {
  return parser(mkState(input, 0));
}

export {
  lit,
  regex,
  seq2,
  seq,
  or,
  and$,
  not$,
  many,
  many1,
  mkState,
  parse,
}
