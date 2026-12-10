import { Request } from "express";

// Production traffic arrives through Cloudflare (in front of Render), so
// req.ip is a proxy address shared by many visitors. Cloudflare sets
// cf-connecting-ip to the real visitor and overwrites anything the client
// sends. Locally the header is absent and req.ip is already right.
export const clientIp = (req: Request): string => {
  const header = req.headers["cf-connecting-ip"];
  return (typeof header === "string" && header) || req.ip || "unknown";
};
