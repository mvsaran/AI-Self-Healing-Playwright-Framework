import { Page, Locator, test as base } from '@playwright/test';
import { SelfHealer } from '../healing/healer';
import { logger } from '../utils/logger';

export type HealedPage = Page & {
  // Add any custom methods here if needed
};

export const test = base.extend<{ healedPage: HealedPage }>({
  healedPage: async ({ page }, use) => {
    const healer = new SelfHealer();

    const pageProxy = new Proxy(page, {
      get(target: any, prop: string) {
        const original = target[prop];
        if (typeof original !== 'function') return original;

        return (...args: any[]) => {
          const result = original.apply(target, args);

          // If it's a locator-producing method, wrap the locator
          if (prop === 'locator' || prop.startsWith('getBy')) {
            return wrapLocator(result, args.join(','), page, healer);
          }

          return result;
        };
      },
    });

    await use(pageProxy);
  },
});

function wrapLocator(locator: Locator, originalSelector: string, page: Page, healer: SelfHealer): Locator {
  return new Proxy(locator, {
    get(target: any, prop: string) {
      const original = target[prop];
      if (typeof original !== 'function') return original;

      // Only intercept action methods
      const actionMethods = ['click', 'fill', 'check', 'uncheck', 'hover', 'selectOption', 'dblclick', 'press'];
      if (!actionMethods.includes(prop)) return original;

      return async (...args: any[]) => {
        try {
          // Attempt the original action
          return await original.apply(target, args);
        } catch (error: any) {
          logger.error(`Action '${prop}' failed on locator: ${originalSelector}`);
          
          // Trigger healing
          const suggestion = await healer.heal(page, originalSelector, prop);
          if (suggestion) {
            logger.info(`Retrying action with healed locator: ${suggestion.recommendedLocator}`);
            
            // Execute the healed locator
            // The suggestion.recommendedLocator is a string like "page.getByRole('button')"
            // We need to evaluate it safely or parse it.
            // For simplicity in this demo, let's assume it returns a playwright command string
            try {
              const healedLocator = await evaluateLocator(page, suggestion.recommendedLocator);
              return await healedLocator[prop as keyof Locator](...args);
            } catch (retryError) {
              logger.error('Retry failed even with healed locator', { retryError });
              throw error; // Throw original error
            }
          }
          
          throw error; // Re-throw if no healing possible
        }
      };
    },
  });
}

async function evaluateLocator(page: Page, locatorString: string): Promise<any> {
  logger.info(`Evaluating locator: ${locatorString}`);
  const fn = new Function('page', `return ${locatorString}`);
  return fn(page);
}
