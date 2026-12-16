//@ts-check
/// <reference path="./vscode-v1.151.0.d.ts" />
/// <reference lib="esnext.iterator" />


/**
 * @typedef {Readonly<{
 *   text       : vscode.TextEditorDecorationType,
 *   heading    : vscode.TextEditorDecorationType,
 *   bold       : vscode.TextEditorDecorationType,
 *   italic     : vscode.TextEditorDecorationType,
 *   code       : vscode.TextEditorDecorationType,
 *   list       : vscode.TextEditorDecorationType,
 *   listBold   : vscode.TextEditorDecorationType,
 *   listItalic : vscode.TextEditorDecorationType,
 *   listCode   : vscode.TextEditorDecorationType,
 * }>} DecorationTypes
 *
 * @typedef {{
 *   text       : Array<vscode.Range>,
 *   heading    : Array<vscode.Range>,
 *   bold       : Array<vscode.Range>,
 *   italic     : Array<vscode.Range>,
 *   code       : Array<vscode.Range>,
 *   list       : Array<vscode.Range>,
 *   listBold   : Array<vscode.Range>,
 *   listItalic : Array<vscode.Range>,
 *   listCode   : Array<vscode.Range>,
 * }} Result
 *
 * @typedef {{
 *   kind  : keyof Result,
 *   start : number,
 *   end   : number,
*  }} MyRange
 */


const vscode = require('vscode');


/**
 * @type {DecorationTypes}
 */
const decorationTypes = {
  text: vscode.window.createTextEditorDecorationType({
    color: '#777',
  }),
  heading: vscode.window.createTextEditorDecorationType({
    fontWeight: 'bold',
    color: '#569CD6',
  }),
  list: vscode.window.createTextEditorDecorationType({
    color: '#977a1b',
  }),
  listBold: vscode.window.createTextEditorDecorationType({
    // color: '#c9a11c',
    fontWeight: 'bold',
  }),
  listItalic: vscode.window.createTextEditorDecorationType({
    // color: '#c9a11c',
    fontStyle: 'italic',
  }),
  listCode: vscode.window.createTextEditorDecorationType({
    // color: '#CE9178',
  }),
  bold: vscode.window.createTextEditorDecorationType({
    fontWeight: 'bold',
  }),
  italic: vscode.window.createTextEditorDecorationType({
    fontStyle: 'italic',
  }),
  code: vscode.window.createTextEditorDecorationType({
    color: '#CE9178',
  }),
};


/** Lean の行コメントから Markdown 領域を抽出する。
 * @param {vscode.TextDocument} document
 * @returns {Array<Array<{text: string, offset: number}>>}
 */
function extractMarkdownBlocks(document) {
  const source = document.getText();
  const blocks = [];

  // ブロック形式: /-md ... -/
  const blockRegex = /\/-md\b([\s\S]*?)-\//g;
  let match;

  while ((match = blockRegex.exec(source)) !== null) {
    const bodyStart = match.index + match[0].indexOf(match[1]);
    const body = match[1];
    const lines = body.split('\n');
    let offset = bodyStart;

    const blockLines = [];
    for (const text of lines) {
      blockLines.push({ text, offset });
      offset += text.length + 1;
    }

    blocks.push(blockLines);
  }

  // 行形式: --md ... --/md
  let active = false;
  let lineLines = [];

  for (let lineNumber = 0; lineNumber < document.lineCount; lineNumber++) {
    const line = document.lineAt(lineNumber);
    const marker = line.text.match(/^\s*--\s*(\/?md)\s*$/);

    if (marker) {
      if (marker[1] === 'md') {
        active = true;
        lineLines = [];
      } else if (active) {
        blocks.push(lineLines);
        active = false;
        lineLines = [];
      }
      continue;
    }

    if (!active) continue;

    const comment = line.text.match(/^(\s*)--(?: ?)(.*)$/);

    if (comment) {
      const prefixLength =
        comment[1].length + 2 +
        (line.text[comment[1].length + 2] === ' ' ? 1 : 0);

      lineLines.push({
        text: comment[2],
        offset: document.offsetAt(
          new vscode.Position(lineNumber, prefixLength)
        ),
      });
    } else if (line.text.trim() === '') {
      lineLines.push({
        text: '',
        offset: document.offsetAt(
          new vscode.Position(lineNumber, line.text.length)
        ),
      });
    } else {
      blocks.push(lineLines);
      active = false;
      lineLines = [];
    }
  }

  if (active) blocks.push(lineLines);

  return blocks;
}


/**
 * @param {vscode.TextDocument} document
 * @param {Result} result
 * @param {keyof Result} kind
 * @param {number} start
 * @param {number} end
 * @returns {void}
 */
function addRange(document, result, kind, start, end) {
  result[kind].push(
    new vscode.Range(
      document.positionAt(start),
      document.positionAt(end)
    )
  );
}


/**
 * @param {vscode.TextDocument} document
 * @param {Array<{text: string, offset: number }>} lines
 * @param {Result} result
 */
