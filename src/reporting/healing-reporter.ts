import { FullConfig, FullResult, Reporter, Suite, TestCase, TestError, TestResult } from '@playwright/test/reporter';
import { logger } from '../utils/logger';
import { HealingDatabase } from '../storage/database';
import fs from 'fs-extra';
import path from 'path';

class HealingReporter implements Reporter {
  async onEnd(result: FullResult) {
    logger.info(`Test suite finished with status: ${result.status}`);
    await this.generateHealingReport();
  }

  private async generateHealingReport() {
    const history = await HealingDatabase.getHealingHistory();
    if (history.length === 0) return;

    const reportPath = path.join('reports', 'healing-report.html');
    await fs.ensureDir('reports');

    const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>AI Self-Healing Report</title>
      <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 20px; background: #f4f7f6; }
        h1 { color: #2c3e50; }
        .record { background: white; padding: 20px; margin-bottom: 20px; border-radius: 8px; box-shadow: 0 2px 5px rgba(0,0,0,0.1); border-left: 5px solid #3498db; }
        .success { border-left-color: #2ecc71; }
        .failure { border-left-color: #e74c3c; }
        .label { font-weight: bold; color: #7f8c8d; width: 150px; display: inline-block; }
        .value { color: #2c3e50; }
        .locator { font-family: monospace; background: #eee; padding: 2px 5px; border-radius: 3px; }
        .reasoning { font-style: italic; color: #34495e; margin-top: 10px; }
      </style>
    </head>
    <body>
      <h1>AI Self-Healing History</h1>
      ${history.map(r => `
        <div class="record ${r.success ? 'success' : 'failure'}">
          <div><span class="label">Timestamp:</span> <span class="value">${r.timestamp}</span></div>
          <div><span class="label">Original:</span> <span class="locator">${r.originalLocator}</span></div>
          <div><span class="label">Healed:</span> <span class="locator">${r.healedLocator}</span></div>
          <div><span class="label">Confidence:</span> <span class="value">${(r.confidence * 100).toFixed(1)}%</span></div>
          <div><span class="label">Reasoning:</span> <div class="reasoning">${r.reasoning}</div></div>
          <div><span class="label">URL:</span> <a href="${r.pageUrl}" target="_blank">${r.pageUrl}</a></div>
        </div>
      `).join('')}
    </body>
    </html>
    `;

    await fs.writeFile(reportPath, html);
    logger.info(`Healing report generated at: ${reportPath}`);
  }
}

export default HealingReporter;
