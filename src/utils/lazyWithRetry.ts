import { lazy, type ComponentType } from 'react';

const RELOAD_GUARD_KEY = 'tensicare_chunk_reload_at';
const RELOAD_COOLDOWN_MS = 10_000;

function isDynamicImportFetchError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return /Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk .* failed|error loading dynamically imported module/i.test(
    msg
  );
}

export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>
) {
  return lazy(async () => {
    try {
      const mod = await importer();
      try {
        sessionStorage.removeItem(RELOAD_GUARD_KEY);
      } catch {
        // Ignore storage errors
      }
      return mod;
    } catch (firstErr) {
      if (isDynamicImportFetchError(firstErr)) {
        await new Promise((resolve) => setTimeout(resolve, 350));
        try {
          const retryMod = await importer();
          try {
            sessionStorage.removeItem(RELOAD_GUARD_KEY);
          } catch {
            // Ignore storage errors
          }
          return retryMod;
        } catch (secondErr) {
          if (typeof window !== 'undefined' && isDynamicImportFetchError(secondErr)) {
            try {
              const lastReload = Number(sessionStorage.getItem(RELOAD_GUARD_KEY) || '0');
              if (!lastReload || Date.now() - lastReload > RELOAD_COOLDOWN_MS) {
                sessionStorage.setItem(RELOAD_GUARD_KEY, String(Date.now()));
                window.location.reload();
                return new Promise<{ default: T }>(() => {});
              }
            } catch {
              // Fall through to error boundary if storage blocked
            }
          }
          throw secondErr;
        }
      }
      throw firstErr;
    }
  });
}
