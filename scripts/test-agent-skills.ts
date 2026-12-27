import crypto from "crypto";
import fs from "fs";
import path from "path";
import {
  AGENT_SKILLS_SCHEMA,
  buildAgentSkillsIndex,
} from "../lib/agent-skills";

const idx = buildAgentSkillsIndex();

if (idx.$schema !== AGENT_SKILLS_SCHEMA) {
  throw new Error(`bad schema: ${idx.$schema}`);
}
if (idx.skills.length < 1) {
  throw new Error("no skills");
}

for (const s of idx.skills) {
  for (const k of ["name", "type", "description", "url", "digest"] as const) {
    if (!s[k]) throw new Error(`missing ${k} on ${s.name}`);
  }
  if (s.type !== "skill-md") throw new Error(`type ${s.type}`);
  if (!/^sha256:[0-9a-f]{64}$/.test(s.digest)) {
    throw new Error(`digest format ${s.digest}`);
  }
  const file = path.join(process.cwd(), "public", s.url.replace(/^\//, ""));
  const raw = fs.readFileSync(file);
  const hex = crypto.createHash("sha256").update(raw).digest("hex");
  if (s.digest !== `sha256:${hex}`) {
    throw new Error(`digest mismatch ${s.name}`);
  }
  console.log("OK", s.name, s.digest.slice(0, 18) + "…");
}

console.log(JSON.stringify(idx, null, 2));
console.log("agent-skills: all digests verified,", idx.skills.length, "skills");
