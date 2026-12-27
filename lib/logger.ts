const DISCORD_WEBHOOK_URL = process.env.DISCORD_LOG_WEBHOOK_URL;

type LogLevel = 'error' | 'warn' | 'info' | 'debug';

interface DiscordEmbed {
    title: string;
    description: string;
    color: number;
    fields: { name: string; value: string; inline?: boolean }[];
    timestamp: string;
    footer?: { text: string };
}

function getEmbedColor(level: LogLevel): number {
    switch (level) {
        case 'error': return 16711680; // Red
        case 'warn': return 16776960;  // Yellow
        case 'info': return 65280;     // Green
        case 'debug': return 8421504;  // Gray
        default: return 65280;
    }
}

function getLevelTitle(level: LogLevel): string {
    return `[${level.toUpperCase()}]`;
}

export async function logToDiscord(
    level: LogLevel,
    message: string,
    context?: Record<string, unknown>
): Promise<void> {
    if (!DISCORD_WEBHOOK_URL) {
        console.warn('DISCORD_LOG_WEBHOOK_URL not configured');
        return;
    }

    const embed: DiscordEmbed = {
        title: `${getLevelTitle(level)} ${process.env.NODE_ENV === 'production' ? 'PROD' : 'DEV'}`,
        description: message,
        color: getEmbedColor(level),
        fields: [],
        timestamp: new Date().toISOString(),
        footer: {
            text: 'ossium logs',
        },
    };

    if (context) {
        const contextEntries = Object.entries(context);
        // Discord has a 1024 char limit per field value, so we truncate if needed
        contextEntries.forEach(([key, value]) => {
            const stringValue = typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value);
            const truncatedValue = stringValue.length > 1000 ? stringValue.slice(0, 1000) + '...' : stringValue;
            embed.fields.push({ name: key, value: truncatedValue, inline: true });
        });
    }

    try {
        await fetch(DISCORD_WEBHOOK_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ embeds: [embed] }),
        });
    } catch (error) {
        console.error('Failed to send log to Discord:', error);
    }
}

export const logger = {
    error: (message: string, context?: Record<string, unknown>) => 
        logToDiscord('error', message, context),
    
    warn: (message: string, context?: Record<string, unknown>) => 
        logToDiscord('warn', message, context),
    
    info: (message: string, context?: Record<string, unknown>) => 
        logToDiscord('info', message, context),
    
    debug: (message: string, context?: Record<string, unknown>) => 
        logToDiscord('debug', message, context),
};

export const log = logger;
export default logger;