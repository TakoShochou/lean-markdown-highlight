/**
 * @typedef {{
 *   text   : string,
 *   offset : number
 * }} BlockItem
 */



/** Lean のコメントから Markdown 領域を抽出する。
 * ブロック形式: /-md ... -/
 * @param {string} doc
 * @returns {Array<Array<BlockItem>>}
 */
function extractMarkdownBlocks(doc) {
  return doc.matchAll(/\/-md\b([\s\S]*?)-\//g) // 文書全体を線形に解析する。
    .map(match => {
      // match[0] : /-mdからはじまって-/で終わるまでの文字列
      // match[1] : /-mdと-/の間にある文字列（改行含む）
      const bodyStart = match.index + '/-md'.length;

      /**
       * @param {[Array<BlockItem>, number]} _
       * @param {string} text
       * @returns {[Array<BlockItem>, number]}
      */
      const f = ([acc, offset], text) =>
        [[...acc, {text, offset}], offset + text.length + 1];

      return match[1].split(/\r?\n/).reduce(f, [[], bodyStart])[0];
    }).toArray();
}




const handleLineCommentHead = (currBlock, blocks, line, lineNumber) => {
  const text = line; // TODO
  const pos = new vscode.Position(lineNumber, 0); // TODO
  const offset = document.offsetAt(pos);
  /** @type {BlockItem} */
  const item = {text, offset};
  return currBlock.length > 0
    ? [[...blocks, currBlock], [item], true]
    : [blocks, [item], true]; // --md line should be included
};

const handleActiveLineComment = (currBlock, blocks, line, lineNumber) => {
  const text = line; // TODO
  const pos = new vscode.Position(lineNumber, 0) // TODO
  const offset = document.offsetAt(pos);
  /** @type {BlockItem} */
  const item = {text, offset};
  return [blocks, [...currBlock, item], true];
};

const handleActiveEmptyLine = (currBlock, blocks, line, lineNumber) => {
  const pos = new vscode.Position(lineNumber, line.length);
  const offset = document.offsetAt(pos);
  /** @type {BlockItem} */
  const item = {text: '', offset};
  return [blocks, [...currBlock, item], true];
};

/** Lean のコメントから Markdown 領域を抽出する。
 * 行形式: --md ... --/md
 * @param {vscode.TextDocument} document
 * @returns {Array<Array<BlockItem>>}
 */
function extractMarkdownLines (document) {
  /**
   * @param {[lines: Array<BlockItem>, currBlock: Array<BlockItem>, isActive: boolean]} _
   * @param {string} line
   * @param {number} lineNumber
   * @returns {[Array<Array<BlockItem>>, Array<BlockItem>, boolean]}
   */
  const storeLines = ([blocks, currBlock, isActive], line, lineNumber) => {

    // --md, --/md, md中の--を検出する。
    const isLineCommentHead = /--md(?:\s|$)/.test(line);
    const isLineCommentLast = /--\/md(?:\s|$)/.test(line);
    const isLineComment = /--/.test(line);

    // アクティブ状態開始、currBlock初期化（要素追加）
    if (isLineCommentHead)
      return handleLineCommentHead(blocks, line, lineNumber);

    // merge currBlock to blocks, reset currBlock
    if (isActive && isLineCommentLast)
      return [[...blocks, currBlock], [], false];

    // early return if inactive
    if (isActive === false) return [blocks, currBlock, isActive];

    // アクティブ中の--行はcurrBlockに追加する
    if (isLineComment)
      return handleActiveLineComment(currBlock, blocks, line, lineNumber);

    // アクティブ中の空行はcurrBlockに追加する
    if (line.trim() === '')
      return handleActiveEmptyLine(currBlock, blocks, line, lineNumber);

    // 暗黙のブロックの終了
    // それ以外のアクティブはblocksにcurrBlockを追加し、アクティブ状態とcurrBlockはリセット
    return [[...blocks, currBlock], [], false];
  };

  const lines = document.getText().split(/\r?\n/); // 行ごとに解析する。
  const [blocks, block, isActive] = lines.reduce(storeLines, [[], [], false]);
  return isActive
    ? [...blocks, block]
    : blocks;
} // function extractMarkdownLines







export {
  extractMarkdownBlocks,
  extractMarkdownLines,
}
