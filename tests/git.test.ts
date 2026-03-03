import { execSync } from 'child_process';
import { getChangedFiles, getStagedChanges, getUnstagedChanges, isGitRepo } from '../src/services/git';

/**
 * Unit tests for the Git service module.
 *
 * Mocks child_process.execSync to simulate different git scenarios.
 */

jest.mock('child_process', () => ({
  execSync: jest.fn(),
}));

const mockedExecSync = execSync as jest.MockedFunction<typeof execSync>;

describe('Git Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ─── isGitRepo ───────────────────────────

  describe('isGitRepo', () => {
    it('should return true when inside a git repo', () => {
      mockedExecSync.mockReturnValue('true\n');
      expect(isGitRepo()).toBe(true);
      expect(mockedExecSync).toHaveBeenCalledWith(
        'git rev-parse --is-inside-work-tree',
        expect.objectContaining({ stdio: 'pipe' })
      );
    });

    it('should return false when not inside a git repo', () => {
      mockedExecSync.mockImplementation(() => {
        throw new Error('fatal: not a git repository');
      });
      expect(isGitRepo()).toBe(false);
    });
  });

  // ─── getStagedChanges ────────────────────

  describe('getStagedChanges', () => {
    it('should return trimmed staged diff output', () => {
      // First call: isGitRepo check
      mockedExecSync.mockReturnValueOnce('true\n');
      // Second call: git diff --staged
      mockedExecSync.mockReturnValueOnce(
        'diff --git a/file.ts b/file.ts\n+const x = 1;\n'
      );

      const result = getStagedChanges();
      expect(result).toBe('diff --git a/file.ts b/file.ts\n+const x = 1;');
    });

    it('should return empty string when no staged changes exist', () => {
      mockedExecSync.mockReturnValueOnce('true\n');
      mockedExecSync.mockReturnValueOnce('');

      const result = getStagedChanges();
      expect(result).toBe('');
    });

    it('should throw when not inside a git repo', () => {
      mockedExecSync.mockImplementation(() => {
        throw new Error('fatal: not a git repository');
      });

      expect(() => getStagedChanges()).toThrow(
        'Not inside a git repository'
      );
    });

    it('should handle large diffs (buffer limit)', () => {
      mockedExecSync.mockReturnValueOnce('true\n');
      const largeDiff = 'x'.repeat(1024 * 1024); // 1MB
      mockedExecSync.mockReturnValueOnce(largeDiff);

      const result = getStagedChanges();
      expect(result).toBe(largeDiff);
    });
  });

  // ─── getUnstagedChanges ──────────────────

  describe('getUnstagedChanges', () => {
    it('should return trimmed unstaged diff output', () => {
      mockedExecSync.mockReturnValueOnce('true\n');
      mockedExecSync.mockReturnValueOnce(
        'diff --git a/app.js b/app.js\n-old line\n+new line\n'
      );

      const result = getUnstagedChanges();
      expect(result).toBe('diff --git a/app.js b/app.js\n-old line\n+new line');
    });

    it('should throw when not inside a git repo', () => {
      mockedExecSync.mockImplementation(() => {
        throw new Error('fatal: not a git repository');
      });

      expect(() => getUnstagedChanges()).toThrow(
        'Not inside a git repository'
      );
    });
  });

  // ─── getChangedFiles ─────────────────────

  describe('getChangedFiles', () => {
    it('should return list of staged changed files', () => {
      mockedExecSync.mockReturnValueOnce('true\n');
      mockedExecSync.mockReturnValueOnce('src/index.ts\nsrc/app.ts\n');

      const result = getChangedFiles(true);
      expect(result).toEqual(['src/index.ts', 'src/app.ts']);
    });

    it('should return list of all changed files when staged=false', () => {
      mockedExecSync.mockReturnValueOnce('true\n');
      mockedExecSync.mockReturnValueOnce('README.md\n');

      const result = getChangedFiles(false);
      expect(result).toEqual(['README.md']);
      expect(mockedExecSync).toHaveBeenLastCalledWith(
        'git diff --name-only',
        expect.any(Object)
      );
    });

    it('should return empty array when no files changed', () => {
      mockedExecSync.mockReturnValueOnce('true\n');
      mockedExecSync.mockReturnValueOnce('');

      const result = getChangedFiles(true);
      expect(result).toEqual([]);
    });

    it('should throw when not inside a git repo', () => {
      mockedExecSync.mockImplementation(() => {
        throw new Error('fatal: not a git repository');
      });

      expect(() => getChangedFiles()).toThrow(
        'Not inside a git repository'
      );
    });
  });
});
