# OpenAPI Documentation Toolkit

A lightweight toolkit for extracting API endpoints from HAR files and managing OpenAPI specs.

## Project Structure

```
openapi/
├── har/                        # HAR files from browser DevTools
│   └── .gitkeep
│
├── scripts/
│   ├── har-extract.js          # Extract API list from HAR files
│   └── merge.js                # Merge YAML specs into single file
│
├── specs/                      # OpenAPI spec source files
│   ├── base.yml                # Base info (title, version, servers, tags)
│   ├── paths/                  # API endpoint definitions
│   │   ├── users.yml
│   │   └── products.yml
│   └── components/             # Reusable schemas
│       └── schemas.yml
│
├── dist/                       # Build output
│   └── openapi.yml             # Merged OpenAPI document
│
├── notes/                      # Personal API notes (markdown)
│   └── .gitkeep
│
├── server.js                   # Swagger UI server (Fastify)
└── package.json
```

## Workflow

### 1. Extract APIs from HAR

```bash
# Save HAR file from browser DevTools (Network tab > Export HAR)
# Then run:
pnpm run har <path-to-har-file>

# Example:
pnpm run har ./har/staging-2025-01-19.har
```

### 2. Build OpenAPI Spec

```bash
# Merge all YAML files into dist/openapi.yml
pnpm run build
```

### 3. View Documentation

```bash
# Start Swagger UI server
pnpm run start

# Or build + start
pnpm run dev
```

Then open: http://localhost:3000/docs

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm run har <file>` | Extract API endpoints from HAR file |
| `pnpm run build` | Merge YAML specs into dist/openapi.yml |
| `pnpm run start` | Start Swagger UI server |
| `pnpm run dev` | Build + Start server |

## Quick Start

1. Export HAR from browser DevTools
2. `pnpm run har ./path/to/file.har`
3. Review extracted APIs
4. (Optional) Add to specs/ for permanent documentation
