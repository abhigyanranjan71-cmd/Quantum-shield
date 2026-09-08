import rateLimit from 'express-rate-limit';

// Standard API rate limiter (100 requests per minute)
export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many requests. Please slow down and try again later.'
  }
});

// Stricter rate limiter for authentication endpoints (15 attempts per 15 minutes)
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many authentication attempts. Please try again after 15 minutes.'
  }
});

// Stricter rate limiter for live network TLS scans (20 scans per 5 minutes)
export const liveScanLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Live TLS scanning rate limit reached. Maximum 20 scans per 5 minutes.'
  }
});
