export function getYoutubeEmbedUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = parsed.pathname.slice(1).split('/')[0];
      return id && /^[a-zA-Z0-9_-]{6,15}$/.test(id)
        ? `https://www.youtube.com/embed/${id}`
        : null;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      if (parsed.pathname.startsWith('/embed/')) {
        const id = parsed.pathname.split('/embed/')[1]?.split('/')[0];
        return id && /^[a-zA-Z0-9_-]{6,15}$/.test(id)
          ? `https://www.youtube.com/embed/${id}`
          : null;
      }
      if (parsed.pathname.startsWith('/shorts/')) {
        const id = parsed.pathname.split('/shorts/')[1]?.split('/')[0];
        return id && /^[a-zA-Z0-9_-]{6,15}$/.test(id)
          ? `https://www.youtube.com/embed/${id}`
          : null;
      }
      const id = parsed.searchParams.get('v');
      return id && /^[a-zA-Z0-9_-]{6,15}$/.test(id)
        ? `https://www.youtube.com/embed/${id}`
        : null;
    }
    return null;
  } catch {
    return null;
  }
}

export function isDirectVideoUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    return /\.(mp4|webm|ogg)(\?.*)?$/i.test(parsed.pathname);
  } catch {
    return false;
  }
}

export function getSafeExternalUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}
