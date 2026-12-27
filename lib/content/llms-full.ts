import { APP_URL } from "@/lib/constants";
import { getAllPosts } from "./index";

export function buildLlmsFullTxt(): string {
  const sections = [
    `# Ossium\n\nOssium is a free, MIT-licensed platform for discovering open-source repositories, issues, GSoC organizations, programs, bounties, and community resources.\n\n- Home: ${APP_URL}/home\n- Trending repositories: ${APP_URL}/home/trending\n- Issues: ${APP_URL}/home/issues\n- GSoC: ${APP_URL}/home/gsoc\n- Forum: ${APP_URL}/home/forum\n- Source license: MIT\n`,
  ];
  for (const post of getAllPosts()) {
    sections.push(`## ${post.title}\n\n${post.content.trim()}\n`);
  }
  return sections.join("\n---\n");
}
