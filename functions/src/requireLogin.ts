import type {Request} from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import {auth} from "./firebase";

/**
 * Checks that a request carries a valid Firebase login, sent as
 * "Authorization: Bearer <ID token>".
 *
 * @param {Request} request - The incoming request.
 * @return {Promise<boolean>} Whether the caller is logged in.
 */
export async function isLoggedIn(request: Request): Promise<boolean> {
  const match = /^Bearer (.+)$/.exec(request.headers.authorization ?? "");
  if (!match) return false;

  try {
    await auth.verifyIdToken(match[1]);
    return true;
  } catch (error) {
    logger.warn("Rejected an invalid login token", error);
    return false;
  }
}
