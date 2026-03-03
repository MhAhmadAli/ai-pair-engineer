import { execSync } from 'child_process';

/**
 * Git utility service for the AI Pair Engineer CLI.
 *
 * Provides functions to interact with the local git repository
 * to retrieve code diffs and file contents for analysis.
 *
 * @module services/git
 */

/**
 * Checks if the current working directory is inside a git repository.
 *
 * @returns true if inside a git repo, false otherwise.
 */
export function isGitRepo(): boolean {
  try {
    execSync('git rev-parse --is-inside-work-tree', {
      stdio: 'pipe',
      encoding: 'utf-8',
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Returns the staged diff (i.e., `git diff --staged`).
 *
 * @returns The diff string of all staged changes.
 * @throws Error if not in a git repository or git command fails.
 */
export function getStagedChanges(): string {
  if (!isGitRepo()) {
    throw new Error(
      'Not inside a git repository. Please run this command from within a git project.'
    );
  }

  const diff = execSync('git diff --staged', {
    encoding: 'utf-8',
    maxBuffer: 10 * 1024 * 1024, // 10MB buffer for large diffs
  });

  return diff.trim();
}

/**
 * Returns the unstaged diff (i.e., working directory changes).
 *
 * @returns The diff string of all unstaged changes.
 * @throws Error if not in a git repository or git command fails.
 */
export function getUnstagedChanges(): string {
  if (!isGitRepo()) {
    throw new Error(
      'Not inside a git repository. Please run this command from within a git project.'
    );
  }

  const diff = execSync('git diff', {
    encoding: 'utf-8',
    maxBuffer: 10 * 1024 * 1024,
  });

  return diff.trim();
}

/**
 * Returns a summary of changed files (staged or all).
 *
 * @param staged - If true, only show staged files. Otherwise show all changed files.
 * @returns An array of changed file paths.
 */
export function getChangedFiles(staged: boolean = false): string[] {
  if (!isGitRepo()) {
    throw new Error(
      'Not inside a git repository. Please run this command from within a git project.'
    );
  }

  const cmd = staged
    ? 'git diff --staged --name-only'
    : 'git diff --name-only';

  const output = execSync(cmd, {
    encoding: 'utf-8',
  });

  return output
    .trim()
    .split('\n')
    .filter((f) => f.length > 0);
}
