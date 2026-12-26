export const ACCESS_TOKEN_KEY = "frenchAloudAccessToken";

export class AccessRequestError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export const accessError = (status: number) => {
  if (status === 401)
    return "Access token rejected. Open Settings to check or update it.";
  if (status === 503)
    return "Service is not configured or is unavailable. Contact the site owner.";
  return "Unable to connect. Check your connection and try again.";
};

/** The same failures, worded for someone already in Settings. */
export const settingsAccessError = (status: number) =>
  status === 401 ? "Check the token and try again." : accessError(status);

/** A successful HTTP response must also contain a usable voices list. */
export const testAccessToken = async (token: string, signal: AbortSignal) => {
  const response = await fetch("/api/voices", {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
    signal,
  });
  if (!response.ok)
    throw new AccessRequestError(response.status, accessError(response.status));
  const data: unknown = await response.json();
  if (
    !data ||
    typeof data !== "object" ||
    !("voices" in data) ||
    !Array.isArray(data.voices) ||
    !data.voices.length ||
    !data.voices.every(
      (voice: unknown) =>
        voice !== null &&
        typeof voice === "object" &&
        "id" in voice &&
        typeof voice.id === "string" &&
        voice.id.length > 0 &&
        "name" in voice &&
        typeof voice.name === "string",
    )
  )
    throw new Error(
      "The service returned an invalid voice list. Token was not saved.",
    );
};
