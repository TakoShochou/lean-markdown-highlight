# Lean Markdown Highlight

When writing documentation and mathematical notes in Lean comments, deeply indented Markdown structures can interfere with Lean's comment syntax. As a result, Markdown formatting such as headings and lists may not be highlighted correctly.

**Lean Markdown Highlight** addresses this issue by providing Markdown syntax highlighting in explicitly marked Lean comments, allowing structured notes to remain readable even when Markdown syntax is deeply indented.

## Features

The following Markdown syntax is supported:

- Headings (`#` to `######`)
- Lists (unordered and ordered)
- **Bold** (`**text**`, `__text__`)
- *Italic* (`*text*`, `_text_`)
- Inline code (`` `code` ``)

## Usage

### Block Comments

Start a Markdown block with `/-md` and terminate it with `-/`.

```lean
/-md
# Group Theory

A group `(G, *)` satisfies the following properties:

- **Closure**
- **Associativity**
- *Identity element*
- *Inverse element*

The multiplication operation is written as `*`.
-/

def example := 1
```

### Line Comments

Start a Markdown block with `--md` and terminate it with `--/md`.

```lean
--md
-- # Group Theory
--
-- A group `(G, *)` satisfies the following properties:
--
-- - **Closure**
-- - **Associativity**
-- - *Identity element*
-- - *Inverse element*
--/md

def example := 1
```

## Requirements

- Visual Studio Code 1.105.0 or later
- [Lean 4 extension](https://marketplace.visualstudio.com/items?itemName=leanprover.lean4)

## Build and Install

Clone the repository:

```bash
git clone https://github.com/TakoShochou/lean-markdown-highlight.git
cd lean-markdown-highlight
```

Package the extension:

```bash
just build
```

Install the generated VSIX:

```bash
just install
```

Restart VS Code or run **Developer: Reload Window**.

## License

See [LICENSE](LICENSE).
