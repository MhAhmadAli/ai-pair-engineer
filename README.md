# AI Pair Engineer

An AI-powered pair programming assistant that reviews code, detects architectural flaws, suggests tests, and proposes refactoring improvements — all from your terminal.

## Features

- **🏗️ Architecture & Design Detection** — Identifies SOLID violations, tight coupling, and missing abstractions.
- **🧪 Test Generation** — Proposes concrete unit test cases with code examples and edge case coverage.
- **🔧 Refactoring Suggestions** — Recommends hook extraction, modularization, async optimization, and deduplication.
- **🔒 Security & Performance** — Checks for OWASP Top 10 vulnerabilities, unhandled errors, and bottlenecks.
- **✅ Positive Observations** — Highlights what the code does well.

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Set up your API key

```bash
cp .env.example .env
# Edit .env and paste your Gemini API key
```

Get your API key at: [https://aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)

### 3. Build the CLI

```bash
npm run build
```

### 4. Link globally (optional)

```bash
npm link
```

## Usage

### Review staged changes (git diff --staged)

```bash
ai-pair review
```

### Review a specific file

```bash
ai-pair review -f src/components/UserProfile.tsx
```

### Review unstaged changes

```bash
ai-pair review --unstaged
```

### Specify language hint

```bash
ai-pair review -f app.py --language Python
```

## Development

```bash
# Run in dev mode (no build step)
npm run dev -- review -f <file>

# Run tests with coverage
npm test

# Type-check without emitting
npm run lint
```

## Project Structure

```
ai-pair-engineer/
├── src/
│   ├── cli.ts              # CLI entry point (Commander)
│   ├── config/
│   │   └── env.ts          # Environment config loader
│   └── services/
│       ├── ai.ts           # Gemini API wrapper & prompt engine
│       └── git.ts          # Git diff utilities
├── tests/
│   ├── ai.test.ts          # AI service unit tests
│   ├── git.test.ts         # Git service unit tests
│   └── env.test.ts         # Config unit tests
├── .env.example
├── jest.config.js
├── tsconfig.json
└── package.json
```

## Tech Stack

- **Runtime:** Node.js + TypeScript
- **AI:** Google Gemini API (`@google/generative-ai`)
- **CLI:** Commander.js
- **Styling:** Chalk, Ora (spinners), Marked + Marked-Terminal (rich markdown output)
- **Testing:** Jest + ts-jest

## License

ISC
