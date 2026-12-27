/* eslint-disable @next/next/no-img-element */
import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const username = searchParams.get('username') || 'user';

        let userData;
        try {
            const baseUrl =
                process.env.NEXT_PUBLIC_APP_URL ||
                (request.url.includes('localhost')
                    ? 'http://localhost:3000'
                    : 'https://ossium.in');

            // Replace this fetch
            const response = await fetch(`${baseUrl}/api/profile/${username}/meta`, {
                cache: 'force-cache',
            });
            if (response.ok) {
                userData = await response.json();
            }
        } catch (error) {
            console.error('Error fetching user data:', error);
        }

        const name = userData?.user?.name || username;
        const bio = userData?.user?.bio || 'Open Source Contributor';
        const avatarUrl = userData?.user?.avatarUrl || userData?.user?.image;
        const stats = userData?.stats;
        const isPremium = userData?.user?.isPremium || false;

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
                        position: 'relative', // Ensure root is relative for absolute children
                    }}
                >
                    {/* Gradient Overlay */}
                    <div
                        style={{
                            position: 'absolute',
                            inset: 0,
                            display: 'flex', // Added display: flex even if empty/single child for safety
                            background:
                                'linear-gradient(135deg, rgba(250, 204, 21, 0.1) 0%, rgba(168, 85, 247, 0.1) 100%)',
                        }}
                    />

                    {/* Main Content */}
                    <div
                        style={{
                            flex: 1,
                            justifyContent: 'center',
                            display: 'flex',
                            padding: '60px',
                            gap: '100px',
                            alignItems: 'center',
                            position: 'relative',
                            zIndex: 10, // Ensure this is a number, not a string
                        }}
                    >
                        {avatarUrl && (
                            <div
                                style={{
                                    display: 'flex', // Added display: flex
                                    flexShrink: 0,
                                    width: '350px',
                                    height: '350px',
                                    borderRadius: '24px',
                                    border: '4px solid rgba(255, 255, 255, 0.1)',
                                    overflow: 'hidden',
                                    backgroundColor: '#1f1f1f',
                                }}
                            >
                                <img
                                    src={avatarUrl}
                                    alt={name}
                                    width="350"
                                    height="350"
                                    style={{
                                        width: '100%',
                                        height: '100%',
                                        objectFit: 'cover',
                                    }}
                                />
                            </div>
                        )}

                        <div
                            style={{
                                flex: 1,
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'center',
                            }}
                        >
                            {/* Name + Badge */}
                            <div
                                style={{
                                    display: 'flex',
                                    flexDirection: 'row', // Explicitly defined
                                    alignItems: 'center',
                                    gap: '16px',
                                    marginBottom: '8px',
                                }}
                            >
                                <h1
                                    style={{
                                        display: 'flex', // h1 also needs display: flex if it has children or specific spacing
                                        fontSize: '64px',
                                        fontWeight: 'bold',
                                        color: 'white',
                                        margin: 0,
                                    }}
                                >
                                    {name}
                                </h1>

                            </div>

                            {/* Username */}
                            <div style={{ display: 'flex' }}>
                                <p
                                    style={{
                                        fontSize: '36px',
                                        color: 'rgba(255, 255, 255, 0.7)',
                                        margin: '0 0 15px 0',
                                    }}
                                >
                                    @{username}
                                </p>
                            </div>

                            {/* Bio */}
                            <div style={{ display: 'flex', marginBottom: '40px' }}>
                                <p
                                    style={{
                                        fontSize: '28px',
                                        color: 'rgba(255, 255, 255, 0.85)',
                                        margin: 0,
                                        maxWidth: '700px',
                                    }}
                                >
                                    {bio.length > 80 ? bio.substring(0, 80) + '...' : bio}
                                </p>
                            </div>

                            {stats && (
                                <div style={{ display: 'flex', gap: '64px' }}>
                                    <div
                                        style={{
                                            display: 'flex',
                                            flexDirection: 'column',
                                            alignItems: 'flex-start',
                                        }}
                                    >
                                        <span
                                            style={{
                                                fontSize: '52px',
                                                fontWeight: 'bold',
                                                color: '#A78BFA',
                                            }}
                                        >
                                            {stats.totalPRs}
                                        </span>
                                        <span
                                            style={{
                                                fontSize: '22px',
                                                color: 'rgba(255, 255, 255, 0.6)',
                                            }}
                                        >
                                            Pull Requests
                                        </span>
                                    </div>
                                    <div
                                        style={{
                                            display: 'flex',
                                            flexDirection: 'column',
                                            alignItems: 'flex-start',
                                        }}
                                    >
                                        <span
                                            style={{
                                                fontSize: '52px',
                                                fontWeight: 'bold',
                                                color: '#60A5FA',
                                            }}
                                        >
                                            {stats.totalIssues}
                                        </span>
                                        <span
                                            style={{
                                                fontSize: '22px',
                                                color: 'rgba(255, 255, 255, 0.6)',
                                            }}
                                        >
                                            Issues
                                        </span>
                                    </div>
                                    <div
                                        style={{
                                            display: 'flex',
                                            flexDirection: 'column',
                                            alignItems: 'flex-start',
                                        }}
                                    >
                                        <span
                                            style={{
                                                fontSize: '52px',
                                                fontWeight: 'bold',
                                                color: '#FACC15',
                                            }}
                                        >
                                            {stats.contributionScore}
                                        </span>
                                        <span
                                            style={{
                                                fontSize: '22px',
                                                color: 'rgba(255, 255, 255, 0.6)',
                                            }}
                                        >
                                            Score
                                        </span>
                                    </div>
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
                            <span style={{ color: 'rgba(255, 255, 255, 0.5)' }}>
                                https://
                            </span>
                            <span style={{ color: 'white', fontWeight: 'bold' }}>
                                ossium.in
                            </span>
                        </span>
                        <span>~/u/{username}</span>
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