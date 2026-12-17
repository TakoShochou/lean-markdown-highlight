//@ts-check



/**
 * @typedef {{
 *   input : string,
 *   offset: number,
 * }} State
 *
 * @typedef {{
 *   success: boolean,
 *   offset : number,
 *   value : string,
 * }} Result
 *
 * @typedef {(s: State) => Result} Parser
 *
 * @typedef {{value: string}} Error
 */

/**
 * terminal
 *
 * @param {string} a
 * @returns {Parser}
 */
const lit = a => s => {
  if (s.input.startsWith(a, s.offset))
    return mkResult(true, s.offset + a.length, a);
  return mkResult(false, s.offset, '');
};

/**
 * regular expression for terminal
 *
 * matches a regular expression pattern at the offset.
 * the pattern should be string, and not include flags.
 * '^' is automatically paired with the pattern.
 * @param {string} pattern
 * @returns {Parser}
 */
const regex = pattern => s => {
  const r = new RegExp('^'.concat(pattern));
  const m = r.exec(s.input.slice(s.offset));
  if (m === null)
      return mkResult(false, s.offset, '');
  return mkResult(true, s.offset + m[0].length, m[0]);
};

/**
 * sequence
 *
 * @type {(a: Parser) => (b: Parser) => Parser}
 */
const seq2 = a => b => s => {
  const ra = a(s);
  if (ra.success === false)
      return mkResult(false, s.offset, '');
  const s1 = mkState(s.input, ra.offset);
  const rb = b(s1);
  if (rb.success === false)
    return mkResult(false, s.offset, '');
  return mkResult(true, rb.offset, ra.value + rb.value);
};

/**
 * variadic sequence
 * @param  {...Parser} ps
 * @returns {Parser}
 */
const seq = (...ps) => ps.reduce((acc, p) => seq2(acc)(p));

/**
 * early win choice
 * @type {(a: Parser) => (b: Parser) => Parser}
 */
const or = a => b => s => {
  const ra = a(s);
  if (ra.success)
    return mkResult(true, ra.offset, ra.value);
  const rb = b(s);
  if (rb.success)
    return mkResult(true, rb.offset, rb.value);
  return mkResult(false, s.offset, '');
};

/**
 * peek and
 * this doesn't consume input.
 * @type {(a: Parser) => Parser}
 */
const and$ = a => s => {
  const ra = a(s);
  return mkResult(ra.success, s.offset, '');
}

/**
 * peek not
 * this doesn't consume input.
 * @type {(a: Parser) => Parser}
 */
const not$ = a => s => {
  const ra = a(s);
  return mkResult(!ra.success, s.offset, '');
}

/**
 * many (0 matching succeeds)
 * this always returns success as true.
 * if max = 2 and input is 'ababab' with offset 0, many(lit('ab')) succeeds.
 * but under the same condition except for max = 1, many(lit('ab')) fails.
 * this behavior is required to distinguish TODO from TODO.
 * @param {Parser} a
 * @param {number} [max=10]
 * @returns {Parser}
 */
const many = (a, max = 10) => {
  if (!Number.isSafeInteger(max))
      throw new Error(`many: invalid argument max=${max}`);
  if (max < 0) throw new Error(`many: invalid argument max=${max}`);

  /** @type {(s: State, n: number, v: string) => Result} */
  const go = (s, n, v) => {
    const ra = a(s);
    if(!ra.success)
      return mkResult(true, s.offset, v);
    if(ra.offset === s.offset)
      throw new Error(`many: loop detected. value=${ra.value} input=${s.input}`);
    if(n >= max) {
      throw new Error(`many: max attempt reached. value=${ra.value} input=${s.input}`);
    }

    return go(mkState(s.input, ra.offset), n + 1, v.concat(ra.value));
  };

  return s => go(s, 0, '');
};

/**
 * many (at least 1 matching succeeds)
 * this always returns success as true.
 * @param {Parser} a
 * @param {number} [max=10]
 * @returns {Parser}
 */
const many1 = (a, max = 10) => s => {
  return mkResult(false, s.offset, '');
}

function option(a) {

}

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
 *
 * @param {boolean} success
 * @param {number} offset
 * @param {string} value
 * @returns {Result}
 */
function mkResult(success, offset, value) {
  return {
    success,
    offset,
    value,
  }
}

/**
 *
 * @param {string} value
 * @returns {Error}
 */
function mkError(value) {
  return {
    value,
  };
}

/**
 * @param {Parser} parser
 * @param {string} input
 * @returns {Result | Error}
 */
function parse(parser, input) {
  try {
    return parser(mkState(input, 0));
  } catch (e) {
    return mkError(`[PARSE ERROR] ${e}`);
  }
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
  mkState,
  parse,
}
