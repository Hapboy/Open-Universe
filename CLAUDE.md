@AGENTS.md

## Только для Claude Code

- `.claude/hooks/guard-commands.mjs` (PreToolUse на Bash/PowerShell) жёстко запрещает: push в
  `main` и force-push `main`; `railway up|deploy|redeploy|down|delete|run|shell` и изменение
  переменных Railway; `vercel --prod`/`promote`/`env add|rm`; `migration:run|revert` и
  `schema:drop|sync` против нелокальной БД; `--no-verify`, `git commit -n`, `HUSKY=0`. Не обходить
  — дать пользователю точную команду, он запустит её сам.
- `.claude/settings.json` запрещает агенту редактировать `.env*.local`.
