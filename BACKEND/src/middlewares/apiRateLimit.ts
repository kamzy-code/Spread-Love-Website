import { NextFunction, Request, Response } from "express";
import rateLimit, { Options } from "express-rate-limit";
import logger from "../utils/logger";
import { clientIp } from "../utils/clientIp";

// Blocked requests never reach the request logger, so record them here —
// otherwise a "I couldn't log in" report leaves no trace in the logs.
const logAndReject = (limiter: string) => (req: Request, res: Response, _next: NextFunction, options: Options) => {
  logger.warn("Rate limit exceeded", {
    service: "apiRateLimit",
    action: "RATE_LIMITED",
    limiter,
    method: req.method,
    url: req.originalUrl,
    ip: clientIp(req),
  });
  res.status(options.statusCode).json(options.message);
};

// Global per-visitor limit on /api. An IP is often shared (office Wi-Fi,
// mobile carriers), so this is sized for several people behind one address.
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 300,
  keyGenerator: clientIp,
  message: { message: "Too many requests. Please try again in a few minutes." },
  // Paystack webhook retries can burst from the same IP; signature
  // verification is the auth barrier, rate limiting adds nothing here.
  skip: (req) => req.originalUrl === "/api/payment/webhook",
  handler: logAndReject("api"),
});

// Password-guessing guard. Only failed sign-ins count, and they're counted per
// IP + email so one rep's typos don't lock out colleagues on the same network.
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => `${clientIp(req)}|${String(req.body?.email ?? "").trim().toLowerCase()}`,
  // Keep "email"/"password" out of this text — the login form matches on those
  // words to decide which field to mark as wrong.
  message: { message: "Too many failed sign-in attempts. Please try again in 15 minutes." },
  handler: logAndReject("login"),
});
