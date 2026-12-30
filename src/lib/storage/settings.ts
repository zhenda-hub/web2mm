export interface Settings {
  platform: string;
  apiKey: string;
  freeMode?: boolean;
  model: string;
}

const DEFAULT_SETTINGS: Settings = {
  platform: 'siliconflow',
  apiKey: '',
  model: 'Qwen/Qwen2.5-7B-Instruct',
};

const STORAGE_KEY = 'web2mm_settings';

export async function loadSettings(): Promise<Settings> {
  const result = await browser.storage.local.get(STORAGE_KEY);
  return { ...DEFAULT_SETTINGS, ...(result[STORAGE_KEY] as Partial<Settings> | undefined) };
}

export async function saveSettings(settings: Partial<Settings>): Promise<void> {
  const current = await loadSettings();
  await browser.storage.local.set({ [STORAGE_KEY]: { ...current, ...settings } });
}
