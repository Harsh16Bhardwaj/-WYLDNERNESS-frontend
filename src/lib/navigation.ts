export function safeReturnPath(value: string | null | undefined) {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return '/';
  }

  try {
    const url = new URL(value, 'https://wylderness.local');

    if (
      url.origin !== 'https://wylderness.local' ||
      ['/login', '/register', '/forgot-password', '/reset-password'].includes(url.pathname)
    ) {
      return '/';
    }

    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return '/';
  }
}
