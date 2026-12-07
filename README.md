<h1 align="center">📝 N0T3S</h1>

<div align="center">

![Bun](https://img.shields.io/badge/Bun-F472B6?style=flat&logo=bun&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat&logo=typescript&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat&logo=next.js&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-06B6D4?style=flat&logo=tailwind-css&logoColor=white)
![Upstash](https://img.shields.io/badge/Upstash-000000?style=flat&logo=upstash&logoColor=white)

</div>

<p align="center">
  <b>A fast, minimal, local-first note-taking app with AI and exports.</b>
</p>

---

## 🚀 Tech Stack

| Frontend | Styling | Runtime / Tooling | Services |
| --- | --- | --- | --- |
| Next.js 16, React 19 | Tailwind CSS, Radix/shadcn UI | Bun, TypeScript | Groq (AI), Upstash Redis (rate limiting) |

---

## ✨ Features

- **Notes:** create, edit, delete, search, and organize notes locally (IndexedDB/local-first)
- **Markdown editor:** write in markdown with edit/raw/preview modes, formatting tools, **H1-H6** headings, and inline `#tags`
- **Wiki links:** connect notes with `[[Note Title]]`, autocomplete suggestions while typing `[[`, and click-to-open/create linked notes
- **AI tools:** summarize, rewrite, fix grammar, expand, simplify, convert to todos, edit by prompt, and generate titles (Groq-powered, configurable model)
- **Selection actions:** quick AI/edit actions from selected text (with safety limits)
- **Export & share:** export notes as **Markdown**, **Text**, **HTML**, **PDF**, or **Image**, plus copy/share (where supported)
- **Productivity & UX:** autosave, command palette, zen mode, keyboard shortcuts, and mobile-friendly context actions
- **Safety/performance guards:** note and AI input size limits with user-facing warnings to prevent lag/oversized requests

---

## 📦 Installation

```bash
# 1️⃣ Clone the repository
git clone https://github.com/nextpointer/n0t3s.git
cd n0t3s

# 2️⃣ Install dependencies
bun install

# 3️⃣ Set up environment variables
cp .env.example .env.local

# 4️⃣ Run the development server
bun dev
```

### Environment variables

Configure `.env.local` (see `.env.example`) as needed:

- `GROQ_API_KEY` – API key for AI features
- `GENAI_MODEL` – optional model override (defaults to a fast Groq model in code)
- `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` – for API rate limiting

---

## 🎯 Usage

- Create a new note and start writing in markdown
- Use inline `#tags` for organization and `[[Note Title]]` for wiki-style links between notes
- Use AI actions from the editor/selection or dialogs
- Export a note as Markdown, Text, HTML, PDF, or Image from the export menu

---

## 🤝 Contributing

Contributions are welcome - bug reports, docs, and focused pull requests.

1. **Fork and clone** the repository, then `bun install`.
2. **Enable the git hooks** (the `prepare` script usually does it on install; otherwise run it once):
   ```bash
   git config core.hooksPath .githooks
   ```
   The pre-commit hook lints staged JS/TS files with ESLint. Bypass it for a single commit with `git commit --no-verify`.
3. **Create a branch**: `git checkout -b feat/my-change`.
4. **Make your change**, matching the surrounding style. `.editorconfig` covers indentation and line endings for common editors.
5. **Check it**: `bun run lint` and, for anything non-trivial, `bun run build`.
6. **Commit** with a descriptive message, push, and open a pull request.

Guidelines:

- Keep pull requests small and about one thing; unrelated refactors belong in their own PR.
- Update the README or help page when behavior or shortcuts change.
- Notes live in the browser's IndexedDB - never add anything that uploads user content without an explicit action.

---

<p align="center">Made with ❤️ using <b>Next.js</b> & <b>Bun</b></p>
