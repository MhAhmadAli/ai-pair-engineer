#!/usr/bin/env node

/**
 * CLI entry point for the AI Pair Engineer.
 *
 * Provides the `ai-pair` command with subcommands for reviewing code.
 * This module ties together the config, git, and AI services.
 *
 * @module cli
 */

import { Command } from 'commander';
import * as fs from 'fs';
import * as path from 'path';
import { loadConfig } from './config/env';
import { createAIService } from './services/ai';
import { getChangedFiles, getStagedChanges, getUnstagedChanges } from './services/git';

// Dynamic imports for ESM-only packages
async function getChalk() {
  return (await import('chalk')).default;
}

async function getOra() {
  return (await import('ora')).default;
}

const packageJson = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '..', 'package.json'), 'utf-8')
);

const program = new Command();

program
  .name('ai-pair')
  .description(packageJson.description)
  .version(packageJson.version);

/**
 * `ai-pair review` command.
 * Reviews staged git changes or a specific file.
 */
program
  .command('review')
  .description('Review code for architectural issues, tests, refactoring, and security.')
  .option('-f, --file <path>', 'Review a specific file instead of staged changes')
  .option('-u, --unstaged', 'Review unstaged (working directory) changes instead of staged')
  .option('-l, --language <lang>', 'Hint the programming language (auto-detected from extension otherwise)')
  .action(async (options: { file?: string; unstaged?: boolean; language?: string }) => {
    const chalk = await getChalk();
    const ora = await getOra();

    // Header
    console.log('');
    console.log(chalk.bold.cyan('🤖 AI Pair Engineer'));
    console.log(chalk.dim('─'.repeat(40)));
    console.log('');

    // Load config
    let config;
    try {
      config = loadConfig();
    } catch (err: any) {
      console.error(chalk.red('✖ Configuration Error:\n'));
      console.error(chalk.yellow(err.message));
      process.exit(1);
    }

    const aiService = createAIService(config);

    let code: string;
    let context: { filename?: string; language?: string; reviewType?: string } = {};

    // Determine the code source
    if (options.file) {
      // Review a specific file
      const filePath = path.resolve(options.file);
      if (!fs.existsSync(filePath)) {
        console.error(chalk.red(`✖ File not found: ${filePath}`));
        process.exit(1);
      }

      code = fs.readFileSync(filePath, 'utf-8');
      context.filename = path.basename(filePath);
      context.language = options.language || detectLanguage(filePath);
      context.reviewType = 'file';

      console.log(chalk.blue(`📄 Reviewing file: ${chalk.bold(context.filename)}`));
    } else {
      // Review git changes
      try {
        if (options.unstaged) {
          code = getUnstagedChanges();
          const files = getChangedFiles(false);
          console.log(chalk.blue(`📝 Reviewing ${chalk.bold(String(files.length))} unstaged file(s)`));
        } else {
          code = getStagedChanges();
          const files = getChangedFiles(true);
          console.log(chalk.blue(`📝 Reviewing ${chalk.bold(String(files.length))} staged file(s)`));
        }

        context.reviewType = 'diff';

        if (!code || code.length === 0) {
          const changeType = options.unstaged ? 'unstaged' : 'staged';
          console.log('');
          console.log(chalk.yellow(`⚠️  No ${changeType} changes found.`));
          console.log(chalk.dim(`  Tip: Stage changes with ${chalk.bold('git add <file>')} first.`));
          process.exit(0);
        }
      } catch (err: any) {
        console.error(chalk.red(`✖ Git Error: ${err.message}`));
        process.exit(1);
      }
    }

    console.log('');

    // Call the AI
    const spinner = ora({
      text: 'Analyzing code with Gemini...',
      color: 'cyan',
    }).start();

    try {
      const review = await aiService.analyzeCode(code, context);
      spinner.succeed('Analysis complete!\n');

      // Render the markdown output
      console.log(chalk.dim('─'.repeat(40)));
      console.log('');

      // Try to render with marked-terminal, fall back to raw markdown
      try {
        const { marked } = await import('marked');
        const { default: TerminalRenderer } = await import('marked-terminal' as any);
        marked.use(TerminalRenderer() as any);
        console.log(marked(review));
      } catch {
        // Fallback: print raw markdown
        console.log(review);
      }

      console.log(chalk.dim('─'.repeat(40)));
      console.log(chalk.dim('Powered by Gemini AI • AI Pair Engineer'));
      console.log('');
    } catch (err: any) {
      spinner.fail('Analysis failed.');
      console.error('');

      if (err.message?.includes('API_KEY')) {
        console.error(chalk.red('✖ Invalid API key. Please check your GEMINI_API_KEY.'));
      } else if (err.message?.includes('429') || err.message?.includes('quota')) {
        console.error(chalk.red('✖ Rate limit exceeded. Please wait and try again.'));
      } else {
        console.error(chalk.red(`✖ AI Error: ${err.message}`));
      }
      process.exit(1);
    }
  });

/**
 * Detects the programming language from a file extension.
 */
function detectLanguage(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  const languageMap: Record<string, string> = {
    '.ts': 'TypeScript',
    '.tsx': 'TypeScript (React)',
    '.js': 'JavaScript',
    '.jsx': 'JavaScript (React)',
    '.py': 'Python',
    '.java': 'Java',
    '.go': 'Go',
    '.rs': 'Rust',
    '.rb': 'Ruby',
    '.php': 'PHP',
    '.cs': 'C#',
    '.cpp': 'C++',
    '.c': 'C',
    '.swift': 'Swift',
    '.kt': 'Kotlin',
    '.dart': 'Dart',
    '.vue': 'Vue',
    '.svelte': 'Svelte',
    '.html': 'HTML',
    '.css': 'CSS',
    '.scss': 'SCSS',
    '.sql': 'SQL',
    '.sh': 'Shell',
    '.yaml': 'YAML',
    '.yml': 'YAML',
    '.json': 'JSON',
    '.md': 'Markdown',
    '.dockerfile': 'Dockerfile',
  };
  return languageMap[ext] || 'Unknown';
}

// Parse and execute
program.parse(process.argv);

// Show help if no command is given
if (!process.argv.slice(2).length) {
  program.outputHelp();
}
