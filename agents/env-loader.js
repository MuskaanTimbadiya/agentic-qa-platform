// @ts-check
import fs from 'fs';
import path from 'path';

/**
 * Lightweight, zero-dependency environment loader.
 * Employs Node.js 20+ native process.loadEnvFile with safe fallback parsing.
 *
 * @param {string} [customPath]
 */
export function loadEnv(customPath) {
  const envPath = customPath || path.resolve(process.cwd(), '.env');

  if (!fs.existsSync(envPath)) {
    return;
  }

  // 1. Try Node.js 20+ built-in process.loadEnvFile
  if (typeof process.loadEnvFile === 'function') {
    try {
      process.loadEnvFile(envPath);
      return;
    } catch {
      // Fall through to manual parsing if built-in loader encounters edge syntax
    }
  }

  // 2. Pure JS zero-dependency parser fallback
  try {
    const content = fs.readFileSync(envPath, 'utf8');
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eqIdx = line.indexOf('=');
      if (eqIdx !== -1) {
        const key = line.slice(0, eqIdx).trim();
        let val = line.slice(eqIdx + 1).trim();
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.slice(1, -1);
        }
        // Do not overwrite existing process environment variables
        if (process.env[key] === undefined) {
          process.env[key] = val;
        }
      }
    }
  } catch {
    // Graceful degradation if file is unreadable
  }
}

// Auto-run on module evaluation
loadEnv();
