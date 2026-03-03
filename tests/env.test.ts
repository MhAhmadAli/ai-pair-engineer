import * as fs from 'fs';
import { loadConfig } from '../src/config/env';

/**
 * Unit tests for the environment configuration module.
 *
 * Tests the loadConfig function with various .env scenarios.
 */

// Save original env
const originalEnv = process.env;

describe('Config / Env', () => {
  beforeEach(() => {
    // Reset env for each test
    process.env = { ...originalEnv };
    delete process.env.GEMINI_API_KEY;
    jest.restoreAllMocks();
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('should throw if GEMINI_API_KEY is not set', () => {
    // Ensure no .env file is found
    jest.spyOn(fs, 'existsSync').mockReturnValue(false);

    expect(() => loadConfig()).toThrow('GEMINI_API_KEY is not set');
  });

  it('should throw if GEMINI_API_KEY is the placeholder value', () => {
    jest.spyOn(fs, 'existsSync').mockReturnValue(false);
    process.env.GEMINI_API_KEY = 'your_api_key_here';

    expect(() => loadConfig()).toThrow('GEMINI_API_KEY is not set');
  });

  it('should return config when GEMINI_API_KEY is set via environment', () => {
    jest.spyOn(fs, 'existsSync').mockReturnValue(false);
    process.env.GEMINI_API_KEY = 'valid-test-key-123';

    const config = loadConfig();
    expect(config).toEqual({ geminiApiKey: 'valid-test-key-123' });
  });

  it('should throw with helpful message including setup instructions', () => {
    jest.spyOn(fs, 'existsSync').mockReturnValue(false);

    try {
      loadConfig();
      fail('Expected an error to be thrown');
    } catch (err: any) {
      expect(err.message).toContain('.env');
      expect(err.message).toContain('aistudio.google.com');
    }
  });
});
