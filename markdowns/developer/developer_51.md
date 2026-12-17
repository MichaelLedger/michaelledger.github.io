# Export Mermaid diagrams from Markdown

**This README contains every source file for the `export-mermaid` Codex skill.** Save it as `README.md` in a new folder. You can preview the two test diagrams in VS Code, run the exporter in Terminal, or add the skill to Codex.

[Create the files](#create-the-files) · [Use in Codex](#use-the-skill-in-codex) · [Test in Terminal](#try-it-on-this-readme) · [Preview in VS Code](#review-mermaid-styling-in-vs-code) · [Full source](#source-files)

**Quick preview on Mac** — Open this file in VS Code. Press **⇧⌘V** to toggle preview or **⌘K** then **V** for a live preview beside the source.

## Create the files

The exporter uses Node.js, Google Chrome and libraries in the local Codex runtime. Check [local requirements](#local-requirements) before running it. The files below contain the skill and renderer. The runtime libraries must already be available on the Mac.

### Option 1. Ask Codex to create the skill

Open the folder containing this README in Codex. Paste this prompt into chat.

```text
Create a reusable Codex skill named export-mermaid from this README.md.
Use the three complete blocks under “Source files” as the contents of
SKILL.md, agents/openai.yaml and scripts/export-mermaid.cjs.
Copy this README.md into the skill root as the fourth file.
Follow my existing skill storage conventions. If none are configured,
use ~/.agents/skills/export-mermaid/. Preserve any existing installation.
Check the local prerequisites and test both diagrams on a temporary
copy of this README. Report any missing dependencies.
```

### Option 2. Create the files manually

If **Export Mermaid** already appears in your skill picker, [start using it](#use-the-skill-in-codex). Otherwise, create one skill folder. A standard user-level location is `~/.agents/skills/export-mermaid/`. If you maintain skills in a separate repository, use its `export-mermaid/` folder as the source and link it into the discovery directory you already use.

```text
export-mermaid/
├── README.md
├── SKILL.md
├── agents/
│   └── openai.yaml
└── scripts/
    └── export-mermaid.cjs
```

| File inside the skill folder | What to save |
| --- | --- |
| `README.md` | Copy this entire document, including the source blocks. |
| `SKILL.md` | [File 1](#file-1) — include the opening and closing `---` lines. |
| `agents/openai.yaml` | [File 2](#file-2) — preserve the indentation. |
| `scripts/export-mermaid.cjs` | [File 3](#file-3) — copy the complete JavaScript. |

For files 1–3, use the copy button on the corresponding code block or copy its contents as plain text. Exclude the outer code fences. Keep the inner shell fence in `SKILL.md`. Check that your editor did not append `.txt`.

**Terminal only** — To run the exporter without creating a skill, save [File 3](#file-3) as `export-mermaid.cjs` beside this README. Then follow the [Terminal test](#try-it-on-this-readme).

## Use the skill in Codex

Open the project containing the Markdown file. In the desktop app, type `@` and select **Export Mermaid**. In the CLI or IDE extension, type `$` or use `/skills`. If the skill is missing, check that `SKILL.md` sits directly in the skill folder and restart Codex. See [OpenAI’s skill guide](https://developers.openai.com/codex/skills/) for discovery locations.

**Preview in chat** — Test this README with the following prompt. Expect a flowchart and a sequence diagram. The skill renders a temporary copy, leaving your project files untouched.

```text
$export-mermaid Preview both diagrams in README.md in chat only.
```

**Export every diagram** — Replace the example path with your own. The first block produces `System design-mermaid-01.svg` and `System design-mermaid-01.png` beside the Markdown. Later blocks are numbered in order.

```text
$export-mermaid Export all diagrams in "docs/System design.md" as SVG and PNG.
```

**Use plain filenames for a single diagram**

```text
$export-mermaid Export the only diagram in Guide.md as Guide.svg and Guide.png using --unnumbered.
```

## Try it on this README

Open Terminal in the folder where you saved this README. Use the command matching your setup.

```sh
# Standalone script saved beside README.md
node ./export-mermaid.cjs ./README.md
```

```sh
# Skill installed in the standard user-level folder
node "$HOME/.agents/skills/export-mermaid/scripts/export-mermaid.cjs" ./README.md
```

If your skill is linked under `~/.codex/skills/`, change `.agents` to `.codex` in the second command. Expect four `Saved` lines followed by `Exported 2 of 2 diagrams.`

| Example | SVG | PNG |
| --- | --- | --- |
| Export flow | `README-mermaid-01.svg` | `README-mermaid-01.png` |
| Preview request | `README-mermaid-02.svg` | `README-mermaid-02.png` |

## Use it in another project

Pass a quoted path to the input file. A relative path starts from your current Terminal directory. The output goes beside the input file, even when the script lives elsewhere.

```sh
# If you saved the standalone script on your Desktop
node "$HOME/Desktop/export-mermaid.cjs" "docs/System design.md"

# For a file with exactly one diagram
node "$HOME/Desktop/export-mermaid.cjs" --unnumbered "Guide.md"
```

The script in [File 3](#file-3) reads the current directory’s `README.md` when no filename is supplied. Passing the filename explicitly also works with earlier standalone copies that default to the script’s own folder.

**Existing images** — Rerunning the command replaces files with the same output names. Block order determines numbering. The exporter leaves older images from removed or failed blocks in place. Check the final count before sharing the images.

## Review Mermaid styling in VS Code

1. Open the Markdown file and click inside a Mermaid block. Press **⌘K**, release both keys, then press **V** to open the [live preview beside the source](https://code.visualstudio.com/docs/languages/markdown#_markdown-preview). Use **⇧⌘V** to toggle a full-tab preview.
2. Edit a label or arrow and watch the preview update. Hover over the diagram to reveal the zoom controls. Check long labels for clipping, arrows for overlap and text for contrast.
3. To compare colors, press **⌘,** to open Settings and search for `markdown-mermaid`. Use `markdown-mermaid.lightModeTheme` or `markdown-mermaid.darkModeTheme` for the active appearance. Try `neutral` for grayscale or `forest` for green accents. Select `vscode` to restore the default.

**Check the final colors** — The preview follows VS Code’s Mermaid settings. The export script uses its own theme and a white background. Save with **⌘S**, rerun the exporter and open the generated SVG or PNG to review the final appearance.

If the preview shows code, check that the opening fence is marked `mermaid` and that the built-in **Mermaid Markdown Features** extension is enabled.

## Test diagrams

### 1. Export flow

```mermaid
flowchart LR
    A[Read Markdown] --> B[Find Mermaid blocks]
    B --> C[Render each diagram]
    C --> D[Save SVG]
    C --> E[Save PNG]
```

### 2. Preview request

```mermaid
sequenceDiagram
    actor Author
    participant Editor
    participant Renderer
    Author->>Editor: Edit a diagram label
    Editor->>Renderer: Send updated source
    Renderer-->>Editor: Return rendered diagram
    Editor-->>Author: Show preview
```

## Local requirements

This script reuses the existing macOS setup. It needs Node.js, Google Chrome, and the Marked, Playwright and Mermaid files bundled with the Codex runtime. It requires no Mermaid CLI (`mmdc`) or online editor. Moving between projects on this Mac requires no additional setup. On another Mac, verify the paths first.

```sh
node --version
runtime="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules"
ls "$runtime/marked/package.json" "$runtime/playwright/package.json"
ls "$runtime/@oai/artifact-tool/dist/chunks"/mermaid.core-*.mjs
ls "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
```

The script parses Markdown with Marked and renders each diagram in an isolated headless Chrome page. It serializes the SVG and captures the PNG at twice the display resolution. Only local modules are served to the page. External image and font requests are blocked.

## Troubleshooting

- **No Mermaid blocks found** — Check that each fenced block starts with three backticks followed by `mermaid` and closes with three backticks on a separate line. Tilde fences also work.
- **A diagram fails** — The error identifies the block number. Later diagrams still export with their original numbers. A missing input, no diagrams or any failed export gives a nonzero exit status.
- **Missing module or Chrome** — Check the paths above. Codex updates can change internal paths. Adjust `modules`, `chunks` or `chrome` in the script if the installed locations differ.

## Source files

### File 1

Save as `SKILL.md` at the skill root.

````markdown
---
name: export-mermaid
description: Preview Mermaid diagrams from Markdown in Codex or explain how to review them in VS Code on macOS. Export one or more fenced Mermaid diagrams to local SVG and high-resolution PNG files beside the source.
---

# Export Mermaid

Run the skill’s `scripts/export-mermaid.cjs` from the project working directory. Resolve the requested Markdown path from the user's message or active file. For a bare invocation, use the current project's `README.md` when present. Ask for the path if the target remains ambiguous.

## Quick preview

- **VS Code on Mac** — With the Markdown editor focused, press **⇧⌘V** to toggle preview. Press **⌘K**, release both keys, then press **V** for a live side-by-side preview. Hover to zoom. Check labels, arrow overlap and contrast. For themes and troubleshooting, see “Review Mermaid styling in VS Code” in this skill’s `README.md`.
- **Codex** — Open the Markdown file in Preview mode. For a request to see a rendered diagram in chat, render a temporary copy of the Markdown in a scratch folder outside the project, then show the requested PNGs inline. Leave project files and existing exports untouched for preview-only requests. Use the generated PNG to verify the export colors because VS Code uses its own theme.
- For a how-to question, explain the relevant shortcut or workflow without running the exporter. The skill’s `README.md` includes two test diagrams, usage examples and the script source.

## Run

Use the directory containing this SKILL.md for `skill_dir` if the installation path differs from the example. Pass one quoted input path per invocation. For several requested documents, run once per file.

```sh
skill_dir="$HOME/.agents/skills/export-mermaid"
node "$skill_dir/scripts/export-mermaid.cjs" "docs/System design.md"
```

- Default output is a numbered pair beside the source for every Mermaid block in document order, starting with `System design-mermaid-01.svg` and `System design-mermaid-01.png`.
- Use `--unnumbered` before the path for a single diagram when the user requests plain names or existing links require them. This writes `System design.svg` and `System design.png`.
- The exporter replaces matching images. Preserve unrelated files and the source Markdown. If existing files conflict with the requested output, render a copy of the input in a separate folder and flag the conflict.
- The workflow uses local Node.js, Google Chrome and the Codex runtime's Marked, Playwright and Mermaid modules. External page requests are blocked. If the runtime layout changes, check the paths at the top of the script. No Mermaid CLI or online rendering service is needed.

## Verify

Compare the final export count with the requested diagrams and check that each reported pair exists and is nonempty. Inspect a rendered image for clipping or missing labels when practical. Report the output paths and any failures.

A nonzero exit may indicate partial success. Failed blocks keep their numbers, later blocks still run, and stale images may remain. Use this run's `Saved` lines to identify fresh exports. Report failing block numbers and errors without editing diagram source unless requested.
````

### File 2

Save as `agents/openai.yaml`.

```yaml
interface:
  display_name: "Export Mermaid"
  short_description: "Export Markdown diagrams as local SVG and PNG files"
  default_prompt: "Use $export-mermaid to export all Mermaid diagrams in README.md as SVG and PNG files beside the Markdown."
```

### File 3

Save as `scripts/export-mermaid.cjs` for Codex or `export-mermaid.cjs` for standalone use.

```javascript
const fs = require('node:fs')
const path = require('node:path')
const defaultInput = path.resolve('README.md')
const modules = path.join(require('node:os').homedir(),
  '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules')
const chunks = path.join(modules, '@oai/artifact-tool/dist/chunks')
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

async function render({ entry, source, id }) {
  const { default: mermaid } = await import('/' + entry)
  mermaid.initialize({
    startOnLoad: false, securityLevel: 'strict', theme: 'base', fontFamily: 'Arial, sans-serif',
    themeVariables: {
      background: '#ffffff', fontFamily: 'Arial, sans-serif', actorBkg: '#e1f1fa',
      actorBorder: '#276589', actorTextColor: '#124361', actorLineColor: '#96afc1',
      signalColor: '#215474', signalTextColor: '#132f45', labelBoxBkgColor: '#d5f1e9',
      labelBoxBorderColor: '#2e807a', labelTextColor: '#155052', loopTextColor: '#114c57',
      noteBkgColor: '#fff5de', noteBorderColor: '#b88e48', noteTextColor: '#523e16'
    },
    sequence: {
      useMaxWidth: false, actorMargin: 120, diagramMarginX: 45, diagramMarginY: 30,
      messageMargin: 34, mirrorActors: false, actorFontFamily: 'Arial',
      messageFontFamily: 'Arial', noteFontFamily: 'Arial'
    }
  })
  const { svg } = await mermaid.render(id, source)
  document.querySelector('main').innerHTML = svg
  const diagram = document.querySelector('main svg')
  // Responsive diagrams need intrinsic dimensions for a standalone SVG and PNG.
  const { width, height } = diagram.viewBox.baseVal
  if (width && height && diagram.getAttribute('width') === '100%') {
    diagram.style.maxWidth = 'none'
    diagram.setAttribute('width', Math.ceil(width))
    diagram.setAttribute('height', Math.ceil(height))
  }
  diagram.style.background = 'white'
  const style = document.createElementNS('http://www.w3.org/2000/svg', 'style')
  style.textContent = '.messageText, .messageText tspan, .loopText, .loopText tspan {paint-order:stroke fill;stroke:#fff !important;stroke-width:4px !important;stroke-linejoin:round;} .actor-line{stroke-dasharray:5 5;stroke-width:1px!important}'
  diagram.appendChild(style)
  await document.fonts.ready
  return new XMLSerializer().serializeToString(diagram)
}

function readDiagrams(input) {
  const { marked } = require(path.join(modules, 'marked'))
  const markdown = fs.readFileSync(input, 'utf8').replace(/^\uFEFF/, '')
  const diagrams = []
  marked.walkTokens(marked.lexer(markdown), token => {
    if (token.type === 'code' && /^mermaid(?:\s|$)/i.test(token.lang || '')) {
      diagrams.push(token.text)
    }
  })
  return diagrams
}

async function exportDiagrams() {
  const args = process.argv.slice(2)
  const unnumbered = args[0] === '--unnumbered'
  if (unnumbered) args.shift()
  if (args.length > 1 || ['-h', '--help'].includes(args[0]) || (unnumbered && !args.length)) {
    console.log('Usage: node "' + __filename + '" [--unnumbered] [path/to/file.md]')
    console.log('Default input:', defaultInput)
    console.log('--unnumbered requires an input file with exactly one diagram.')
    if (args.length > 1 || !args.length) process.exitCode = 1
    return
  }
  const input = path.resolve(args[0] ?? defaultInput)
  const base = path.join(path.dirname(input), path.parse(input).name)
  const diagrams = readDiagrams(input)
  if (!diagrams.length) throw new Error('No Mermaid blocks found in ' + input)
  if (unnumbered && diagrams.length !== 1) {
    throw new Error('--unnumbered requires exactly one Mermaid block. Omit it to export all diagrams.')
  }
  const entry = fs.readdirSync(chunks).find(name => /^mermaid\.core-.*\.mjs$/.test(name))
  if (!entry) throw new Error('Mermaid bundle missing in ' + chunks)
  const { chromium } = require(path.join(modules, 'playwright'))
  const browser = await chromium.launch({
    executablePath: chrome, headless: true, chromiumSandbox: true,
    args: ['--disable-background-networking', '--disable-sync', '--no-first-run']
  })
  try {
    const page = await browser.newPage({ viewport: { width: 1390, height: 1000 }, deviceScaleFactor: 2 })
    // Intercept all page requests. Only the local HTML and bundled JS are served.
    await page.route('**/*', route => {
      const url = new URL(route.request().url())
      if (url.origin !== 'https://render.invalid') return route.abort()
      if (url.pathname === '/') return route.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><meta charset="utf-8"><style>body{margin:0}main{display:inline-block;background:white;padding:28px}svg{display:block}</style><main></main>'
      })
      if (!/^\/[\w.-]+\.mjs$/.test(url.pathname)) return route.abort()
      // Remove the Node-only import in memory, leaving the installed files intact.
      const js = fs.readFileSync(path.join(chunks, url.pathname.slice(1)), 'utf8')
        .replace(/^import \{ createRequire as __createRequire \} from "node:module"; const require = __createRequire\(import.meta.url\);/, '')
      return route.fulfill({ contentType: 'application/javascript', body: js })
    })
    let saved = 0
    for (const [index, source] of diagrams.entries()) {
      const number = String(index + 1).padStart(2, '0')
      const stem = unnumbered ? base : base + '-mermaid-' + number
      const id = 'diagram' + number
      try {
        if (!source.trim()) throw new Error('Empty Mermaid block')
        // A fresh document keeps each diagram's configuration and errors isolated.
        await page.goto('https://render.invalid/')
        const svg = await page.evaluate(render, { entry, source, id })
        const png = await page.locator('main').screenshot({ type: 'png' })
        for (const [ext, data] of [['.svg', svg], ['.png', png]]) {
          const file = stem + ext
          const tmp = file + '.' + process.pid + '.tmp'
          fs.writeFileSync(tmp, data, { flag: 'wx' })
          fs.renameSync(tmp, file)
          console.log('Saved', file)
        }
        saved++
      } catch (error) {
        const reason = error.message.split(/\n\s+at /)[0].slice(0, 600)
        console.error('Diagram ' + number + ' failed in ' + input, reason)
        process.exitCode = 1
      }
    }
    console.log('Exported ' + saved + ' of ' + diagrams.length + ' diagrams.')
  } finally {
    await browser.close()
  }
}

exportDiagrams().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
```
