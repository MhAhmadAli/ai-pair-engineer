import { AppConfig } from '../src/config/env';
import { AIService, createAIService } from '../src/services/ai';

/**
 * Unit tests for the AI service module.
 *
 * Mocks the @google/generative-ai SDK to test prompt construction,
 * error handling, and response parsing without real API calls.
 */

// Mock the Google Generative AI SDK
const mockGenerateContent = jest.fn();
const mockGetGenerativeModel = jest.fn(() => ({
  generateContent: mockGenerateContent,
}));

jest.mock('@google/generative-ai', () => ({
  GoogleGenerativeAI: jest.fn(() => ({
    getGenerativeModel: mockGetGenerativeModel,
  })),
}));

describe('AI Service', () => {
  let aiService: AIService;
  const mockConfig: AppConfig = { geminiApiKey: 'test-api-key-123' };

  beforeEach(() => {
    jest.clearAllMocks();
    aiService = createAIService(mockConfig);
  });

  // ─── Service Initialization ──────────────

  describe('initialization', () => {
    it('should create the generative model with correct parameters', () => {
      expect(mockGetGenerativeModel).toHaveBeenCalledWith(
        expect.objectContaining({
          model: 'gemini-3-flash-preview',
          systemInstruction: expect.stringContaining('AI Pair Engineer'),
        })
      );
    });
  });

  // ─── analyzeCode ─────────────────────────

  describe('analyzeCode', () => {
    it('should return AI review for valid code input', async () => {
      const mockReview = '## 🏗️ Architecture & Design\n- No issues found.';
      mockGenerateContent.mockResolvedValue({
        response: { text: () => mockReview },
      });

      const result = await aiService.analyzeCode('const x = 1;');
      expect(result).toBe(mockReview);
      expect(mockGenerateContent).toHaveBeenCalledTimes(1);
    });

    it('should return warning for empty code input', async () => {
      const result = await aiService.analyzeCode('');
      expect(result).toBe('⚠️ No valid code provided for review.');
      expect(mockGenerateContent).not.toHaveBeenCalled();
    });

    it('should return warning for whitespace-only code input', async () => {
      const result = await aiService.analyzeCode('   \n\t  ');
      expect(result).toBe('⚠️ No valid code provided for review.');
      expect(mockGenerateContent).not.toHaveBeenCalled();
    });

    it('should include filename in the prompt when provided', async () => {
      mockGenerateContent.mockResolvedValue({
        response: { text: () => 'review output' },
      });

      await aiService.analyzeCode('const x = 1;', {
        filename: 'app.ts',
      });

      const promptArg = mockGenerateContent.mock.calls[0][0];
      expect(promptArg).toContain('File: app.ts');
    });

    it('should include language hint in the prompt when provided', async () => {
      mockGenerateContent.mockResolvedValue({
        response: { text: () => 'review output' },
      });

      await aiService.analyzeCode('def foo(): pass', {
        language: 'Python',
      });

      const promptArg = mockGenerateContent.mock.calls[0][0];
      expect(promptArg).toContain('Language: Python');
    });

    it('should use diff-specific prompt for review type "diff"', async () => {
      mockGenerateContent.mockResolvedValue({
        response: { text: () => 'diff review output' },
      });

      await aiService.analyzeCode('+const x = 1;\n-const x = 2;', {
        reviewType: 'diff',
      });

      const promptArg = mockGenerateContent.mock.calls[0][0];
      expect(promptArg).toContain('git diff');
      expect(promptArg).toContain('changed lines');
    });

    it('should use file review prompt when reviewType is not diff', async () => {
      mockGenerateContent.mockResolvedValue({
        response: { text: () => 'file review output' },
      });

      await aiService.analyzeCode('const x = 1;', {
        reviewType: 'file',
      });

      const promptArg = mockGenerateContent.mock.calls[0][0];
      expect(promptArg).toContain('Review the following code');
      expect(promptArg).not.toContain('git diff');
    });

    it('should propagate API errors', async () => {
      mockGenerateContent.mockRejectedValue(
        new Error('API_KEY invalid')
      );

      await expect(
        aiService.analyzeCode('const x = 1;')
      ).rejects.toThrow('API_KEY invalid');
    });

    it('should propagate rate limit errors', async () => {
      mockGenerateContent.mockRejectedValue(
        new Error('429 Too Many Requests')
      );

      await expect(
        aiService.analyzeCode('const x = 1;')
      ).rejects.toThrow('429');
    });

    it('should handle full context (filename + language + reviewType)', async () => {
      mockGenerateContent.mockResolvedValue({
        response: { text: () => 'full context review' },
      });

      await aiService.analyzeCode('const x = 1;', {
        filename: 'utils.ts',
        language: 'TypeScript',
        reviewType: 'file',
      });

      const promptArg = mockGenerateContent.mock.calls[0][0];
      expect(promptArg).toContain('File: utils.ts');
      expect(promptArg).toContain('Language: TypeScript');
      expect(promptArg).toContain('Review the following code');
    });
  });
});
