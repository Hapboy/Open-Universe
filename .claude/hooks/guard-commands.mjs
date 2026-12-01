// PreToolUse guard for Claude Code's Bash/PowerShell tools (wired in
// .claude/settings.json). Hard-denies — in every permission mode, auto mode
// included — anything that reaches production or bypasses checks:
//   - pushing to main (Vercel auto-deploys it), force-pushing main
//   - Railway deploys / teardown / env changes / `railway run|shell`
//     (those inject production env into a local command)
//   - Vercel production deploys / env changes
//   - DB migrations against a non-local database
//   - --no-verify / HUSKY=0
// The agent is told to hand the command to the user instead; the user runs
// it themselves. Branch protection on GitHub stays the real gate for humans.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

let raw = "";
for await (const chunk of process.stdin) raw += chunk;
const input = JSON.parse(raw);
const command = String(input.tool_input?.command ?? "");
const cwd = input.cwd || process.cwd();

// Drop heredoc / here-string bodies and quoted strings so commit messages
// that merely mention "railway up" or "--no-verify" don't trigger.
const stripped = command
    .replace(/<<-?\s*['"]?(\w+)['"]?[\s\S]*?\n\s*\1\b/g, " ")
    .replace(/@'[\s\S]*?'@|@"[\s\S]*?"@/g, " ")
    .replace(/"(?:\\.|[^"\\])*"|'[^']*'/g, '""');

const reasons = [];
const deny = (reason) => reasons.push(reason);

for (let seg of stripped.split(/&&|\|\||;|\||\r?\n/)) {
    seg = seg.trim();
    if (/\bHUSKY=0\b/.test(seg)) deny("HUSKY=0 skips the pre-commit checks — fix the failure instead.");
    seg = seg
        .replace(/^(?:(?:\$env:)?\w+=\S*\s+)+/, "")
        .replace(/^(npx|bunx|pnpm dlx|npm exec)\s+/, "");

    if (/^railway\s+(up|deploy|redeploy|down|delete)\b/.test(seg)) deny("Railway deploy/teardown touches the production API.");
    if (/^railway\s+variables?\b.*(--set\b|\bset\b|\bdelete\b)/.test(seg)) deny("Changes production env vars on Railway.");
    if (/^railway\s+(run|shell)\b/.test(seg)) deny("`railway run/shell` injects production env into a local command.");
    if (/^vercel\b.*(--prod\b|\bpromote\b|\benv\s+(add|rm|remove)\b)/.test(seg)) deny("Vercel production deploy / env change.");
    if (/\bmigration:(run|revert)\b|\bschema:(drop|sync)\b/.test(seg) && migrationTargetsRemote())
        deny("DB migration against a non-local database (local dev uses docker-compose on localhost).");

    const git = seg.match(/^git((?:\s+-C\s+\S+)?)\s+(\w[\w-]*)(.*)$/);
    if (!git) continue;
    const [, cFlag, sub, rest] = git;
    const args = rest.trim().split(/\s+/).filter(Boolean);

    if (args.includes("--no-verify") || (sub === "commit" && args.includes("-n")))
        deny("--no-verify skips the pre-commit checks — fix the failure instead.");

    if (sub !== "push") continue;
    const positional = args.filter((a) => !a.startsWith("-"));
    let refspecs = positional.slice(1);
    if (args.includes("--all") || args.includes("--mirror")) refspecs = ["main"];
    if (refspecs.length === 0) refspecs = [currentBranch(cFlag.trim().split(/\s+/)[1])];

    if (refspecs.some((r) => /^\+?(?:[^:]*:)?(refs\/heads\/)?(main|master)$/.test(r)))
        deny("Pushing to main deploys the frontend to production (Vercel). Push a branch and open a PR instead.");
}

// Remote if the command names the prod env file, sets a non-local
// DATABASE_URL inline, or apps/api/.env.local points somewhere non-local.
function migrationTargetsRemote() {
    if (/railway\.local/.test(command)) return true;
    const urls = [...command.matchAll(/DATABASE_URL=["']?([^\s"']+)/g)].map((m) => m[1]);
    try {
        const env = readFileSync(new URL("../../apps/api/.env.local", import.meta.url), "utf8");
        urls.push(env.match(/^DATABASE_URL=(.*)$/m)?.[1]?.trim() ?? "");
    } catch {
        // no .env.local — the migration will fail on its own
    }
    return urls.some((u) => u && !/@(localhost|127\.0\.0\.1)[:/]/.test(u));
}

function currentBranch(dir) {
    try {
        return execFileSync("git", ["-C", resolve(cwd, dir ?? "."), "rev-parse", "--abbrev-ref", "HEAD"], {
            encoding: "utf8",
        }).trim();
    } catch {
        return "";
    }
}

if (reasons.length) {
    process.stdout.write(
        JSON.stringify({
            hookSpecificOutput: {
                hookEventName: "PreToolUse",
                permissionDecision: "deny",
                permissionDecisionReason: `${reasons.join(" ")} Do not retry or work around this: give the user the exact command so they can run it themselves.`,
            },
        }),
    );
}
