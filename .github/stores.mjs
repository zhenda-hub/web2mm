import { readFileSync, appendFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const required = {
  chrome: ['CHROME_PUBLISHER_ID', 'CHROME_EXTENSION_ID', 'CHROME_CLIENT_ID',
    'CHROME_CLIENT_SECRET', 'CHROME_REFRESH_TOKEN'],
  edge: ['EDGE_PRODUCT_ID', 'EDGE_CLIENT_ID', 'EDGE_API_KEY'],
};

async function request(url, headers, body) {
  const res = await fetch(url, {
    method: body === undefined ? 'GET' : 'POST', headers, body,
    redirect: 'error', signal: AbortSignal.timeout(60000),
  });
  if (!res.ok) throw Error('Store request failed with HTTP ' + res.status);
  return res;
}

async function waitForStatus(check, pending, done) {
  for (let i = 0; i < 80; i++) {
    const state = await check();
    if (state === done) return;
    if (state !== pending) throw Error('Store operation did not succeed');
    await sleep(5000);
  }
  throw Error('Operation timed out. Check the dashboard before retrying.');
}

async function chrome(env, zip) {
  const token = await request('https://oauth2.googleapis.com/token', {}, new URLSearchParams({
    grant_type: 'refresh_token', client_id: env.CHROME_CLIENT_ID,
    client_secret: env.CHROME_CLIENT_SECRET, refresh_token: env.CHROME_REFRESH_TOKEN,
  }));
  const { access_token } = await token.json();
  if (!access_token) throw Error('Missing OAuth access token');
  const auth = { Authorization: 'Bearer ' + access_token };
  const base = 'https://chromewebstore.googleapis.com';
  const item = '/v2/publishers/' + encodeURIComponent(env.CHROME_PUBLISHER_ID)
    + '/items/' + encodeURIComponent(env.CHROME_EXTENSION_ID);
  const upload = await request(base + '/upload' + item + ':upload',
    { ...auth, 'Content-Type': 'application/zip' }, zip);
  const { uploadState } = await upload.json();
  if (uploadState === 'IN_PROGRESS') {
    await waitForStatus(async () => {
      const status = await request(base + item + ':fetchStatus', auth);
      return (await status.json()).lastAsyncUploadState;
    }, 'IN_PROGRESS', 'SUCCEEDED');
  } else if (uploadState !== 'SUCCEEDED') throw Error('Chrome upload failed');
  await request(base + item + ':publish', { ...auth, 'Content-Type': 'application/json' }, '{}');
}

async function edge(env, zip) {
  const auth = { Authorization: 'ApiKey ' + env.EDGE_API_KEY, 'X-ClientID': env.EDGE_CLIENT_ID };
  const url = 'https://api.addons.microsoftedge.microsoft.com/v1/products/'
    + encodeURIComponent(env.EDGE_PRODUCT_ID) + '/submissions';
  async function submit(endpoint, type, body) {
    const res = await request(endpoint, { ...auth, 'Content-Type': type }, body);
    const id = res.headers.get('location')?.split('/').pop();
    if (res.status !== 202 || !id) throw Error('Edge did not accept the submission');
    await waitForStatus(async () => {
      const status = await request(endpoint + '/operations/' + encodeURIComponent(id), auth);
      return (await status.json()).status;
    }, 'InProgress', 'Succeeded');
  }
  await submit(url + '/draft/package', 'application/zip', zip);
  console.log('Edge package validated.');
  if (env.DRAFT_ONLY === 'true') return;
  await submit(url, 'application/json', JSON.stringify({ notes: 'Web2MM update. Free mode requires no sign-in.' }));
}

export async function publish(store, env, zip) {
  const missing = required[store].filter(key => !env[key]);
  if (missing.length) {
    const reason = store + ' skipped. Missing secrets: ' + missing.join(', ');
    if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, reason + '\n');
    if (env.GITHUB_EVENT_NAME === 'workflow_dispatch') throw Error(reason);
    console.warn('::warning::' + reason);
    return false;
  }
  await ({ chrome, edge })[store](env, zip);
  return true;
}

if (import.meta.main) {
  const store = process.argv[2];
  if (await publish(store, process.env, readFileSync(process.env.PACKAGE))) {
    console.log(process.env.DRAFT_ONLY === 'true' ? 'Draft uploaded.' : store + ' submitted for review.');
  }
}
