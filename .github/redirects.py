"""Keep the extension privacy policy readable even without JavaScript."""
from pathlib import Path

out = Path("_redirects")
out.mkdir(exist_ok=True)
url = "https://web2mm.pages.dev/"
(out / "index.html").write_text(f"""<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>网站已迁移</title>
<link rel="canonical" href="{url}">
<script>location.replace("{url}" + location.search + location.hash)</script>
<noscript><meta http-equiv="refresh" content="0;url={url}"></noscript>
<p>网站已迁移，<a href="{url}">前往新地址</a>。</p>
</html>
""", encoding="utf-8")

url += "privacy"
policy = Path("docs/privacy.html").read_text(encoding="utf-8")
assert "<head>" in policy and "<body>" in policy
policy = policy.replace("<head>", f"""<head>
  <link rel="canonical" href="{url}">
  <script>location.replace("{url}" + location.search + location.hash)</script>""", 1)
policy = policy.replace("<body>", f'<body><p><a href="{url}">Current privacy policy / 最新隐私政策</a></p>', 1)
(out / "privacy.html").write_text(policy, encoding="utf-8")
