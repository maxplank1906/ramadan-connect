import fs from "node:fs";
import path from "node:path";

/**
 * Loads configuration from git-ignored local files (or the process env):
 * - `.env.local` holds only the public Supabase URL and publishable key;
 * - `.env.test.local` holds test account credentials.
 * Credentials are never hard-coded in specs.
 */
export function loadTestEnv(): Record<string, string | undefined> {
  const values: Record<string, string> = {};
  for (const name of [".env.local", ".env.test.local"]) {
    const file = path.resolve(process.cwd(), name);
    if (!fs.existsSync(file)) continue;
    for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (match) values[match[1]] = match[2];
    }
  }
  return { ...values, ...process.env };
}
