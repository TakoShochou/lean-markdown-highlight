name := "lean-markdown-highlight"
version := "0.0.1"
target := name + "-" + version + ".vsix"

[group('devenv')]
install-jestrunner:
  code --install-extension firsttris.vscode-jest-runner

[group('dev')]
build:
  npx @vscode/vsce package

[group('dev')]
install:
  code --install-extension {{target}}

[group('markdown')]
test-markdown:
  node --test ./src/markdown.test.js

[group('parser')]
example:
  node ./src/parser.example.js

[group('parser')]
test-parser:
  node --test ./srcparser.test.js
