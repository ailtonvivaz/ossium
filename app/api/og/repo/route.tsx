import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';

export const runtime = 'nodejs';

function formatCount(n: number | null | undefined): string {
  if (n == null) return '—';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const owner = (searchParams.get('owner') || '').trim();
    const repo = (searchParams.get('repo') || '').trim();

    if (!owner || !repo) {
      return new Response('Missing owner or repo', { status: 400 });
    }

    let name = `${owner}/${repo}`;
    let description = '';
    let stars: number | null = null;
    let forks: number | null = null;
    let language = '';

    try {
      const res = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
        headers: { 'User-Agent': 'ossium-og' },
        cache: 'force-cache',
      });
      if (res.ok) {
        const data = await res.json();
        name = data.full_name || name;
        description = data.description || '';
        stars = data.stargazers_count ?? null;
        forks = data.forks_count ?? null;
        language = data.language || '';
      }
    } catch (e) {
      console.error('Failed to fetch repo meta for OG', e);
    }

    return new ImageResponse(
      (
        <div
          style={{
            height: '100%',
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            backgroundColor: '#000000',
            backgroundImage:
              'radial-gradient(circle at 25px 25px, rgba(255, 255, 255, 0.05) 2%, transparent 0%), radial-gradient(circle at 75px 75px, rgba(255, 255, 255, 0.05) 2%, transparent 0%)',
            backgroundSize: '100px 100px',
            position: 'relative',
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              background:
                'linear-gradient(135deg, rgba(250, 204, 21, 0.1) 0%, rgba(168, 85, 247, 0.1) 100%)',
            }}
          />

          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              padding: '60px',
              position: 'relative',
              zIndex: 10,
            }}
          >
            <div style={{ display: 'flex', marginBottom: '20px' }}>
              <p
                style={{
                  fontSize: '28px',
                  fontWeight: 600,
                  letterSpacing: '2px',
                  color: '#22C55E',
                  margin: 0,
                  textTransform: 'uppercase',
                }}
              >
                Open Source Project
              </p>
            </div>

            <div style={{ display: 'flex', marginBottom: '24px' }}>
              <h1
                style={{
                  display: 'flex',
                  fontSize: '76px',
                  fontWeight: 'bold',
                  color: 'white',
                  margin: 0,
                }}
              >
                {name}
              </h1>
            </div>

            {description && (
              <div style={{ display: 'flex', marginBottom: '48px' }}>
                <p
                  style={{
                    fontSize: '32px',
                    color: 'rgba(255, 255, 255, 0.85)',
                    margin: 0,
                    maxWidth: '900px',
                  }}
                >
                  {description.length > 120
                    ? description.substring(0, 120) + '…'
                    : description}
                </p>
              </div>
            )}

            <div style={{ display: 'flex', gap: '56px' }}>
              {language && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <span
                    style={{
                      display: 'flex',
                      width: '24px',
                      height: '24px',
                      borderRadius: '50%',
                      backgroundColor: '#FACC15',
                    }}
                  />
                  <span
                    style={{
                      fontSize: '30px',
                      color: 'rgba(255, 255, 255, 0.7)',
                    }}
                  >
                    {language}
                  </span>
                </div>
              )}
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span
                  style={{
                    fontSize: '44px',
                    fontWeight: 'bold',
                    color: '#60A5FA',
                  }}
                >
                  {formatCount(stars)}
                </span>
                <span style={{ fontSize: '22px', color: 'rgba(255, 255, 255, 0.6)' }}>
                  Stars
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span
                  style={{
                    fontSize: '44px',
                    fontWeight: 'bold',
                    color: '#A78BFA',
                  }}
                >
                  {formatCount(forks)}
                </span>
                <span style={{ fontSize: '22px', color: 'rgba(255, 255, 255, 0.6)' }}>
                  Forks
                </span>
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '0 60px 40px 60px',
              color: 'rgba(255, 255, 255, 0.5)',
              fontSize: '28px',
              fontWeight: 500,
            }}
          >
            <span>
              <span style={{ color: 'rgba(255, 255, 255, 0.5)' }}>https://</span>
              <span style={{ color: 'white', fontWeight: 'bold' }}>ossium.in</span>
            </span>
            <span>Find issues & contribute</span>
          </div>
        </div>
      ),
      {
        width: 1200,
        height: 630,
      }
    );
  } catch (e) {
    console.error(e);
    return new Response('Failed to generate image', { status: 500 });
  }
}
