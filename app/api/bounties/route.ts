import { NextRequest, NextResponse } from 'next/server';
import { getGithubTokens } from '@/lib/github/tokens';
import { sanitizeInput, validatePagination, isValidSearchQuery } from '@/lib/security';

interface GitHubLabel {
  name: string;
  color: string;
}

interface GitHubItem {
  id: number;
  number: number;
  title: string;
  html_url: string;
  repository_url: string;
  state: string;
  created_at: string;
  updated_at: string;
  comments: number;
  labels: GitHubLabel[];
  body: string | null;
  user: {
    login: string;
    avatar_url: string;
  };
  reactions?: {
    total_count: number;
  };
}

async function fetchRepoLanguage(owner: string, repo: string, token: string) {
  try {
    const res = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
      },
      next: { revalidate: 3600 },
    });

    if (!res.ok) return null;
    const data = await res.json();
    return data.language || null;
  } catch (error) {
    console.error(`Error fetching repo language for ${owner}/${repo}:`, error);
    return null;
  }
}


const GITHUB_SEARCH_Q =
  'is:issue is:open label:"💎 Bounty"';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const rawQ = searchParams.get('q') || '';
    const rawLabel = searchParams.get('label') || '';
    const rawLanguage = searchParams.get('language') || '';
    const rawPage = parseInt(searchParams.get('page') || '1');
    const rawPerPage = parseInt(searchParams.get('per_page') || '30');
    const sort = searchParams.get('sort') || 'updated';
    const order = searchParams.get('order') || 'desc';

    // Validate and sanitize inputs
    if (!isValidSearchQuery(rawQ)) {
      return NextResponse.json(
        { error: 'Invalid search query' },
        { status: 400 }
      );
    }

    const q = sanitizeInput(rawQ);
    const label = sanitizeInput(rawLabel);
    const language = sanitizeInput(rawLanguage);
    const { sanitizedPage: page, sanitizedPerPage: perPage } = validatePagination(rawPage, Math.min(rawPerPage, 100));

    const token = getGithubTokens();
    if (!token) {
      return NextResponse.json({ error: 'No GitHub tokens available' }, { status: 503 });
    }

    let searchQuery = GITHUB_SEARCH_Q;
    if (q) searchQuery += ` ${q}`;
    if (label) searchQuery += ` label:"${label}"`;
    if (language) searchQuery += ` language:${language}`;

    const url =
      'https://api.github.com/search/issues' +
      `?q=${encodeURIComponent(searchQuery)}` +
      `&sort=${sort}&order=${order}&per_page=${perPage}&page=${page}`;

    const res = await fetch(url, {
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
      },
      next: { revalidate: 60 },
    });

    if (!res.ok) {
      const error = await res.text();
      return NextResponse.json(
        { error: 'GitHub API error', status: res.status, detail: error },
        { status: res.status },
      );
    }

    const data = await res.json();
    const total_count = data.total_count || 0;

    // Get unique repos to fetch their primary language
    const repoLanguageMap = new Map<string, string | null>();
    if (data.items && Array.isArray(data.items)) {
      const repoPaths = Array.from(new Set((data.items as { repository_url: string }[]).map((item) =>
        item.repository_url.replace('https://api.github.com/repos/', '')
      )));

      await Promise.all(repoPaths.map(async (path) => {
        const [owner, name] = path.split('/');
        if (!owner || !name) return;
        const lang = await fetchRepoLanguage(owner, name, token);
        repoLanguageMap.set(path, lang);
      }));
    }

    // Normalize for both Renderers (Issues page and Bounties page)
    const issues = (data.items as GitHubItem[] ?? []).map((issue) => {
      const [owner, name] = issue.repository_url
        .replace('https://api.github.com/repos/', '')
        .split('/');

      // Extract bounty amount and difficulty from labels
      const labels = issue.labels ?? [];
      let amount = '0';
      let difficulty = 'medium';
      const labelNames = labels.map((l) => l.name);

      let languageUsed = '';
      labels.forEach((l) => {
        const name = l.name.toLowerCase();
        if (name.startsWith('$')) amount = name.replace('$', '');
        if (['easy', 'medium', 'hard', 'expert'].includes(name)) difficulty = name;

        // Try to match language from labels
        const commonLangs = ['typescript', 'javascript', 'python', 'java', 'go', 'rust', 'cpp', 'csharp', 'php', 'ruby', 'swift', 'kotlin', 'dart', 'html', 'css'];
        if (commonLangs.includes(name)) languageUsed = name;
      });

      const repoPath = issue.repository_url.replace('https://api.github.com/repos/', '');
      const officialRepoLanguage = repoLanguageMap.get(repoPath);

      const normalizedLabels = labels.map((l) => ({
        name: l.name,
        color: l.color ?? '999999',
      }));

      return {
        // Shared/Issues Page fields
        id: issue.id.toString(),
        number: issue.number,
        issueNumber: issue.number,
        title: issue.title,
        html_url: issue.html_url,
        issueUrl: issue.html_url,
        state: issue.state,
        status: issue.state === 'open' ? 'open' : 'closed',
        created_at: issue.created_at,
        createdAt: issue.created_at,
        updated_at: issue.updated_at,
        updatedAt: issue.updated_at,
        comments: issue.comments,
        reactions: issue.reactions?.total_count || 0,
        labels: normalizedLabels,
        body: issue.body || '',
        description: issue.body || '',
        repo_owner: owner,
        repoOwner: owner,
        repo_name: name,
        repoName: name,
        user: issue.user ? {
          login: issue.user.login,
          avatar_url: issue.user.avatar_url,
        } : { login: 'unknown', avatar_url: '' },

        // Bounties Page specific fields
        bountyAmount: amount,
        currency: 'USD',
        difficulty: difficulty,
        language: officialRepoLanguage || languageUsed || null,
        tags: labelNames, estimatedHours: null,
        organizationWebsite: null,
        expiresAt: null,
      };
    });

    return NextResponse.json({
      total_count,
      issues,
      //   bounties: issues, 
      page,
      per_page: perPage,
      has_more: (page * perPage) < Math.min(total_count, 1000)
    });

  } catch (error) {
    console.error('Error fetching bounty issues:', error);
    return NextResponse.json({ error: 'Failed to fetch bounty issues' }, { status: 500 });
  }
}
