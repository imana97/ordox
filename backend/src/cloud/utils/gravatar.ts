import crypto from 'crypto';

/**
 * Generate Gravatar URL from email address
 * @param email User's email address
 * @param size Image size in pixels (default 200)
 * @param defaultImage Default image type if no gravatar found (default 'identicon')
 * @returns Gravatar URL
 */
export function getGravatarUrl(
  email: string,
  size: number = 200,
  defaultImage: string = 'identicon'
): string {
  const normalizedEmail = email.toLowerCase().trim();
  const hash = crypto.createHash('md5').update(normalizedEmail).digest('hex');
  return `https://www.gravatar.com/avatar/${hash}?s=${size}&d=${defaultImage}`;
}

