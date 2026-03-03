import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Configuration module for the AI Pair Engineer CLI.
 *
 * Loads environment variables from a .env file and validates required config.
 * The .env file is searched for in the current working directory first,
 * then falls back to the user's home directory.
 *
 * @module config/env
 */

export interface AppConfig {
  geminiApiKey: string;
}

/**
 * Resolves the path to the .env file.
 * Checks the current working directory first, then the home directory.
 */
function resolveEnvPath(): string | undefined {
  const cwdEnv = path.resolve(process.cwd(), '.env');
  if (fs.existsSync(cwdEnv)) {
    return cwdEnv;
  }

  const homeEnv = path.resolve(
    process.env.HOME || process.env.USERPROFILE || '~',
    '.ai-pair',
    '.env'
  );
  if (fs.existsSync(homeEnv)) {
    return homeEnv;
  }

  return undefined;
}

/**
 * Loads and validates the application configuration.
 *
 * @returns The validated AppConfig object.
 * @throws Error if the GEMINI_API_KEY is not set.
 */
export function loadConfig(): AppConfig {
  const envPath = resolveEnvPath();
  if (envPath) {
    dotenv.config({ path: envPath });
  } else {
    dotenv.config(); // Fall back to default dotenv behavior
  }

  const geminiApiKey = process.env.GEMINI_API_KEY;

  if (!geminiApiKey || geminiApiKey === 'your_api_key_here') {
    throw new Error(
      'GEMINI_API_KEY is not set.\n' +
      'Please create a .env file in your project root or ~/.ai-pair/.env with:\n' +
      '  GEMINI_API_KEY=your_api_key_here\n\n' +
      'Get your key at: https://aistudio.google.com/app/apikey'
    );
  }

  return { geminiApiKey };
}
