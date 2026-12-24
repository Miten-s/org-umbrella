import ENV from "../utils/environment";

/** The people of the main application. LIMS keeps only their ids; names, contact details and
 * signature are always read from backend, so they are never a stale copy. */

const REQUEST_TIMEOUT_MS = 5000;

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

export interface PlatformUserDetails extends PlatformUserOption {
  fullName: string | null;
  phone: string | null;
  userType: string | null;
  status: "active" | "disabled";
  signature: string | null;
  department: string | null;
  designation: string | null;
  location: string | null;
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

export const getPlatformUser = async (
  id: string
): Promise<PlatformUserDetails | null> => {
  const { users } = await request<{ users: PlatformUserDetails[] }>("users", {
    ids: [id],
    details: true
  });
  return users[0] ?? null;
};
