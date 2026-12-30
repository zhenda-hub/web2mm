import { renderMindmap } from '@/lib/markmap/render';
import { loadSettings, saveSettings } from '@/lib/storage/settings';
import { clearCache } from '@/lib/storage/cache';
import { MODELS } from '@/lib/ai/models';

type ViewName = 'welcome' | 'loading' | 'result' | 'settings' | 'error';

let lastSource: 'page' | 'selection' = 'page';

async function refreshQuota() {
  const settings = await loadSettings();
  const { web2mmQuota } = await browser.storage.local.get('web2mmQuota');
  const quota = web2mmQuota as { resetAt: number; remaining: number } | undefined;
  const remaining = quota && quota.resetAt > Date.now() ? quota.remaining : 5;
  const label = settings.apiKey ? '使用自己的 API Key' : '今日免费剩余 ' + remaining + ' / 5 次 · 北京时间 08:00 恢复';
  document.querySelectorAll('.quota').forEach(el => { el.textContent = label; });
  document.getElementById('data-notice')!.textContent = settings.apiKey
    ? '正文或选中文本将直接发送给你配置的 AI 服务商。'
    : '免费模式会将正文或选中文本经 Cloudflare 发给硅基流动，请勿提交敏感内容。';
}

function showView(name: ViewName) {
  document.querySelectorAll('.view').forEach((el) => el.classList.remove('active'));
  document.getElementById(`view-${name}`)?.classList.add('active');
}

function showError(msg: string) {
  document.getElementById('error-text')!.textContent = msg;
  showView('error');
}

async function getCurrentTabId(): Promise<number> {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) throw new Error('No active tab found');
  return tab.id;
}

async function summarize(source: 'page' | 'selection') {
  showView('loading');
  const loadingText = document.getElementById('loading-text')!;

  try {
    loadingText.textContent = '正在提取页面内容...';

    lastSource = source;
    const currentTabId = await getCurrentTabId();

    loadingText.textContent = '正在分析并总结...';

    const response = await browser.runtime.sendMessage({
      action: 'extractAndSummarize',
      tabId: currentTabId,
      source,
    });

    if (response.error) {
      throw new Error(response.error);
    }

    const { content, markdown } = response.data;

    // 渲染思维导图
    const svg = document.querySelector<SVGSVGElement>('#mindmap-svg')!;
    showView('result');
    renderMindmap(svg, markdown);

    document.getElementById('result-title')!.textContent = content.title;
  } catch (err) {
    showError(err instanceof Error ? err.message : String(err));
  } finally {
    void refreshQuota();
  }
}

async function initSettings() {
  const settings = await loadSettings();

  const platformSelect = document.getElementById('select-platform') as HTMLSelectElement;
  const modelSelect = document.getElementById('select-model') as HTMLSelectElement;
  const apiKeyInput = document.getElementById('input-api-key') as HTMLInputElement;

  platformSelect.value = settings.platform;
  apiKeyInput.value = settings.apiKey;

  function updateModelOptions() {
    const platform = platformSelect.value;
    const models = MODELS[platform] || [];
    modelSelect.innerHTML = '';
    for (const m of models) {
      const opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = m.name;
      modelSelect.appendChild(opt);
    }
    modelSelect.value = settings.model;
  }

  updateModelOptions();

  platformSelect.addEventListener('change', () => {
    const models = MODELS[platformSelect.value] || [];
    if (models.length > 0) {
      modelSelect.value = models[0].id;
    }
    updateModelOptions();
    saveSettings({
      platform: platformSelect.value,
      model: modelSelect.value,
    });
  });

  modelSelect.addEventListener('change', () => {
    saveSettings({ model: modelSelect.value });
  });

  apiKeyInput.addEventListener('change', () => {
    saveSettings({ apiKey: apiKeyInput.value.trim() });
  });
}

function setupEventListeners() {
  document.getElementById('btn-summarize-page')!.addEventListener('click', () => summarize('page'));
  document.getElementById('btn-summarize-selection')!.addEventListener('click', () => summarize('selection'));

  document.getElementById('btn-settings')!.addEventListener('click', () => showView('settings'));
  document.getElementById('btn-settings-back')!.addEventListener('click', () => showView('welcome'));
  document.getElementById('btn-back')!.addEventListener('click', () => showView('welcome'));
  document.getElementById('btn-error-back')!.addEventListener('click', () => showView('welcome'));
  document.getElementById('btn-retry')!.addEventListener('click', () => summarize(lastSource));

  // 清除缓存
  document.getElementById('btn-clear-cache')!.addEventListener('click', async () => {
    await clearCache();
    const btn = document.getElementById('btn-clear-cache')!;
    btn.textContent = '已清除 ✓';
    setTimeout(() => { btn.textContent = '清除缓存'; }, 1500);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  showView('welcome');
  setupEventListeners();
  initSettings();
  void refreshQuota();
  window.addEventListener('focus', refreshQuota);
  browser.storage.onChanged.addListener((changes) => {
    if (changes.web2mm_settings || changes.web2mmQuota) void refreshQuota();
  });
});
