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
 * if a parser that doesn't progress the offset like and$ is passed to the argument,
 * many detects loop then throws.
 *
 * @template A
 * @param {Parser<A>} a
 * @returns {Parser<Array<Result<A>>>}
 */
const many = (a) => {
  /**
   * @param {Array<Result<A>>} v
   * @returns {Parser<Array<Result<A>>>}
   */
  const go = v => s1 => {
    const r1 = a(s1);
    const s2 = mkState(s1.input, r1.offset);
    if (r1.success === false) return mkResultOk('many', s1.offset, v);
    if(r1.offset === s1.offset)
      throw new Error(`many: loop detected. source=${r1.source} input=${s1.input}`);
    return go([...v, r1])(s2);
  };
  return go([]);
};

/**
 * optional combinator
 *
 * if parser a succeeds, option succeeds and progress the offset in accordance
 * with a'a offset.
 * if parser a fails, option succeeds but the offset doesn't progress.
 * @template A
 * @param {Parser<A>} a
 * @returns {Parser<Result<A>>}
 */
const option = a => s => {
  const r = a(s);
  return r.success
    ? mkResultOk('option', r.offset, r)  // offset = r
    : mkResultOk('option', s.offset, r); // offset = s
}

/**
 * @template A
 * @template B
 * @param {(_: A) => B} f
 * @returns {(a: Result<A>) => Result<B>}
 */
const map = f => a => {
  if (a.success) return mkResultOk(a.source, a.offset, f(a.value));
  return a;
};

/**
 * @template A
 * @param {Result<A>} a
 * @returns {A | undefined}
 */
const extract = a => a.success ? a.value : undefined;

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
  option,
  map,
  extract,
  mkState,
  mkResultOk,
  mkResultNg,
  parse,
}
