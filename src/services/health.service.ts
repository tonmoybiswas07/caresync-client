import { apiRequest } from "@/lib/api/client";

/** `data` payload of `GET /api/v1/health` (see `server/src/modules/health/health.service.ts`). */
export interface HealthReport {
  status: "ok" | "degraded";
  service: string;
  database: "connected" | "disconnected";
  uptimeSeconds: number;
  timestamp: string;
}

/**
 * Calls `GET /health` against the configured API base URL
 * (i.e. `http://localhost:5001/api/v1/health` in local development).
 */
export async function getHealth(signal?: AbortSignal): Promise<HealthReport> {
  const response = await apiRequest<HealthReport>({
    method: "GET",
    url: "/health",
    skipAuth: true,
    signal,
  });

  return response.data;
}
