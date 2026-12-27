import { NextRequest, NextResponse } from 'next/server';
import { getGithubTokens, markGithubTokenFailure } from '@/lib/github/tokens';
import { sanitizeInput, validatePagination, isValidSearchQuery } from '@/lib/security';

interface GitHubIssue {
  number: number;
  title: string;
  html_url: string;
  state: string;
  created_at: string;
  updated_at: string;
  comments: number;
  labels: Array<{
    name: string;
    color: string;
  }>;
  user: {
    login: string;
    avatar_url: string;
  };
  repository_url: string;
  body?: string;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const rawQuery = searchParams.get('q') || '';
    const rawLabel = searchParams.get('label') || '';
    const rawLanguage = searchParams.get('language') || '';
    const rawSort = searchParams.get('sort') || 'updated';
    const rawOrder = searchParams.get('order') || 'desc';
    const rawPage = parseInt(searchParams.get('page') || '1');
    const rawPerPage = parseInt(searchParams.get('per_page') || '30');

    // Validate search query
    if (!isValidSearchQuery(rawQuery)) {
      return NextResponse.json(
        { error: 'Invalid search query' },
        { status: 400 }
      );
    }

    // Sanitize inputs
    const query = sanitizeInput(rawQuery);
    const label = sanitizeInput(rawLabel);
    const language = sanitizeInput(rawLanguage);
    const sort = ['updated', 'created', 'comments'].includes(rawSort) ? rawSort : 'updated';
    const order = ['asc', 'desc'].includes(rawOrder) ? rawOrder : 'desc';
    const { sanitizedPage: page, sanitizedPerPage: perPage } = validatePagination(rawPage, Math.min(rawPerPage, 100));

    const token = getGithubTokens();
    if (!token) {
      return NextResponse.json(
        { error: 'No GitHub tokens available' },
        { status: 503 }
      );
    }

    // Build GitHub search query
    let searchQuery = 'is:issue is:open';
    
    // Add label filter
    if (label) {
      searchQuery += ` label:"${label}"`;
    }
    
    // Add language filter (search in repo language)
    if (language) {
      searchQuery += ` language:${language}`;
    }
    
    // Add text search
    if (query) {
      searchQuery += ` ${query}`;
    }

    const headers = {
      'Authorization': `Bearer ${token}`,
      'Accept': 'application/vnd.github.v3+json',
      'User-Agent': 'ossium-App'
    };

    // GitHub search API
    const searchUrl = `https://api.github.com/search/issues?q=${encodeURIComponent(searchQuery)}&sort=${sort}&order=${order}&per_page=${perPage}&page=${page}`;
    
    const response = await fetch(searchUrl, { headers });

    if (!response.ok) {
      // Mark token as failed if rate limited or unauthorized
      if (response.status === 403 || response.status === 401) {
        markGithubTokenFailure(token);
      }
      
      const errorText = await response.text();
      console.error('GitHub API error:', response.status, errorText);
      return NextResponse.json(
        { error: `GitHub API error: ${response.statusText}`, details: errorText },
        { status: response.status }
      );
    }

    const data = await response.json();
    interface GithubLabel {
      id: number;
      name: string;
      color: string;
      [key: string]: unknown;
    }

    interface GithubIssueItem {
      number: number;
      title: string;
      html_url: string;
      state: string;
      created_at: string;
      updated_at: string;
      comments: number;
      labels: GithubLabel[];
      user: { login: string; avatar_url: string };
      repository_url: string;
      body: string;
    }

    const issues = (data.items || []).map((item: GithubIssueItem) => {
      // Extract repo owner and name from repository_url
      const repoMatch = item.repository_url?.match(/\/repos\/([^\/]+)\/([^\/]+)/);
      const repoOwner = repoMatch ? repoMatch[1] : '';
      const repoName = repoMatch ? repoMatch[2] : '';

      return {
        number: item.number,
        title: item.title,
        html_url: item.html_url,
        state: item.state,
        created_at: item.created_at,
        updated_at: item.updated_at,
        comments: item.comments || 0,
        labels: item.labels || [],
        user: item.user || { login: 'unknown', avatar_url: '' },
        repository_url: item.repository_url,
        body: item.body || '',
        // Add extracted repo info for convenience
        repo_owner: repoOwner,
        repo_name: repoName,
      } as GitHubIssue & { repo_owner?: string; repo_name?: string };
    });

    return NextResponse.json({
      total_count: data.total_count || 0,
      issues,
      page,
      per_page: perPage,
      has_more: issues.length === perPage
    });
  } catch (error) {
    console.error('Error fetching GitHub issues:', error);
    return NextResponse.json(
      { error: 'Failed to fetch GitHub issues', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

