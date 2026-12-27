import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = (searchParams.get('slug') || '').trim();

    if (!slug) {
      return new Response('Missing slug', { status: 400 });
    }

    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL ||
      (request.url.includes('localhost')
        ? 'http://localhost:3000'
        : 'https://ossium.in');

    let name = slug;
    let description = '';
    let technologies: string[] = [];
    let totalProjects = 0;
    let lastYear = '';

    try {
      const res = await fetch(`${baseUrl}/api/gsoc/${slug}`, {
        cache: 'force-cache',
      });
      if (res.ok) {
        const data = await res.json();
        name = data.name || name;
        description = data.description || '';
        technologies = Array.isArray(data.technologies) ? data.technologies : [];
        totalProjects = data.totalProjects || 0;
        const years: number[] = Array.isArray(data.participationYears)
          ? data.participationYears
          : [];
        if (years.length > 0) lastYear = String(Math.max(...years));
      }
    } catch (e) {
      console.error('Failed to fetch GSoC org for OG', e);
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
                'linear-gradient(135deg, rgba(250, 204, 21, 0.1) 0%, rgba(96, 165, 250, 0.1) 100%)',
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
                GSoC Organization {lastYear ? `· ${lastYear}` : ''}
              </p>
            </div>

            <div style={{ display: 'flex', marginBottom: '24px' }}>
              <h1
                style={{
                  display: 'flex',
                  fontSize: '72px',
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
                    fontSize: '30px',
                    color: 'rgba(255, 255, 255, 0.85)',
                    margin: 0,
                    maxWidth: '900px',
                  }}
                >
                  {description.length > 140
                    ? description.substring(0, 140) + '…'
                    : description}
                </p>
              </div>
            )}

            <div style={{ display: 'flex', gap: '56px', alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span
                  style={{
                    fontSize: '44px',
                    fontWeight: 'bold',
                    color: '#60A5FA',
                  }}
                >
                  {totalProjects || '—'}
                </span>
                <span style={{ fontSize: '22px', color: 'rgba(255, 255, 255, 0.6)' }}>
                  Projects
                </span>
              </div>
              {technologies.length > 0 && (
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '12px',
                    maxWidth: '760px',
                  }}
                >
                  {technologies.slice(0, 6).map((tech) => (
                    <span
                      key={tech}
                      style={{
                        display: 'flex',
                        padding: '8px 18px',
                        borderRadius: '999px',
                        border: '1px solid rgba(255, 255, 255, 0.25)',
                        color: 'rgba(255, 255, 255, 0.8)',
                        fontSize: '24px',
                      }}
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              )}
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
            <span>~/home/gsoc/{slug}</span>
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
