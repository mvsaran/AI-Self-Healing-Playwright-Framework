import sqlite3 from 'sqlite3';
import { open, Database } from 'sqlite';
import path from 'path';
import fs from 'fs-extra';
import { logger } from '../utils/logger';

export interface HealingRecord {
  id?: number;
  originalLocator: string;
  healedLocator: string;
  locatorType: string;
  confidence: number;
  reasoning: string;
  pageUrl: string;
  timestamp: string;
  success: boolean;
}

export class HealingDatabase {
  private static instance: Database | null = null;

  static async getInstance(): Promise<Database> {
    if (!this.instance) {
      const dbPath = process.env.DB_PATH || './storage/healing_history.sqlite';
      const dbDir = path.dirname(dbPath);
      
      await fs.ensureDir(dbDir);

      this.instance = await open({
        filename: dbPath,
        driver: sqlite3.Database
      });

      await this.init();
    }
    return this.instance;
  }

  private static async init() {
    if (!this.instance) return;

    await this.instance.exec(`
      CREATE TABLE IF NOT EXISTS healing_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        originalLocator TEXT,
        healedLocator TEXT,
        locatorType TEXT,
        confidence REAL,
        reasoning TEXT,
        pageUrl TEXT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        success BOOLEAN
      )
    `);
    
    logger.info('Database initialized');
  }

  static async saveHealing(record: HealingRecord) {
    const db = await this.getInstance();
    await db.run(
      `INSERT INTO healing_history (originalLocator, healedLocator, locatorType, confidence, reasoning, pageUrl, success)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [record.originalLocator, record.healedLocator, record.locatorType, record.confidence, record.reasoning, record.pageUrl, record.success]
    );
  }

  static async getHealingHistory(): Promise<HealingRecord[]> {
    const db = await this.getInstance();
    return db.all('SELECT * FROM healing_history ORDER BY timestamp DESC');
  }
}
