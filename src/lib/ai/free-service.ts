const ENDPOINT = 'https://ai-saas-gateway.a79350317.workers.dev/v1/apps/web2mm/summarize';
let installation: Promise<string> | undefined;

async function getDeviceId(): Promise<string> {
  const { web2mmDevice } = await browser.storage.local.get('web2mmDevice');
  if (typeof web2mmDevice === 'string' && web2mmDevice) return web2mmDevice;
  const id = crypto.randomUUID();
  await browser.storage.local.set({ web2mmDevice: id });
  return id;
}

export async function summarizeFree(textContent: string): Promise<string> {
  const device = await (installation ??= getDeviceId());
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Device-ID': device },
    body: JSON.stringify({ text: textContent.slice(0, 12000) }),
    signal: AbortSignal.timeout(55000),
  }).catch(() => {
    throw new Error('无法连接免费服务，请检查网络后重试。');
  });

  const data = await response.json().catch(() => null);
  if (data?.quota) await browser.storage.local.set({ web2mmQuota: data.quota });
  if (data?.code === 'QUOTA_EXCEEDED') {
    throw new Error('本设备今日 5 次免费额度已用完。北京时间早上 8 点恢复，也可以在设置中使用自己的 API Key。');
  }
  if (data?.code === 'DAILY_CAP') throw new Error('今日全站免费额度已用完，请明天再试。');
  if (data?.code === 'BUSY') throw new Error('免费服务繁忙，请稍后重试。');
  if (!response.ok || !data?.markdown) throw new Error('免费服务暂时不可用，请稍后重试。');
  return data.markdown;
}
