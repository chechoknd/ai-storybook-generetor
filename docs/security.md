# Security Guide

## API Key Handling

The NVIDIA API key is the only secret required by this project.

**Rules:**

1. **Never hardcode** the API key in source code
2. **Never commit** `.env` files — the `.gitignore` explicitly excludes them
3. **Never share** your `.env` file or API key

## How It Works

1. The `.env.example` file shows the required variables (with placeholder values)
2. Users copy it: `cp .env.example .env`
3. Users paste their real API key into `.env`
4. `src/config/index.ts` reads the key at runtime from `process.env`
5. `.env` is in `.gitignore` — it cannot be accidentally committed

## What Gets Committed

| File | Committed? | Contains secrets? |
|------|-----------|-------------------|
| `.env.example` | Yes | No (placeholder) |
| `.env` | No (gitignored) | Yes |
| `src/config/index.ts` | Yes | No (reads from env) |

## If a Key Is Leaked

1. Revoke the key immediately at [build.nvidia.com](https://build.nvidia.com/)
2. Generate a new key
3. Update `.env` with the new key
4. If committed accidentally, remove from git history:
   ```bash
   git filter-branch --force --index-filter \
     "git rm --cached --ignore-unmatch .env" \
     --prune-empty --tag-name-filter cat -- --all
   ```
