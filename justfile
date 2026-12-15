name := "lean-markdown-highlight"
version := "0.0.1"
target := name + "-" + version + ".vsix"

build:
  npx @vscode/vsce package

install:
  code --install-extension {{target}}
