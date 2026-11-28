export function instagramProfile(value: string): { label: string; href: string } | null {
  let username = value.trim();
  if (username.startsWith("https://")) {
    try {
      const url = new URL(username);
      if (!["instagram.com", "www.instagram.com"].includes(url.hostname) || url.username || url.password || url.port) return null;
      username = url.pathname.replace(/^\/+|\/+$/g, "");
    } catch { return null; }
  }
  username = username.replace(/^@/, "");
  return /^[a-zA-Z0-9._]{1,30}$/.test(username) ? { label: `@${username}`, href: `https://www.instagram.com/${username}/` } : null;
}
