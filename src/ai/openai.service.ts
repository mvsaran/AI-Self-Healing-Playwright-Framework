import OpenAI from 'openai';
import { logger } from '../utils/logger';
import dotenv from 'dotenv';

dotenv.config();

export interface AIHealingResponse {
  recommendedLocator: string;
  locatorType: string;
  confidence: number;
  reasoning: string;
}

export class AIService {
  private openai: OpenAI;
  private model: string;

  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
    this.model = process.env.MODEL_NAME || 'gpt-4o';
  }

  async suggestLocator(
    failedLocator: string,
    domSnippet: string,
    pageUrl: string,
    action: string,
    accessibilityTree?: string
  ): Promise<AIHealingResponse | null> {
    try {
      const prompt = `
        You are an expert QA Automation Engineer specialized in Playwright.
        A test failed because a locator could not find an element during a '${action}' action.
        
        FAILED LOCATOR: ${failedLocator}
        INTENDED ACTION: ${action}
        PAGE URL: ${pageUrl}
        
        DOM CONTEXT (Simplified):
        ${domSnippet}
        
        ACCESSIBILITY TREE:
        ${accessibilityTree || 'Not provided'}
        
        GOAL:
        Identify the element the user was likely looking for to perform the '${action}' action.
        Provide a new, robust Playwright locator.
        
        IMPORTANT:
        - If the action is 'fill', the element must be an input, textarea, or contenteditable.
        - If the action is 'click', the element should be interactive (button, link, checkbox, etc.).
        - Use getByRole whenever possible.
        - For 'name' in getByRole, be exact about the text if possible, or use { name: '...', exact: false } if unsure about casing.
        
        STRICT MODE IS MANDATORY:
        Playwright locators ARE STRICT. If multiple elements match, the action will fail.
        If the DOM contains multiple elements matching your locator (e.g., multiple 'Add to cart' buttons), you MUST append '.first()' to the locator.
        Example: "page.getByRole('button', { name: 'Add to cart' }).first()"
        
        PRIORITY ORDER:
        1. getByRole()
        2. getByTestId() (if data-test or data-testid exists)
        3. getByPlaceholder()
        4. getByLabel()
        5. getByText()
        
        EXAMPLES OF CORRECT SYNTAX:
        - page.getByRole('button', { name: 'Login' })
        - page.getByRole('button', { name: 'Add to cart' }).first()
        - page.getByRole('textbox', { name: 'Username' })
        - page.getByTestId('add-to-cart-sauce-labs-backpack')
        - page.getByPlaceholder('Password')
        - page.locator('#submit-button')
        
        DO NOT hallucinate options. For getByRole, 'name' must be a string or regex, and 'exact' is a boolean.
        
        RETURN JSON FORMAT ONLY:
        {
          "recommendedLocator": "page.getByRole('button', { name: 'Login' })",
          "locatorType": "role",
          "confidence": 0.95,
          "reasoning": "Explain why this is the best match for the ${action} action"
        }
      `;

      const response = await this.openai.chat.completions.create({
        model: this.model,
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
      });

      const content = response.choices[0].message.content;
      if (!content) return null;

      const result: AIHealingResponse = JSON.parse(content);
      logger.info('AI suggested locator', { result });
      return result;
    } catch (error) {
      logger.error('Error calling OpenAI', { error });
      return null;
    }
  }
}
