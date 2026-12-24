import ENV from "../utils/environment";

/** The people of the main application. GXP keeps only their ids; names, contact details and
 * signature are always read from backend, so they are never a stale copy. */

const REQUEST_TIMEOUT_MS = 5000;
/** The most ids backend accepts in one lookup. */
const LOOKUP_BATCH = 500;

export interface PlatformUserOption {
  id: string;
  name: string;
  email: string;
}

export interface PlatformUserPage {
  users: PlatformUserOption[];
  metadata: {
    totalCount: number;
    currentPage: number;
    limit: number;
    totalPages: number;
  };
}

const unavailable = () =>
  Object.assign(
    new Error("User details are not available right now. Please try again."),
    { statusCode: 503 }
  );

const request = async <T>(path: string, body: unknown): Promise<T> => {
  if (!ENV.INTERNAL_API_KEY || !ENV.BACKEND_INTERNAL_URL) throw unavailable();
  let response: Response;
  try {
    response = await fetch(
      `${ENV.BACKEND_INTERNAL_URL}/internal/directory/${path}`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-internal-api-key": ENV.INTERNAL_API_KEY
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
      }
    );
  } catch (error) {
    console.error(`backend directory ${path} unreachable:`, error);
    throw unavailable();
  }
  if (!response.ok) {
    console.error(`backend directory ${path} answered ${response.status}`);
    throw unavailable();
  }
  return (await response.json()) as T;
};

/** Active users who can still be given access, `excludeIds` being those who already have it. */
export const searchPlatformUsers = (query: {
  search?: string;
  page: number;
  limit: number;
  excludeIds: string[];
}): Promise<PlatformUserPage> => request("users/search", query);

/** Which of these people are still active on the platform. */
export const activePlatformUserIds = async (
  ids: string[]
): Promise<Set<string>> => {
  const batches: string[][] = [];
  for (let start = 0; start < ids.length; start += LOOKUP_BATCH) {
    batches.push(ids.slice(start, start + LOOKUP_BATCH));
  }
  const pages = await Promise.all(
    batches.map((batch) =>
      request<{ users: { id: string; status: string }[] }>("users", {
        ids: batch,
        details: true
      })
    )
  );
  return new Set(
    pages
      .flatMap((page) => page.users)
      .filter((user) => user.status === "active")
      .map((user) => user.id)
  );
};
