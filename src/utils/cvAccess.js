/**
 * Phase 51 — who may download a CV.
 *
 * One rule, used by both the client and the server so they can never disagree
 * about what the buttons should say.
 *
 * The owner always can. Everyone else needs account-level verification granted
 * from the dashboard, because downloading a CV exports a whole document in one
 * action, while reading the page is just reading.
 *
 * Deliberately account-wide rather than per-document: the owner verifies a
 * person, not each revision of their CV.
 */

export const CV_DOWNLOAD_DENIED_MESSAGE =
  'CV downloads are available to verified accounts. Ask the owner to verify yours.';

/**
 * @param {{ role?: string, cvVerified?: boolean } | null} user
 * @returns {boolean}
 */
export const canDownloadCv = (user) => {
  if (!user) return false;
  if (String(user.role || '').toLowerCase() === 'owner') return true;
  return user.cvVerified === true;
};

/**
 * Why this user cannot download, phrased for the person reading it.
 * Returns an empty string when they can.
 */
export const cvDownloadBlockedReason = (user) => {
  if (canDownloadCv(user)) return '';
  if (!user) return 'Sign in to download your CV.';
  return CV_DOWNLOAD_DENIED_MESSAGE;
};
