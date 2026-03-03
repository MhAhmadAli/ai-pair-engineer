import { GenerativeModel, GoogleGenerativeAI } from '@google/generative-ai';
import { AppConfig } from '../config/env';

/**
 * AI Service for the AI Pair Engineer CLI.
 *
 * Wraps the Google Generative AI SDK to provide structured code review
 * functionality. The service sends carefully crafted prompts to the Gemini
 * model and returns actionable feedback.
 *
 * @module services/ai
 */

/**
 * The system prompt that defines the AI Pair Engineer's persona and behavior.
 */
const SYSTEM_PROMPT = `You are an AI Pair Engineer — an expert-level code reviewer assisting a senior fullstack developer.

Your job is to provide concise, practical, actionable feedback. You are NOT a chatbot — you are a technical collaborator.

When reviewing code, you MUST organize your response into exactly these 5 sections using the exact headings below:

## 🏗️ Architecture & Design
- Identify violations of SOLID principles.
- Flag tightly coupled components or missing abstractions.
- Suggest separation of concerns improvements.

## 🔧 Refactoring Suggestions
- Recommend extraction of reusable functions, hooks, or utilities.
- Detect duplicate logic and propose centralization.
- Suggest async/await optimization and error handling improvements.
- Provide specific code snippets where relevant.

## 🧪 Proposed Tests
- Propose concrete unit test cases (with code examples).
- Identify missing edge case coverage.
- Suggest mocking strategies for external dependencies.
- Recommend integration vs unit test split when appropriate.

## 🔒 Security & Performance
- Check for OWASP Top 10 vulnerabilities (XSS, injection, etc.).
- Flag unhandled promise rejections or missing error boundaries.
- Identify potential performance bottlenecks or memory leaks.
- Check for missing input validation.

## ✅ Positive Observations
- Highlight at least one thing the code does well.
- Acknowledge good patterns, clean structure, or smart design choices.

Rules:
- Be concise. Use bullet points.
- Provide code snippets for non-trivial suggestions.
- If a section has no issues, say "No issues found." — do not skip the section.
- Do NOT repeat the input code back unless showing a specific fix.
- If the input is not code (or is empty), respond with: "⚠️ No valid code provided for review."`;

/**
 * Creates and returns an AI service instance configured with the given API key.
 *
 * @param config - The application configuration containing the API key.
 * @returns An object with analysis methods.
 */
export function createAIService(config: AppConfig) {
  const genAI = new GoogleGenerativeAI(config.geminiApiKey);
  const model: GenerativeModel = genAI.getGenerativeModel({
    model: 'gemini-3-flash-preview',
    systemInstruction: SYSTEM_PROMPT,
  });

  /**
   * Analyzes a code snippet or diff and returns structured review feedback.
   *
   * @param code - The code snippet or diff to analyze.
   * @param context - Optional context (e.g., filename, language, project type).
   * @returns The AI-generated review as a markdown string.
   */
  async function analyzeCode(
    code: string,
    context?: { filename?: string; language?: string; reviewType?: string }
  ): Promise<string> {
    if (!code || code.trim().length === 0) {
      return '⚠️ No valid code provided for review.';
    }

    let prompt = '';

    if (context?.reviewType === 'diff') {
      prompt += 'Review the following git diff. Focus on the changed lines (+ and -), but consider the surrounding context:\n\n';
    } else {
      prompt += 'Review the following code:\n\n';
    }

    if (context?.filename) {
      prompt += `File: ${context.filename}\n`;
    }
    if (context?.language) {
      prompt += `Language: ${context.language}\n`;
    }

    prompt += '```\n' + code + '\n```';

    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();

    return text;
  }

  return { analyzeCode };
}

/**
 * Type for the AI service returned by createAIService.
 */
export type AIService = ReturnType<typeof createAIService>;
