/**
 * GitHub Token Manager
 * Rotates through multiple tokens to distribute API rate limits
 * and provides health checking for token validity
 */

interface TokenHealth {
  token: string;
  lastUsed: number;
  failureCount: number;
  isHealthy: boolean;
  unhealthyUntil?: number;
}

class GitHubTokenManager {
  private tokens: TokenHealth[] = [];
  private currentIndex = 0;
  private readonly MAX_FAILURES = 3;
  private readonly HEALTH_CHECK_INTERVAL = 5 * 60 * 1000; // 5 minutes

  constructor() {
    const tokenString = process.env.GITHUB_TOKEN || '';
    const tokenArray = tokenString.split(',').filter(t => t.trim());
    
    this.tokens = tokenArray.map(token => ({
      token: token.trim(),
      lastUsed: 0,
      failureCount: 0,
      isHealthy: true,
    }));

    if (this.tokens.length === 0) {
      console.warn('No GitHub tokens configured. API requests may fail.');
    }
  }

  /**
   * Get next available healthy token using round-robin
   */
  getToken(): string {
    if (this.tokens.length === 0) {
      return '';
    }

    for (const token of this.tokens) {
      if (token.unhealthyUntil && Date.now() >= token.unhealthyUntil) {
        token.isHealthy = true;
        token.failureCount = 0;
        token.unhealthyUntil = undefined;
      }
    }
    // Filter healthy tokens
    const healthyTokens = this.tokens.filter(t => t.isHealthy);
    
    if (healthyTokens.length === 0) {
      // All tokens unhealthy, reset and try again
      console.warn('All tokens marked unhealthy, resetting health status');
      this.tokens.forEach(t => {
        t.isHealthy = true;
        t.failureCount = 0;
      });
      return this.tokens[0].token;
    }

    // Round-robin through healthy tokens
    this.currentIndex = (this.currentIndex + 1) % this.tokens.length;
    
    let attempts = 0;
    while (!this.tokens[this.currentIndex].isHealthy && attempts < this.tokens.length) {
      this.currentIndex = (this.currentIndex + 1) % this.tokens.length;
      attempts++;
    }

    const selectedToken = this.tokens[this.currentIndex];
    selectedToken.lastUsed = Date.now();
    
    return selectedToken.token;
  }

  /**
   * Mark a token as failed (e.g., rate limit exceeded, unauthorized)
   */
  markTokenFailure(token: string) {
    const tokenHealth = this.tokens.find(t => t.token === token);
    if (!tokenHealth) return;

    tokenHealth.failureCount++;
    
    if (tokenHealth.failureCount >= this.MAX_FAILURES) {
      tokenHealth.isHealthy = false;
      tokenHealth.unhealthyUntil = Date.now() + this.HEALTH_CHECK_INTERVAL;
      console.warn(`GitHub token marked unhealthy after ${this.MAX_FAILURES} failures`);
    }
  }

  /**
   * Get token statistics for monitoring
   */
  getStats() {
    return {
      total: this.tokens.length,
      healthy: this.tokens.filter(t => t.isHealthy).length,
      tokens: this.tokens.map(t => ({
        preview: t.token.substring(0, 10) + '...',
        isHealthy: t.isHealthy,
        failureCount: t.failureCount,
        lastUsed: t.lastUsed,
      })),
    };
  }
}

// Singleton instance
const tokenManager = new GitHubTokenManager();

export function getGithubTokens(): string {
  return tokenManager.getToken();
}

export function markGithubTokenFailure(token: string) {
  tokenManager.markTokenFailure(token);
}

export function getGithubTokenStats() {
  return tokenManager.getStats();
}
