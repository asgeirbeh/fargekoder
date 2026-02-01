// Simple in-memory rate limiter
const rateLimitMap = new Map();

// Clean up old entries every 5 minutes
setInterval(() => {
    const now = Date.now();
    for (const [key, value] of rateLimitMap.entries()) {
        if (now - value.resetTime > 60000) { // 1 minute
            rateLimitMap.delete(key);
        }
    }
}, 300000); // 5 minutes

export function rateLimit(identifier, limit = 10, windowMs = 60000) {
    const now = Date.now();
    const record = rateLimitMap.get(identifier);

    if (!record) {
        rateLimitMap.set(identifier, {
            count: 1,
            resetTime: now + windowMs,
        });
        return { allowed: true, remaining: limit - 1 };
    }

    if (now > record.resetTime) {
        // Reset the window
        rateLimitMap.set(identifier, {
            count: 1,
            resetTime: now + windowMs,
        });
        return { allowed: true, remaining: limit - 1 };
    }

    if (record.count >= limit) {
        return {
            allowed: false,
            remaining: 0,
            retryAfter: Math.ceil((record.resetTime - now) / 1000),
        };
    }

    record.count++;
    return { allowed: true, remaining: limit - record.count };
}
