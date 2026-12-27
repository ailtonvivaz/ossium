/**
 * Extract ground-truth "how to run" signals from tree + fetched files.
 * Used to force accurate install/run steps instead of generic npm/Next defaults.
 */

import type { FileNode } from "./types";

export interface RunEvidence {
  ecosystems: string[];
  packageManagers: string[];
  lockfiles: string[];
  installCommands: string[];
  runCommands: string[];
  scripts: { name: string; command: string }[];
  engines: string[];
  makefileTargets: string[];
  dockerHints: string[];
  envFiles: string[];
  manifestFiles: string[];
  readmeInstallExcerpt: string | null;
  monorepoHints: string[];
  notes: string[];
}

function flattenPaths(tree: FileNode[]): string[] {
  const paths: string[] = [];
  const stack = [...tree];
  while (stack.length) {
    const node = stack.pop()!;
    paths.push(node.path.replace(/\\/g, "/"));
    if (node.children) stack.push(...node.children);
  }
  return paths;
}

function hasPath(paths: string[], name: string): boolean {
  const lower = name.toLowerCase();
  return paths.some(
    (p) =>
      p.toLowerCase() === lower ||
      p.toLowerCase().endsWith(`/${lower}`),
  );
}

function findPaths(paths: string[], re: RegExp): string[] {
  return paths.filter((p) => re.test(p));
}

function contentByBasename(
  files: Record<string, string>,
  basename: string,
): string | null {
  const lower = basename.toLowerCase();
  for (const [path, content] of Object.entries(files)) {
    const base = path.split("/").pop()?.toLowerCase() ?? "";
    if (base === lower || path.toLowerCase() === lower) return content;
  }
  return null;
}

