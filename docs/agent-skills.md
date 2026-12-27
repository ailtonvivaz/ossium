# Agent Skills Discovery

Index per [Agent Skills Discovery RFC v0.2.0](https://github.com/cloudflare/agent-skills-discovery-rfc).

## Endpoint

```http
GET /.well-known/agent-skills/index.json
Content-Type: application/json
```

```json
{
  "$schema": "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
  "skills": [
    {
      "name": "ossium-platform",
      "type": "skill-md",
      "description": "...",
      "url": "/.well-known/agent-skills/ossium-platform/SKILL.md",
      "digest": "sha256:..."
    }
  ]
}
```

## Published skills

| Name | Path |
|------|------|
| `ossium-platform` | `public/.well-known/agent-skills/ossium-platform/SKILL.md` |
| `find-open-source-projects` | `public/.well-known/agent-skills/find-open-source-projects/SKILL.md` |
| `gsoc-discovery` | `public/.well-known/agent-skills/gsoc-discovery/SKILL.md` |

Index builder (`lib/agent-skills.ts`) scans that directory, computes SHA-256 digests of each `SKILL.md`, and emits the v0.2.0 index.

## Add a skill

1. Create `public/.well-known/agent-skills/<name>/SKILL.md`  
   - `name`: lowercase alphanumeric + single hyphens (1–64 chars)  
   - YAML frontmatter: `name`, `description`  
2. Redeploy — index digests update automatically.

## Validate

```bash
curl -s https://ossium.in/.well-known/agent-skills/index.json
curl -sI https://ossium.in/.well-known/agent-skills/ossium-platform/SKILL.md
```

```http
POST https://isitagentready.com/api/scan
{"url":"https://ossium.in"}
```

Expect `checks.discovery.agentSkills.status` → `"pass"`.
