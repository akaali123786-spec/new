import { NextRequest } from "next/server";
import { headers } from "next/headers";

/**
 * Extracts the client IP address from the request
 * Handles various proxy headers (X-Forwarded-For, X-Real-IP, etc.)
 */
export async function getClientIp(request?: NextRequest): Promise<string | null> {
  // If we have a NextRequest object (API routes)
  if (request) {
    // Check X-Forwarded-For header (most common in production)
    const forwardedFor = request.headers.get("x-forwarded-for");
    if (forwardedFor) {
      // X-Forwarded-For can contain multiple IPs, take the first one
      const ips = forwardedFor.split(",").map((ip) => ip.trim());
      const firstIp = ips[0];
      // Filter out localhost/private IPs in production if needed
      if (firstIp && firstIp !== "::1" && firstIp !== "127.0.0.1") {
        return firstIp;
      }
    }

    // Check X-Real-IP header
    const realIp = request.headers.get("x-real-ip");
    if (realIp && realIp !== "::1" && realIp !== "127.0.0.1") {
      return realIp;
    }

    // Check CF-Connecting-IP (Cloudflare)
    const cfIp = request.headers.get("cf-connecting-ip");
    if (cfIp && cfIp !== "::1" && cfIp !== "127.0.0.1") {
      return cfIp;
    }

    // Fallback to remote address (may not be available in serverless)
    const remoteAddr = request.headers.get("x-remote-addr");
    if (remoteAddr && remoteAddr !== "::1" && remoteAddr !== "127.0.0.1") {
      return remoteAddr;
    }

    // Return the first forwarded IP even if it's localhost (for development)
    if (forwardedFor) {
      const ips = forwardedFor.split(",").map((ip) => ip.trim());
      return ips[0] || null;
    }
  }

  // For server actions, try to get headers
  try {
    const headersList = await headers();
    const forwardedFor = headersList.get("x-forwarded-for");
    if (forwardedFor) {
      const ips = forwardedFor.split(",").map((ip) => ip.trim());
      const firstIp = ips[0];
      if (firstIp) {
        return firstIp;
      }
    }

    const realIp = headersList.get("x-real-ip");
    if (realIp) {
      return realIp;
    }

    const cfIp = headersList.get("cf-connecting-ip");
    if (cfIp) {
      return cfIp;
    }
  } catch (error) {
    // Headers might not be available in all contexts (e.g., in some server actions)
    // This is expected and not an error
  }

  return null;
}

/**
 * Extracts the user agent from the request
 */
export async function getUserAgent(request?: NextRequest): Promise<string | null> {
  if (request) {
    return request.headers.get("user-agent");
  }

  try {
    const headersList = await headers();
    return headersList.get("user-agent");
  } catch (error) {
    return null;
  }
}
