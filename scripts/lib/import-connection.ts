export function importConnectionString(databaseUrl: string | undefined, password?: string): string {
  if (!databaseUrl) {
    throw new Error('--database-url or DATABASE_URL is required; no records were imported');
  }
  let url: URL;
  try {
    url = new URL(databaseUrl);
  } catch {
    throw new Error('Database URL must be a valid PostgreSQL URL');
  }
  if (url.protocol !== 'postgres:' && url.protocol !== 'postgresql:') {
    throw new Error('Database URL must use postgres:// or postgresql://');
  }
  if (password !== undefined) {
    url.password = encodeURIComponent(password);
    // pg gives query-string credentials precedence over URL userinfo.
    url.searchParams.delete('password');
  }
  return url.toString();
}
