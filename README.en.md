# icon-maker-skill

[日本語](README.md) | **English**

This is a skill for AI agents. Ask your agent to make an icon. It draws an icon that fits your app, and adds it to the app.
It uses no image AI and no API key. It draws only with code, such as SVG.

<table>
  <tr>
    <td align="center"><a href="examples/yadokari-flat/"><img src="examples/yadokari-flat/icon.png" width="180" alt="Flat example: Yadokari (moving house)"></a><br><b>Flat</b><br>Yadokari (moving house)</td>
    <td align="center"><a href="examples/shiodoki-pixel/"><img src="examples/shiodoki-pixel/icon.png" width="180" alt="Pixel art example: Shiodoki (tide table)"></a><br><b>Pixel art</b><br>Shiodoki (tide table)</td>
    <td align="center"><a href="examples/otoato-line/"><img src="examples/otoato-line/icon.png" width="180" alt="Line art example: Otoato (music practice log)"></a><br><b>Line art</b><br>Otoato (music practice log)</td>
  </tr>
  <tr>
    <td align="center"><a href="examples/totonoi-gradient/"><img src="examples/totonoi-gradient/icon.png" width="180" alt="Gradient example: Totonoi-cho (sauna log)"></a><br><b>Gradient</b><br>Totonoi-cho (sauna log)</td>
    <td align="center"><a href="examples/hamigaki-clay/"><img src="examples/hamigaki-clay/icon.png" width="180" alt="3D clay example: Hamigaki Time (tooth brushing for kids)"></a><br><b>3D clay</b><br>Hamigaki Time (tooth brushing for kids)</td>
    <td align="center"><a href="examples/hatakebiyori-handdrawn/"><img src="examples/hatakebiyori-handdrawn/icon.png" width="180" alt="Hand-drawn example: Hatake-biyori (garden diary)"></a><br><b>Hand-drawn</b><br>Hatake-biyori (garden diary)</td>
  </tr>
</table>

All of these apps are made up. You can see the other ideas and the source files in [examples/](examples/) (in Japanese).

## How to use

Paste this into the chat where you are building your app. You do not need to install anything.

```text
Use https://github.com/Yosshu/icon-maker-skill to make an icon for this app
```

1. The agent looks at your app and its colors.
2. It asks you for a style and a main color. It suggests ones that fit your app, so you just choose.
3. It shows three ideas in one image. Each has a different subject or layout. Choose the one you like.
4. Say what to change, such as "make it cuter" or "use a navy background". The agent changes the icon you chose, and shows it next to the old one. You can do this as many times as you like.
5. When you are happy with it, choose to get only the images, or to add the icon to your app.

Add a few words to get fewer questions.

- If you know the color: "Use navy (#1f3a5f) as the main color"
- If you know the style: "Use pixel art"
- If you want the agent to decide: "You decide everything"

The agent is told not to commit or push to GitHub until you ask. This is only an instruction, so it cannot fully block it. To be safer, add "do not push".

You need an agent that can run commands, Node.js 18.3 or later, and npm. It does not work with chat-only AI.

The skill's own files are in Japanese, but the agent is told to talk to you in your language.

## For AI agents

If you are given this repository and asked to make an icon, follow these steps.

- **File to read**: [skills/icon-maker/SKILL.md](skills/icon-maker/SKILL.md). All steps start here. Read other files only when SKILL.md tells you to. The files are in Japanese. Talk to the user in the user's language.
- **Use it without installing**: Put this repository outside the app's folder, such as in a temporary folder. In SKILL.md, read `<skill>` as the absolute path of `skills/icon-maker` in this repository. Then follow the steps.
- **Install it**: Do this only if the user wants it. Copy the `skills/icon-maker` folder by hand, as shown in "Use it many times" below. Do not use any other way, such as an installer or an outside command.
- **Do not upload to GitHub**: Do not commit, push, or open a pull request until the user asks. Show the images in the chat.

Run `npm ci --ignore-scripts` once inside `skills/icon-maker`. Do not add anything to the app's package.json.

## Use it many times

Copy the `skills/icon-maker` folder to the place where your agent reads skills. Then you do not need to paste the URL. This folder works on its own.

| Agent | Folder (for all your apps) |
|---|---|
| Claude Code | `~/.claude/skills/icon-maker/` |
| Codex CLI | `~/.agents/skills/icon-maker/` |
| Cursor | `~/.cursor/skills/icon-maker/` or `~/.agents/skills/icon-maker/` |
| Gemini CLI | `~/.gemini/skills/icon-maker/` or `~/.agents/skills/icon-maker/` |

We checked these folders in the official docs in December 2026.

Example for Claude Code (macOS, Linux). Run this in the top folder of this repository.

```bash
mkdir -p ~/.claude/skills && cp -R skills/icon-maker ~/.claude/skills/
```

After that, ask: "Use icon-maker to make an icon for this app". Say the name, because some agents load only the names of skills first. The agent installs the package it needs the first time. To remove the skill, delete the folder you copied.

## What it exports

| For | Files |
|---|---|
| Web | favicon.svg, favicon.ico (16, 32, 48), apple-touch-icon.png (180) |
| PWA | 192, 512, and 512 for maskable |
| iOS | 1024 (not transparent, no round corners) |
| Android | 512 for the store, and the front and back of the adaptive icon |

It also gives you sample HTML link tags and sample icons for the manifest. You can see a full set in [examples/yadokari-flat/export/](examples/yadokari-flat/export/).

It does not make small icons for use inside the app, or desktop app icons such as .icns.

## Safety

| Item | Details |
|---|---|
| Network | The scripts do not use the network. Only the first `npm ci` does |
| Reads | The input files you choose, and the image package itself |
| Writes | Only the place you set with `--out`. It does not overwrite files unless you add `--force`. All writing is in one place: `writeOutputs` in [scripts/lib/cli.mjs](skills/icon-maker/scripts/lib/cli.mjs) |
| Outside commands, environment variables | It uses neither |
| Outside packages | Only one: [@resvg/resvg-wasm](https://www.npmjs.com/package/@resvg/resvg-wasm) 2.6.2 (MPL-2.0). It needs no other packages. package-lock.json fixes its version and its hash. It is not included in this repository |

The scripts are about 1,100 lines. They are not minified or hidden. You can read them before you use them.

## Add a style

Add one file to `skills/icon-maker/references/styles/`, with the same headings as the six files there. Then you can choose it. If you also add a line to the table in [SKILL.md](skills/icon-maker/SKILL.md), the agent will suggest it more often.

## What is inside

```text
skills/icon-maker/     The skill. This folder works on its own
  SKILL.md             All the steps
  references/          Design rules, how to draw each style, how to export and add icons
  scripts/             Check, compare, render, pixel art, export
examples/              Icons made with this skill
```

## License

[MIT License](LICENSE)
