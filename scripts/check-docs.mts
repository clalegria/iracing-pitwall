/**
 * Keeps the docs Claude loads honest: every rule file's `paths:` still points at real
 * files, and no doc grows past its limit (`.claude/rules/docs.md`). Exits 1 on a failure.
 */
import { globSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const RULES = join(ROOT, ".claude/rules");

const LIMITS = { claude: 80, agents: 100, rule: 60, roadmap: 120 };

const lineCount = (path: string) => readFileSync(path, "utf8").trimEnd().split("\n").length;

const skipped = (path: string | { name: string }) =>
  /(^|[\\/])(node_modules|\.git|dist)$/.test(typeof path === "string" ? path : path.name);

function pathsOf(text: string): string[] {
  const front = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? "";
  return [...front.matchAll(/^\s*-\s*"([^"]+)"\s*$/gm)].map((m) => m[1] as string);
}

const failures: string[] = [];

function checkLimit(file: string, limit: number) {
  const lines = lineCount(join(ROOT, file));
  if (lines > limit) failures.push(`${file} is ${lines} lines, over its limit of ${limit}`);
}

const rules = readdirSync(RULES).filter((f) => f.endsWith(".md"));

for (const rule of rules) {
  const file = `.claude/rules/${rule}`;
  const paths = pathsOf(readFileSync(join(ROOT, file), "utf8"));
  if (paths.length === 0) failures.push(`${file} has no paths: frontmatter`);
  for (const p of paths) {
    if (globSync(p, { cwd: ROOT, exclude: skipped }).length === 0) {
      failures.push(`${file}: paths: entry "${p}" matches no file`);
    }
  }
  checkLimit(file, LIMITS.rule);
}

checkLimit("CLAUDE.md", LIMITS.claude);
checkLimit("AGENTS.md", LIMITS.agents);
checkLimit("docs/ROADMAP.md", LIMITS.roadmap);

if (failures.length > 0) {
  for (const f of failures) console.error(`✗ ${f}`);
  process.exit(1);
}
console.log(`✓ docs: ${rules.length} rule files and the top-level docs within their limits`);
