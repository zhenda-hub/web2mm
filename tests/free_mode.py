"""Run after pnpm build with Python Playwright and Chromium installed."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

extension = Path(__file__).resolve().parents[1] / '.output/chrome-mv3'
with sync_playwright() as pw:
    ctx = pw.chromium.launch_persistent_context(
        '', headless=True, channel='chromium',
        executable_path=os.getenv('CHROMIUM_PATH'),
        args=[f'--disable-extensions-except={extension}', f'--load-extension={extension}'],
    )
    ctx.set_default_timeout(7000)
    worker = (ctx.service_workers or [ctx.wait_for_event('serviceworker')])[0]
    # Replace the model and gateway only in the disposable extension worker.
    worker.evaluate("""() => {
      self.calls = [];
      self.fetch = async (url, opts) => {
        const body = JSON.parse(opts.body);
        if (url === 'https://api.siliconflow.cn/v1/chat/completions' &&
            opts.headers.Authorization === 'Bearer mock') {
          return Response.json({choices:[{message:{content:'# Personal'}}]});
        }
        if (!url.endsWith('/v1/apps/web2mm/summarize') || !body.text) throw Error('Bad request');
        self.calls.push(opts.headers['X-Device-ID']);
        const quota = {remaining:Math.max(0,5-self.calls.length),resetAt:Date.now()+60000};
        return self.calls.length > 5
          ? Response.json({code:'QUOTA_EXCEEDED',quota},{status:429})
          : Response.json({markdown:'# Mountains\\n## Rivers',quota});
      };
    }""")
    article = ctx.pages[0]
    article.route('https://example.test/**', lambda route: route.fulfill(
        content_type='text/html; charset=utf-8', body='<title>Nature</title><article><p>' +
        route.request.url + ' Mountains and rivers form a landscape. ' * 30 + '</p></article>'))
    panel = ctx.new_page()
    panel.set_viewport_size({'width': 360, 'height': 680})
    panel.goto(worker.url.rsplit('/', 1)[0] + '/sidepanel.html')
    panel.get_by_text('今日免费剩余 5 / 5', exact=False).first.wait_for()

    def generate(i, expected):
        article.goto(f'https://example.test/{i}')
        article.bring_to_front()
        panel.locator('#btn-summarize-page').evaluate('b => b.click()')
        panel.locator('#view-' + expected + '.active').wait_for()

    for i in [1, 1, 2, 3, 4, 5]:
        generate(i, 'result')
        panel.locator('#mindmap-svg').get_by_text('Mountains').first.wait_for(state='attached')
        assert f'{5-i} / 5' in panel.locator('#view-result .quota').inner_text()
        panel.locator('#btn-back').evaluate('b => b.click()')
    generate(6, 'error')
    assert '用完' in panel.locator('#error-text').inner_text()
    calls = worker.evaluate('self.calls')
    assert len(calls) == 6 and len(set(calls)) == 1 and len(calls[0]) == 36
    panel.locator('#btn-error-back').evaluate('b => b.click()')
    panel.locator('#btn-settings').evaluate('b => b.click()')
    provider = panel.locator('#select-platform')
    assert provider.input_value() == 'cloudflare'
    provider.select_option('siliconflow')
    panel.locator('#input-api-key').fill('mock')
    panel.locator('#input-api-key').dispatch_event('change')
    panel.locator('#btn-settings-back').evaluate('b => b.click()')
    panel.locator('#view-welcome').get_by_text('使用自己的 API Key').wait_for()
    generate(6, 'result')
    assert 'Personal' in panel.locator('#mindmap-svg').text_content()
    assert len(worker.evaluate('self.calls')) == 6
    panel.locator('#btn-back').evaluate('b => b.click()')
    panel.locator('#btn-settings').evaluate('b => b.click()')
    provider.select_option('openrouter')
    assert not panel.locator('#input-api-key').input_value()
    assert panel.locator('#select-model').input_value()
    provider.select_option('cloudflare')
    assert panel.locator('#input-api-key').is_hidden()
    panel.locator('#btn-settings-back').evaluate('b => b.click()')
    generate(7, 'error')
    assert len(worker.evaluate('self.calls')) == 7
    print('PASS: free, cache, remaining, sixth blocked, personal key')
    ctx.close()
