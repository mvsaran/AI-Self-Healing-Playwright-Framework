import { Page, Locator } from '@playwright/test';
import { AIService, AIHealingResponse } from '../ai/openai.service';
import { HealingDatabase } from '../storage/database';
import { logger } from '../utils/logger';
import path from 'path';
import fs from 'fs-extra';

export class SelfHealer {
  private aiService: AIService;

  constructor() {
    this.aiService = new AIService();
  }

  async heal(page: Page, failedLocator: string, action: string): Promise<AIHealingResponse | null> {
    logger.warn(`Attempting to heal failed locator: ${failedLocator} for action: ${action}`);

    const url = page.url();
    const domSnippet = await this.getCleanDOM(page);
    const accessibilityTree = await this.getAccessibilityTree(page);

    // Save screenshot for debugging/report
    const screenshotPath = path.join('screenshots', `failure-${Date.now()}.png`);
    await fs.ensureDir('screenshots');
    await page.screenshot({ path: screenshotPath });

    const suggestion = await this.aiService.suggestLocator(
      failedLocator,
      domSnippet,
      url,
      action,
      JSON.stringify(accessibilityTree)
    );

    if (suggestion && suggestion.confidence >= (Number(process.env.CONFIDENCE_THRESHOLD) || 0.7)) {
      await HealingDatabase.saveHealing({
        originalLocator: failedLocator,
        healedLocator: suggestion.recommendedLocator,
        locatorType: suggestion.locatorType,
        confidence: suggestion.confidence,
        reasoning: suggestion.reasoning,
        pageUrl: url,
        success: true, // Will be updated if retry fails
        timestamp: new Date().toISOString(),
      });
      return suggestion;
    }

    logger.error('Healing failed or confidence too low');
    return null;
  }

  private async getCleanDOM(page: Page): Promise<string> {
    return await page.evaluate(() => {
      const body = document.body.cloneNode(true) as HTMLElement;
      
      // Remove scripts, styles, and other noise
      const scripts = body.querySelectorAll('script, style, link, svg, path, iframe, noscript');
      scripts.forEach(s => s.remove());
      
      const elements = body.querySelectorAll('*');
      elements.forEach(el => {
        const tagName = el.tagName;
        const isInteractive = ['BUTTON', 'A', 'INPUT', 'SELECT', 'TEXTAREA', 'LABEL'].includes(tagName);
        const hasText = el.textContent?.trim().length;
        const hasDataAttr = el.hasAttribute('data-test') || el.hasAttribute('data-testid');

        if (isInteractive || hasDataAttr || (hasText && el.children.length === 0)) {
          // Keep essential attributes only
          const essentialAttrs = ['id', 'name', 'placeholder', 'type', 'data-test', 'data-testid', 'aria-label', 'role', 'value'];
          const attributes = Array.from(el.attributes);
          attributes.forEach(attr => {
            if (!essentialAttrs.includes(attr.name)) {
              el.removeAttribute(attr.name);
            }
          });
        } else if (!hasText && el.children.length === 0) {
          el.remove();
        }
      });

      return body.innerHTML.substring(0, 20000);
    });
  }

  private async getAccessibilityTree(page: Page) {
    try {
      return await page.accessibility.snapshot();
    } catch (e) {
      return null;
    }
  }
}
