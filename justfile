name := "lean-markdown-highlight"
version := "0.0.1"
target := name + "-" + version + ".vsix"

[group('example')]
example:
  node ./parser.example.js

[group('dev')]
build:
  npx @vscode/vsce package

[group('dev')]
test:
  node --test parser.test.js

[group('dev')]
install:
  code --install-extension {{target}}

[group('devenv')]
install-jestrunner:
  code --install-extension firsttris.vscode-jest-runner
