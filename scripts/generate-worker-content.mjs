import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const root = process.cwd();
const output = path.join(root, 'lib/generated');
fs.mkdirSync(output, { recursive: true });
function write(name, value) {
  fs.writeFileSync(path.join(output, name), JSON.stringify(value));
}
const posts = fs.readdirSync('content/posts').filter(n => n.endsWith('.md') && n.toLowerCase() !== 'readme.md')
  .sort().map(name => ({ slug: name.slice(0, -3), raw: fs.readFileSync(`content/posts/${name}`, 'utf8') }));
write('posts.json', posts);
const skillsDir = 'public/.well-known/agent-skills';
const skills = fs.readdirSync(skillsDir, { withFileTypes: true }).filter(e => e.isDirectory())
  .filter(e => fs.existsSync(`${skillsDir}/${e.name}/SKILL.md`)).map(e => {
    const raw = fs.readFileSync(`${skillsDir}/${e.name}/SKILL.md`);
    return { name: e.name, text: raw.toString('utf8'), digest: `sha256:${createHash('sha256').update(raw).digest('hex')}` };
  });
write('skills.json', skills);
write('public-text.json', { 'llms.txt': fs.readFileSync('public/llms.txt', 'utf8') });
// Keep each year as a string: parse lazily, never turn a large JSON object into
// hundreds of thousands of JavaScript expressions at Worker startup.
const years = Object.fromEntries(fs.readdirSync('lib/data').filter(n => /^\d{4}\.json$/.test(n))
  .map(n => [n.slice(0, -5), JSON.stringify(JSON.parse(fs.readFileSync(`lib/data/${n}`, 'utf8')))]));
write('gsoc-years.json', years);
console.log(`Packaged ${posts.length} posts, ${skills.length} skills and ${Object.keys(years).length} archive years`);
