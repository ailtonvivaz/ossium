import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';

export const runtime = 'nodejs';

interface YCCompany {
  name: string;
  slug: string;
  former_names?: string[];
  one_liner?: string;
  long_description?: string;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = (searchParams.get('slug') || '').trim();

    if (!slug) {
      return new Response('Missing slug', { status: 400 });
    }

    let name = slug;
    let formerNames: string[] = [];
    let description = '';

    try {
      const res = await fetch('https://yc-oss.github.io/api/tags/open-source.json', {
        cache: 'force-cache',
      });
      if (res.ok) {
        const list = (await res.json()) as YCCompany[];
        const company = list.find((c) => c.slug === slug);
        if (company) {
          name = company.name || name;
          formerNames = company.former_names || [];
          description = company.one_liner || company.long_description || '';
        }
      }
    } catch (e) {
      console.error('Failed to fetch YC company for OG', e);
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
                'linear-gradient(135deg, rgba(250, 204, 21, 0.1) 0%, rgba(167, 139, 250, 0.1) 100%)',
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
                Y Combinator · Open Source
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

            {formerNames.length > 0 && (
              <div style={{ display: 'flex', marginBottom: '16px' }}>
                <p
                  style={{
                    fontSize: '26px',
                    color: 'rgba(255, 255, 255, 0.55)',
                    margin: 0,
                  }}
                >
                  formerly {formerNames.join(', ')}
                </p>
              </div>
            )}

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
            <span>~/home/yc-oss/{slug}</span>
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
