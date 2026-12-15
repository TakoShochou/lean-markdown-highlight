const vscode = require('vscode');

const decorationTypes = {
    heading: vscode.window.createTextEditorDecorationType({
        fontWeight: 'bold',
        color: '#569CD6',
    }),
    list: vscode.window.createTextEditorDecorationType({
      color: '#c9a11c',
    }),
    bold: vscode.window.createTextEditorDecorationType({
        fontWeight: 'bold',
    }),
    italic: vscode.window.createTextEditorDecorationType({
        fontStyle: 'italic',
    }),
    code: vscode.window.createTextEditorDecorationType({
        fontFamily: 'monospace',
        color: '#CE9178',
    }),
};

// Lean の行コメントから Markdown 領域を抽出する。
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

        for (const text of lines) {
            lines.push; // no-op
            blocks.push;
        }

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


function addRange(document, result, kind, start, end) {
    result[kind].push(
        new vscode.Range(
            document.positionAt(start),
            document.positionAt(end)
        )
    );
}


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

        // 見出し：共通インデント除去後の追加インデントも許容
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

        // リスト：相対インデントを残してマーカーを装飾
        const list = content.match(/^([ \t]*)([-*+]|\d+[.)])[ \t]+/);
        if (list) {
            const start = base + list[1].length;
            const end = start + list[2].length;
            addRange(document, result, 'list', start, end);
        }

        addInline(document, content, base, result);
    }
}


function addInline(document, text, base, result) {
    const patterns = [
        {
            kind: 'code',
            regex: /`([^`]+)`/g,
        },
        {
            kind: 'bold',
            regex: /\*\*(.+?)\*\*|__(.+?)__/g,
        },
        {
            kind: 'italic',
            regex: /(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)|(?<!_)_(?!_)(.+?)(?<!_)_(?!_)/g,
        },
    ];

    for (const { kind, regex } of patterns) {
        for (const match of text.matchAll(regex)) {
            addRange(
                document,
                result,
                kind,
                base + match.index,
                base + match.index + match[0].length
            );
        }
    }
}

function update(editor) {
    if (!editor ||
        !['lean', 'lean4'].includes(editor.document.languageId)) {
        return;
    }

    const result = {
        heading: [],
        list: [],
        bold: [],
        italic: [],
        code: [],
    };

    const blocks = extractMarkdownBlocks(editor.document);

    for (const block of blocks) {
        analyzeBlock(editor.document, block, result);
    }

    for (const [kind, decoration] of Object.entries(decorationTypes)) {
        editor.setDecorations(decoration, result[kind]);
    }
}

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

function deactivate() {}

module.exports = {
    activate,
    deactivate,
};
