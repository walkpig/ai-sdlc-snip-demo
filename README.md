# snip-cli

Zero-dependency Node CLI for the Snip URL shortener. Requires Node.js ≥ 18.

## Install

```sh
npm link          # makes `snip` available globally via symlink
# or
npm install -g .
```

## Commands

```
snip add <url>    Shorten a URL — prints the short link
snip ls           List all links (code, hit count, original URL)
snip open <code>  Open a short link in your default browser
snip help         Show help
```

## Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| `SNIP_API` | `http://localhost:3000` | Base URL of the Snip backend |

## Examples

```sh
$ snip add https://example.com/some/very/long/path
http://localhost:3000/aBc123

$ snip ls
CODE    HITS  URL
------  ----  ------------------------------------------------
aBc123     1  https://example.com/some/very/long/path

$ snip open aBc123
Opening: https://example.com/some/very/long/path
```

## Wrappers

| File | Use |
|------|-----|
| `snip` | POSIX shell — `chmod +x snip && ./snip` |
| `snip.cmd` | Windows CMD |
| `snip.ps1` | PowerShell (`./snip.ps1 add <url>`) |
