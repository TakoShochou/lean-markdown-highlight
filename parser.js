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
 */

/**
 * terminal
 *
 * @param {string} a
 * @returns {(s: State) => Result}
 */
const lit = a => s => {
  if (s.input.startsWith(a, s.offset))
    return ctorResult(true, s.offset + a.length, a);
  return ctorResult(false, s.offset, '');
};

/**
 * sequence
 *
 * @type {(a: Parser) => (b: Parser) => Parser}
 */
const seq = a => b => s => {
  const ra = a(s);
  if (ra.success === false)
      return ctorResult(false, s.offset, '');
  const s1 = ctorState(s.input, ra.offset);
  const rb = b(s1);
  if (rb.success === false)
    return ctorResult(false, s.offset, '');
  return ctorResult(true, rb.offset, ra.value + rb.value);
};

/**
 * early win choice
 * @type {(a: Parser) => (b: Parser) => Parser}
 */
const or = a => b => s => {
  const ra = a(s);
  if (ra.success)
    return ctorResult(true, ra.offset, ra.value);
  const rb = b(s);
  if (rb.success)
    return ctorResult(true, rb.offset, rb.value);
  return ctorResult(false, s.offset, '');
};

/**
 * no consuming and
 * @type {(a: Parser) => Parser}
 */
const and$ = a => s => {
  const ra = a(s);
  return ctorResult(ra.success, s.offset, '');
}

/**
 * no consuming not
 * @type {(a: Parser) => Parser}
 */
const not$ = a => s => {
  const ra = a(s);
  return ctorResult(!ra.success, s.offset, '');
}

function many(a) {

}

function many1(a) {

}

function option(a) {

}

/**
 *
 * @param {string} input
 * @param {number} offset
 * @returns {State}
 */
function ctorState(input, offset) {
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
function ctorResult(success, offset, value) {
  return {
    success,
    offset,
    value,
  }
}

/**
 *
 * @param {string} input
 * @returns {Result}
 */
function parse(input) {
  return ctorResult(false, 0, '');
}

export {
  lit,
  seq,
  or,
  and$,
  not$,
  ctorState,
  ctorResult,
}