function analyzeBlock(document, lines, result) {
  const nonEmpty = lines
    .filter(line => line.text.trim().length > 0)
    .map(line => (line.text.match(/^[ \t]*/) || [''])[0].length);

  const commonIndent = nonEmpty.length
    ? Math.min(...nonEmpty)
    : 0;

  for (const line of lines) {
    const text = line.text;
    const leading = (text.match(/^[ \t]*/) || [''])[0].length;
    const indent = Math.min(commonIndent, leading);

    const content = text.slice(indent);
    const base = line.offset + indent;

    const heading = content.match(/^[ \t]*(#{1,6})[ \t]+(.+?)\s*#*$/);

    if (heading) {
      const start = base + heading[0].indexOf('#');
      addRange(
        document,
        result,
        'heading',
        start,
        base + heading[0].length
      );
      continue;
    }

    const list = content.match(/^([ \t]*)([-*+]|\d+[.)])[ \t]+/);

    if (list) {
      const listStart = base + list[1].length;
      const listEnd = base + content.length;

      addInline(document, content, base, result, true);

      const inlineRanges = findInlineRanges(content);

      let cursor = listStart;

      for (const range of inlineRanges) {
        const start = base + range.start;
        const end = base + range.end;

        if (cursor < start) {
          addRange(document, result, 'list', cursor, start);
        }

        cursor = Math.max(cursor, end);
      }

      if (cursor < listEnd) {
        addRange(document, result, 'list', cursor, listEnd);
      }

      continue;
    }

    const inlineRanges = findInlineRanges(content);

    let cursor = 0;

    for (const range of inlineRanges) {
      if (cursor < range.start) {
        addRange(
          document,
          result,
          'text',
          base + cursor,
          base + range.start
        );
      }

      cursor = Math.max(cursor, range.end);
    }

    if (cursor < content.length) {
      addRange(
        document,
        result,
        'text',
        base + cursor,
        base + content.length
      );
    }

    addInline(document, content, base, result);
  }
}


/**
 * @param {string} text
 * @returns {Array<MyRange>}
 */
function findInlineRanges(text) {
  /**@type {Array<MyRange>} */
  const ranges = [];
  const codeRegex = /`([^`]+)`/g;

/**@type {Array<{kind: keyof Result, regex: RegExp}>} */
  const emphasisPatterns = [
    {
      kind: 'bold',
      regex: /\*\*(.+?)\*\*|__(.+?)__/g,
    },
    {
      kind: 'italic',
      regex: /(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)|(?<!_)_(?!_)(.+?)(?<!_)_(?!_)/g,
    },
  ];

  // 先にコード範囲を確定する。
  const codeRanges = [];

  for (const match of text.matchAll(codeRegex)) {
    /**@type {MyRange} */
    const range = {
      kind: 'code',
      start: match.index,
      end: match.index + match[0].length,
    };

    codeRanges.push(range);
    ranges.push(range);
  }

  // コード範囲の外側だけを強調記法の解析対象にする。
  let segmentStart = 0;

  for (const code of codeRanges) {
    if (segmentStart < code.start) {
      const segment = text.slice(segmentStart, code.start);

      for (const { kind, regex } of emphasisPatterns) {
        for (const match of segment.matchAll(regex)) {
          ranges.push({
            kind,
            start: segmentStart + match.index,
            end: segmentStart + match.index + match[0].length,
          });
        }
      }
    }

    segmentStart = code.end;
  }

  if (segmentStart < text.length) {
    const segment = text.slice(segmentStart);

    for (const { kind, regex } of emphasisPatterns) {
      for (const match of segment.matchAll(regex)) {
        ranges.push({
          kind,
          start: segmentStart + match.index,
          end: segmentStart + match.index + match[0].length,
        });
      }
    }
  }

  return ranges.sort((a, b) => a.start - b.start);
}


/**
 * @param {vscode.TextDocument} document
 * @param {string} text
 * @param {number} base
 * @param {Result} result
 * @param {boolean} [inList=false]
 * @returns {void} // TODO
 */
function addInline(document, text, base, result, inList = false) {
  const ranges = findInlineRanges(text);

  for (const range of ranges) {
    const kind =
      /**@type {keyof Result} */
      (inList
      ? `list${range.kind[0].toUpperCase()}${range.kind.slice(1)}`
      : range.kind);

    addRange(
      document,
      result,
      kind,
      base + range.start,
      base + range.end
    );
  }
}


/**
 * @param {vscode.TextEditor | undefined} editor
 */
function update(editor) {
  if (!editor) return;
  if (!['lean', 'lean4'].includes(editor.document.languageId)) return;

  /** @type {Result} */
  const result = {
    text: [],
    heading: [],
    list: [],
    bold: [],
    italic: [],
    code: [],
    listBold: [],
    listItalic: [],
    listCode: [],
  };

  const blocks = extractMarkdownBlocks(editor.document);

  for (const block of blocks) {
    analyzeBlock(editor.document, block, result);
  }

  const buff =
    /**@type {Array<[keyof DecorationTypes, vscode.TextEditorDecorationType]>}*/
    (Object.entries(decorationTypes));

  for (const [kind, decoration] of buff) {
    editor.setDecorations(decoration, result[kind]);
  }
}


/**
 * @param {vscode.ExtensionContext} context
 */
function activate(context) {
  context.subscriptions.push(
    ...Object.values(decorationTypes),
    vscode.window.onDidChangeActiveTextEditor(update),
    vscode.workspace.onDidChangeTextDocument(event => {
      const editor = vscode.window.activeTextEditor;

      if (editor && editor.document === event.document) {
        update(editor);
      }
    })
  );

  update(vscode.window.activeTextEditor);
}


function deactivate() { }


module.exports = {
  activate,
  deactivate,
};
