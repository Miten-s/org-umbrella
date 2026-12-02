import ENV from "../utils/environment";

const REQUEST_TIMEOUT_MS = 5000;

/** E-signature: backend owns passwords, so LIMS asks it to check one. */
export const verifyPassword = async (
  platformUserId: string,
  password: string
): Promise<boolean> => {
  if (!ENV.INTERNAL_API_KEY || !ENV.BACKEND_INTERNAL_URL)
    throw Object.assign(new Error("E-signature is not available right now."), {
      statusCode: 503
    });

  let response: Response;
  try {
    response = await fetch(
      `${ENV.BACKEND_INTERNAL_URL}/internal/directory/verify-password`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-internal-api-key": ENV.INTERNAL_API_KEY
        },
        body: JSON.stringify({ userId: platformUserId, password }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
      }
    );
  } catch (error) {
    console.error("backend verify-password unreachable:", error);
    throw Object.assign(new Error("E-signature is not available right now."), {
      statusCode: 503
    });
  }
  if (!response.ok) {
    console.error(`backend verify-password answered ${response.status}`);
    throw Object.assign(new Error("E-signature is not available right now."), {
      statusCode: 503
    });
  }
  const body = (await response.json().catch(() => ({}))) as { valid?: boolean };
  return body.valid === true;
};