function parseJsonSafe(raw: string): Record<string, unknown> | null {
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** Pull install/setup/quickstart sections from README. */
function extractReadmeInstallSection(readme: string): string | null {
  if (!readme?.trim()) return null;

  const lines = readme.replace(/\r\n/g, "\n").split("\n");
  const headerRe =
    /^#{1,4}\s+.*(install|setup|getting\s+started|quick\s*start|how\s+to\s+run|running|usage|build|development|prerequisites|requirements)\b/i;

  let start = -1;
  for (let i = 0; i < lines.length; i++) {
    if (headerRe.test(lines[i])) {
      start = i;
      break;
    }
  }

  // Fallback: first fenced code block near "install" / "npm" / "cargo" etc.
  if (start < 0) {
    const idx = readme.search(
      /\b(npm install|pnpm install|yarn install|bun install|pip install|poetry install|cargo (build|run)|go (run|build|mod)|mvn |gradle |docker compose|make |composer install)\b/i,
    );
    if (idx < 0) return null;
    const slice = readme.slice(Math.max(0, idx - 80), idx + 900);
    return slice.trim().slice(0, 1200);
  }

  const chunk: string[] = [];
  const startLevel = (lines[start].match(/^#+/) || ["#"])[0].length;
  for (let i = start; i < lines.length && chunk.length < 45; i++) {
    if (i > start) {
      const m = lines[i].match(/^(#{1,4})\s+/);
      if (m && m[1].length <= startLevel) break;
    }
    chunk.push(lines[i]);
  }

  const text = chunk.join("\n").trim();
  return text ? text.slice(0, 1500) : null;
}

function extractMakefileTargets(makefile: string): string[] {
  const targets: string[] = [];
  for (const line of makefile.split("\n")) {
    const m = line.match(/^([a-zA-Z0-9_.-]+)\s*:/);
    if (!m) continue;
    if (m[1].startsWith(".") || m[1].includes("/")) continue;
    if (["PHONY", "SUFFIXES", "DEFAULT"].includes(m[1])) continue;
    targets.push(m[1]);
  }
  return [...new Set(targets)].slice(0, 20);
}

function parseTomlScripts(pyproject: string): string[] {
  // Very light: [project.scripts] and [tool.poetry.scripts] keys
  const out: string[] = [];
  const blocks = pyproject.match(
    /\[(?:project\.scripts|tool\.poetry\.scripts|tool\.poe\.tasks)\][\s\S]*?(?=\n\[|$)/g,
  );
  if (!blocks) return out;
  for (const block of blocks) {
    for (const line of block.split("\n")) {
      const m = line.match(/^([A-Za-z0-9_-]+)\s*=/);
      if (m) out.push(m[1]);
    }
  }
  return out.slice(0, 12);
}

/**
 * Build structured run evidence from the repo tree + fetched important files.
 */
export function extractRunEvidence(
  tree: FileNode[],
  fileContents: Record<string, string>,
): RunEvidence {
  const paths = flattenPaths(tree);
  const ecosystems = new Set<string>();
  const packageManagers = new Set<string>();
  const lockfiles: string[] = [];
  const installCommands: string[] = [];
  const runCommands: string[] = [];
  const scripts: { name: string; command: string }[] = [];
  const engines: string[] = [];
  const makefileTargets: string[] = [];
  const dockerHints: string[] = [];
  const envFiles: string[] = [];
  const manifestFiles: string[] = [];
  const monorepoHints: string[] = [];
  const notes: string[] = [];

  // ── Lockfiles / package managers ─────────────────────────────────
  const lockChecks: [string, string, string][] = [
    ["pnpm-lock.yaml", "pnpm", "pnpm install"],
    ["yarn.lock", "yarn", "yarn install"],
    ["bun.lockb", "bun", "bun install"],
    ["bun.lock", "bun", "bun install"],
    ["package-lock.json", "npm", "npm install"],
    ["npm-shrinkwrap.json", "npm", "npm install"],
    ["poetry.lock", "poetry", "poetry install"],
    ["Pipfile.lock", "pipenv", "pipenv install"],
    ["Cargo.lock", "cargo", "cargo build"],
    ["go.sum", "go", "go mod download"],
    ["composer.lock", "composer", "composer install"],
    ["Gemfile.lock", "bundler", "bundle install"],
    ["uv.lock", "uv", "uv sync"],
    ["pdm.lock", "pdm", "pdm install"],
  ];

  for (const [file, pm, install] of lockChecks) {
    if (hasPath(paths, file)) {
      lockfiles.push(file);
      packageManagers.add(pm);
      if (!installCommands.includes(install)) installCommands.push(install);
    }
  }

  // ── Node / JS ────────────────────────────────────────────────────
  const pkgRaw = contentByBasename(fileContents, "package.json");
  if (pkgRaw || hasPath(paths, "package.json")) {
    ecosystems.add("Node.js / JavaScript");
    manifestFiles.push("package.json");

    if (pkgRaw) {
      const pkg = parseJsonSafe(pkgRaw);
      if (pkg) {
        // packageManager field (Corepack): "pnpm@9.0.0"
        const pmField = pkg.packageManager;
        if (typeof pmField === "string") {
          const pmName = pmField.split("@")[0].toLowerCase();
          if (pmName) {
            packageManagers.add(pmName);
            const install =
              pmName === "pnpm"
                ? "pnpm install"
                : pmName === "yarn"
                  ? "yarn install"
                  : pmName === "bun"
                    ? "bun install"
                    : "npm install";
            if (!installCommands.includes(install)) installCommands.push(install);
            engines.push(`packageManager: ${pmField}`);
          }
        }

        const eng = pkg.engines as Record<string, string> | undefined;
        if (eng?.node) engines.push(`Node ${eng.node}`);
        if (eng?.npm) engines.push(`npm ${eng.npm}`);
        if (eng?.pnpm) engines.push(`pnpm ${eng.pnpm}`);

        const scr = pkg.scripts as Record<string, string> | undefined;
        if (scr) {
          const preferred = [
            "dev",
            "start",
            "develop",
            "serve",
            "preview",
            "build",
            "test",
            "lint",
            "typecheck",
            "prepare",
            "docker",
            "db:migrate",
            "db:push",
            "migrate",
          ];
          for (const name of preferred) {
            if (scr[name]) scripts.push({ name, command: String(scr[name]) });
          }
          // Any other scripts that look like run entrypoints
          for (const [name, command] of Object.entries(scr)) {
            if (preferred.includes(name)) continue;
            if (/^(run|app|server|web|api|worker|cli)/i.test(name)) {
              scripts.push({ name, command: String(command) });
            }
          }
        }

        const workspaces = pkg.workspaces;
        if (workspaces) {
          monorepoHints.push(
            `package.json workspaces: ${JSON.stringify(workspaces)}`,
          );
        }

        // Infer frameworks only as notes from real deps — not as default run cmds
        const allDeps = {
          ...(pkg.dependencies as Record<string, string> | undefined),
          ...(pkg.devDependencies as Record<string, string> | undefined),
        };
        const depNames = Object.keys(allDeps || {});
        if (depNames.includes("next")) notes.push("Depends on next (Next.js app/package)");
        if (depNames.includes("react") && !depNames.includes("next"))
          notes.push("Depends on react (not necessarily Next.js)");
        if (depNames.includes("vue")) notes.push("Depends on vue");
        if (depNames.includes("nuxt") || depNames.includes("nuxt3"))
          notes.push("Depends on Nuxt");
        if (depNames.includes("@angular/core")) notes.push("Depends on Angular");
        if (depNames.includes("svelte") || depNames.includes("@sveltejs/kit"))
          notes.push("Depends on Svelte / SvelteKit");
        if (depNames.includes("express") || depNames.includes("fastify") || depNames.includes("hono"))
          notes.push("HTTP server framework present");
        if (depNames.includes("electron")) notes.push("Electron desktop app");
        if (depNames.includes("react-native") || depNames.includes("expo"))
          notes.push("React Native / Expo mobile");
      }
    }

    // Default install only if no lockfile-derived install yet
    if (
      !installCommands.some((c) =>
        /npm install|pnpm install|yarn install|bun install/.test(c),
      )
    ) {
      installCommands.push("npm install");
      if (!packageManagers.size) packageManagers.add("npm (no lockfile found)");
    }

    // Run commands from real scripts only
    const pm = packageManagers.has("pnpm")
      ? "pnpm"
      : packageManagers.has("yarn")
        ? "yarn"
        : packageManagers.has("bun")
          ? "bun"
          : "npm";
    for (const s of scripts) {
      if (!["dev", "start", "develop", "serve", "preview", "build"].includes(s.name)) {
        continue;
      }
      const cmd =
        pm === "npm"
          ? s.name === "start"
            ? "npm start"
            : `npm run ${s.name}`
          : pm === "yarn"
            ? `yarn ${s.name}`
            : `${pm} ${s.name}`;
      if (!runCommands.includes(cmd)) runCommands.push(cmd);
    }
  }

  // ── Python ───────────────────────────────────────────────────────
  if (
    hasPath(paths, "pyproject.toml") ||
    hasPath(paths, "requirements.txt") ||
    hasPath(paths, "setup.py") ||
    hasPath(paths, "Pipfile") ||
    hasPath(paths, "environment.yml") ||
    hasPath(paths, "conda.yml")
  ) {
    ecosystems.add("Python");
    if (hasPath(paths, "pyproject.toml")) manifestFiles.push("pyproject.toml");
    if (hasPath(paths, "requirements.txt")) {
      manifestFiles.push("requirements.txt");
      if (!packageManagers.has("poetry") && !packageManagers.has("uv") && !packageManagers.has("pdm")) {
        if (!installCommands.includes("pip install -r requirements.txt")) {
          installCommands.push("pip install -r requirements.txt");
        }
        packageManagers.add("pip");
      }
    }
    if (hasPath(paths, "Pipfile") && !packageManagers.has("pipenv")) {
      packageManagers.add("pipenv");
      if (!installCommands.includes("pipenv install"))
        installCommands.push("pipenv install");
    }
    if (hasPath(paths, "environment.yml") || hasPath(paths, "conda.yml")) {
      packageManagers.add("conda");
      installCommands.push("conda env create -f environment.yml");
    }

    const pyproject = contentByBasename(fileContents, "pyproject.toml");
    if (pyproject) {
      if (/\[tool\.poetry\]/i.test(pyproject)) {
        packageManagers.add("poetry");
        if (!installCommands.includes("poetry install"))
          installCommands.push("poetry install");
      }
      if (/\[tool\.pdm\]/i.test(pyproject)) {
        packageManagers.add("pdm");
        if (!installCommands.includes("pdm install"))
          installCommands.push("pdm install");
      }
      const entryScripts = parseTomlScripts(pyproject);
      for (const s of entryScripts) {
        runCommands.push(`# entry script: ${s}`);
      }
      if (/django/i.test(pyproject) || hasPath(paths, "manage.py")) {
        notes.push("Django project (manage.py)");
        runCommands.push("python manage.py runserver");
      }
      if (/fastapi|uvicorn|flask|streamlit|gradio/i.test(pyproject)) {
        notes.push("Python web/app framework detected in pyproject.toml");
      }
    }

    if (hasPath(paths, "manage.py")) {
      runCommands.push("python manage.py migrate");
      runCommands.push("python manage.py runserver");
    }
    if (hasPath(paths, "main.py")) runCommands.push("python main.py");
    if (hasPath(paths, "app.py")) runCommands.push("python app.py");
  }

  // ── Rust ─────────────────────────────────────────────────────────
  if (hasPath(paths, "Cargo.toml")) {
    ecosystems.add("Rust");
    manifestFiles.push("Cargo.toml");
    packageManagers.add("cargo");
    if (!installCommands.includes("cargo build"))
      installCommands.push("cargo build");
    runCommands.push("cargo run");
    runCommands.push("cargo test");
    const cargo = contentByBasename(fileContents, "Cargo.toml");
    if (cargo && /\[\[bin\]\]|\[lib\]/i.test(cargo)) {
      notes.push("Cargo.toml defines bin/lib targets — prefer cargo run / cargo build --release");
    }
  }

  // ── Go ───────────────────────────────────────────────────────────
  if (hasPath(paths, "go.mod")) {
    ecosystems.add("Go");
    manifestFiles.push("go.mod");
    packageManagers.add("go");
    installCommands.push("go mod download");
    const goMod = contentByBasename(fileContents, "go.mod");
    if (goMod) {
      const mod = goMod.match(/^module\s+(\S+)/m);
      if (mod) engines.push(`Go module: ${mod[1]}`);
    }
    if (hasPath(paths, "main.go")) runCommands.push("go run .");
    const cmdMains = findPaths(paths, /^cmd\/[^/]+\/main\.go$/);
    for (const p of cmdMains.slice(0, 4)) {
      const dir = p.replace(/\/main\.go$/, "");
      runCommands.push(`go run ./${dir}`);
    }
    runCommands.push("go test ./...");
  }

  // ── Java / Kotlin ────────────────────────────────────────────────
  if (
    hasPath(paths, "pom.xml") ||
    hasPath(paths, "build.gradle") ||
    hasPath(paths, "build.gradle.kts") ||
    hasPath(paths, "settings.gradle") ||
    hasPath(paths, "settings.gradle.kts")
  ) {
    ecosystems.add("JVM (Java/Kotlin)");
    if (hasPath(paths, "pom.xml")) {
      manifestFiles.push("pom.xml");
      packageManagers.add("maven");
      installCommands.push("mvn install");
      runCommands.push("mvn spring-boot:run  # if Spring Boot");
      runCommands.push("mvn package");
    }
    if (
      hasPath(paths, "build.gradle") ||
      hasPath(paths, "build.gradle.kts")
    ) {
      manifestFiles.push(
        hasPath(paths, "build.gradle.kts")
          ? "build.gradle.kts"
          : "build.gradle",
      );
      packageManagers.add("gradle");
      const wrapper = hasPath(paths, "gradlew") ? "./gradlew" : "gradle";
      installCommands.push(`${wrapper} build`);
      runCommands.push(`${wrapper} run  # or bootRun if Spring`);
    }
  }

  // ── Ruby / PHP / Elixir / .NET ───────────────────────────────────
  if (hasPath(paths, "Gemfile")) {
    ecosystems.add("Ruby");
    manifestFiles.push("Gemfile");
    packageManagers.add("bundler");
    installCommands.push("bundle install");
    if (hasPath(paths, "bin/rails") || hasPath(paths, "config/routes.rb")) {
      notes.push("Rails-like structure");
      runCommands.push("bin/rails server");
    }
  }
  if (hasPath(paths, "composer.json")) {
    ecosystems.add("PHP");
    manifestFiles.push("composer.json");
    packageManagers.add("composer");
    installCommands.push("composer install");
    if (hasPath(paths, "artisan")) {
      notes.push("Laravel (artisan)");
      runCommands.push("php artisan serve");
    }
  }
  if (hasPath(paths, "mix.exs")) {
    ecosystems.add("Elixir");
    manifestFiles.push("mix.exs");
    packageManagers.add("mix");
    installCommands.push("mix deps.get");
    runCommands.push("mix phx.server  # if Phoenix");
    runCommands.push("mix run");
  }
  if (
    findPaths(paths, /\.csproj$/).length > 0 ||
    findPaths(paths, /\.sln$/).length > 0
  ) {
    ecosystems.add(".NET");
    packageManagers.add("dotnet");
    installCommands.push("dotnet restore");
    runCommands.push("dotnet run");
    runCommands.push("dotnet build");
  }

  // ── C/C++ / native ───────────────────────────────────────────────
  if (hasPath(paths, "CMakeLists.txt")) {
    ecosystems.add("C/C++ (CMake)");
    manifestFiles.push("CMakeLists.txt");
    installCommands.push("cmake -S . -B build");
    installCommands.push("cmake --build build");
    runCommands.push("./build/<binary>  # check CMakeLists for target names");
  }
  if (hasPath(paths, "meson.build")) {
    ecosystems.add("C/C++ (Meson)");
    installCommands.push("meson setup build && meson compile -C build");
  }
  if (hasPath(paths, "SConstruct") || hasPath(paths, "SCsub")) {
    ecosystems.add("SCons / Godot-like build");
    notes.push("SCons build files present");
  }

  // ── Makefile / Task ──────────────────────────────────────────────
  const makefile =
    contentByBasename(fileContents, "Makefile") ||
    contentByBasename(fileContents, "makefile");
  if (makefile || hasPath(paths, "Makefile") || hasPath(paths, "makefile")) {
    ecosystems.add("Make");
    if (makefile) {
      makefileTargets.push(...extractMakefileTargets(makefile));
    }
    const useful = makefileTargets.filter((t) =>
      /^(install|setup|build|run|dev|start|test|serve|all|docker)/i.test(t),
    );
    for (const t of useful.slice(0, 8)) {
      runCommands.push(`make ${t}`);
    }
    if (!useful.length && makefileTargets.length) {
      notes.push(
        `Makefile targets: ${makefileTargets.slice(0, 12).join(", ")}`,
      );
    }
  }
  if (hasPath(paths, "Taskfile.yml") || hasPath(paths, "Taskfile.yaml")) {
    ecosystems.add("Taskfile");
    runCommands.push("task  # see Taskfile.yml");
  }
  if (hasPath(paths, "Justfile") || hasPath(paths, "justfile")) {
    ecosystems.add("Just");
    runCommands.push("just  # see Justfile");
  }

  // ── Docker ───────────────────────────────────────────────────────
  if (hasPath(paths, "Dockerfile") || hasPath(paths, "dockerfile")) {
    dockerHints.push("Dockerfile present → docker build -t <name> .");
  }
  if (
    hasPath(paths, "docker-compose.yml") ||
    hasPath(paths, "docker-compose.yaml") ||
    hasPath(paths, "compose.yml") ||
    hasPath(paths, "compose.yaml")
  ) {
    dockerHints.push(
      "Compose file present → docker compose up  (or docker-compose up)",
    );
    const compose =
      contentByBasename(fileContents, "docker-compose.yml") ||
      contentByBasename(fileContents, "docker-compose.yaml") ||
      contentByBasename(fileContents, "compose.yml");
    if (compose) {
      const services = [...compose.matchAll(/^\s{2}([a-zA-Z0-9_-]+):\s*$/gm)]
        .map((m) => m[1])
        .filter((s) => !["version", "services", "volumes", "networks"].includes(s));
      if (services.length) {
        dockerHints.push(`Compose services: ${services.slice(0, 10).join(", ")}`);
      }
    }
  }

  // ── Env ──────────────────────────────────────────────────────────
  for (const p of findPaths(paths, /^\.env(\.|$)/).concat(
    findPaths(paths, /\.env\.example$/i),
    findPaths(paths, /\.env\.sample$/i),
    findPaths(paths, /\.env\.template$/i),
  )) {
    envFiles.push(p);
  }
  const envExample =
    contentByBasename(fileContents, ".env.example") ||
    contentByBasename(fileContents, ".env.sample");
  if (envExample) {
    const keys = envExample
      .split("\n")
      .map((l) => l.match(/^\s*([A-Z][A-Z0-9_]+)\s*=/)?.[1])
      .filter(Boolean) as string[];
    if (keys.length) {
      notes.push(
        `Env vars (from example): ${keys.slice(0, 15).join(", ")}${keys.length > 15 ? "…" : ""}`,
      );
    }
  }

  // ── Monorepo ─────────────────────────────────────────────────────
  if (hasPath(paths, "pnpm-workspace.yaml") || hasPath(paths, "pnpm-workspace.yml")) {
    monorepoHints.push("pnpm workspace");
    packageManagers.add("pnpm");
  }
  if (hasPath(paths, "lerna.json")) monorepoHints.push("Lerna monorepo");
  if (hasPath(paths, "nx.json")) monorepoHints.push("Nx monorepo");
  if (hasPath(paths, "turbo.json")) monorepoHints.push("Turborepo");
  if (hasPath(paths, "rush.json")) monorepoHints.push("Rush monorepo");

  // ── README ───────────────────────────────────────────────────────
  const readme =
    contentByBasename(fileContents, "README.md") ||
    contentByBasename(fileContents, "readme.md") ||
    contentByBasename(fileContents, "README.rst") ||
    contentByBasename(fileContents, "README");
  const readmeInstallExcerpt = readme
    ? extractReadmeInstallSection(readme)
    : null;

  if (!ecosystems.size) {
    notes.push(
      "No standard package manifest detected — infer carefully from languages, Makefile, or README only.",
    );
  }

  return {
    ecosystems: [...ecosystems],
    packageManagers: [...packageManagers],
    lockfiles,
    installCommands: [...new Set(installCommands)],
    runCommands: [...new Set(runCommands)].slice(0, 16),
    scripts: scripts.slice(0, 20),
    engines,
    makefileTargets: makefileTargets.slice(0, 20),
    dockerHints,
    envFiles: [...new Set(envFiles)].slice(0, 10),
    manifestFiles: [...new Set(manifestFiles)],
    readmeInstallExcerpt,
    monorepoHints,
    notes,
  };
}

/** Format evidence block injected into the AI prompt. */
export function formatRunEvidence(ev: RunEvidence): string {
  const lines: string[] = [];

  lines.push("### Detected ecosystems");
  lines.push(
    ev.ecosystems.length
      ? ev.ecosystems.map((e) => `- ${e}`).join("\n")
      : "- Unknown (no package manifests found)",
  );

  lines.push("\n### Package managers / lockfiles");
  if (ev.packageManagers.length) {
    lines.push(`- Managers: ${ev.packageManagers.join(", ")}`);
  }
  if (ev.lockfiles.length) {
    lines.push(`- Lockfiles: ${ev.lockfiles.join(", ")}`);
  }
  if (!ev.packageManagers.length && !ev.lockfiles.length) {
    lines.push("- None detected");
  }

  if (ev.manifestFiles.length) {
    lines.push("\n### Manifests found");
    lines.push(ev.manifestFiles.map((m) => `- ${m}`).join("\n"));
  }

  if (ev.engines.length) {
    lines.push("\n### Engines / versions");
    lines.push(ev.engines.map((e) => `- ${e}`).join("\n"));
  }

  if (ev.installCommands.length) {
    lines.push("\n### Suggested install commands (from real files)");
    lines.push(ev.installCommands.map((c) => `- \`${c}\``).join("\n"));
  }

  if (ev.scripts.length) {
    lines.push("\n### package.json scripts (actual)");
    for (const s of ev.scripts) {
      lines.push(`- \`${s.name}\`: \`${s.command}\``);
    }
  }

  if (ev.runCommands.length) {
    lines.push("\n### Suggested run/build commands (from real files)");
    lines.push(ev.runCommands.map((c) => `- \`${c}\``).join("\n"));
  }

  if (ev.makefileTargets.length) {
    lines.push("\n### Makefile targets");
    lines.push(`- ${ev.makefileTargets.join(", ")}`);
  }

  if (ev.dockerHints.length) {
    lines.push("\n### Docker");
    lines.push(ev.dockerHints.map((d) => `- ${d}`).join("\n"));
  }

  if (ev.envFiles.length) {
    lines.push("\n### Env template files");
    lines.push(ev.envFiles.map((e) => `- ${e}`).join("\n"));
  }

  if (ev.monorepoHints.length) {
    lines.push("\n### Monorepo");
    lines.push(ev.monorepoHints.map((m) => `- ${m}`).join("\n"));
  }

  if (ev.notes.length) {
    lines.push("\n### Notes");
    lines.push(ev.notes.map((n) => `- ${n}`).join("\n"));
  }

  if (ev.readmeInstallExcerpt) {
    lines.push("\n### README install / setup excerpt (ground truth — prefer this)");
    lines.push("```");
    lines.push(ev.readmeInstallExcerpt);
    lines.push("```");
  } else {
    lines.push(
      "\n### README install / setup excerpt\n- No clear install section found in README.",
    );
  }

  return lines.join("\n");
}
