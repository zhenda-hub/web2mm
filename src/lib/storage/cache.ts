const CACHE_PREFIX = 'web2mm_cache:';
const CACHE_TTL = 24 * 60 * 60 * 1000; // 24 小时

export interface CacheEntry {
  markdown: string;
  title: string;
  url: string;
  timestamp: number;
}

// 简单哈希：textContent 特征 + model
function generateCacheKey(textContent: string, model: string): string {
  const len = textContent.length;
  const raw = `${textContent}:${len}:${model}`;

  // djb2 hash
  let hash = 5381;
  for (let i = 0; i < raw.length; i++) {
    hash = ((hash << 5) + hash) ^ raw.charCodeAt(i);
  }
  return CACHE_PREFIX + (hash >>> 0).toString(36);
}

export async function getCachedResult(
  textContent: string,
  model: string
): Promise<CacheEntry | null> {
  const key = generateCacheKey(textContent, model);

  const entry = (await browser.storage.local.get(key))[key] as CacheEntry | undefined;
  if (!entry) return null;
  if (Date.now() - entry.timestamp > CACHE_TTL) {
    await browser.storage.local.remove(key);
    return null;
  }
  return entry;
}

export async function setCachedResult(
  textContent: string,
  model: string,
  entry: Omit<CacheEntry, 'timestamp'>
): Promise<void> {
  const key = generateCacheKey(textContent, model);
  const value: CacheEntry = { ...entry, timestamp: Date.now() };

  await browser.storage.local.set({ [key]: value });
}

export async function clearCache(): Promise<void> {
  const items = await browser.storage.local.get(null);
  const keys = Object.keys(items).filter(key => key.startsWith(CACHE_PREFIX));
  if (keys.length) await browser.storage.local.remove(keys);
}
