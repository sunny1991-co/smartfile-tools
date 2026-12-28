"""Tell Bing/Yandex (IndexNow) which Exam Pathshala pages changed. Run by .github/workflows/indexnow.yml after a push to main.

Changed pages = entries of scripts/lastmod.json whose date differs from the previous commit (all pages with --all).
Waits until the live site serves the new sitemap dates, so search engines see the new version. Google does not use IndexNow.
"""
import json, subprocess, sys, time, urllib.request, glob, os, re

ORIGIN = "https://smartfile-tools.pages.dev"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def key():
    for f in glob.glob(os.path.join(ROOT, "site", "*.txt")):
        name = os.path.basename(f)[:-4]
        if re.fullmatch(r"[0-9a-f]{32}", name) and open(f).read().strip() == name:
            return name
    sys.exit("IndexNow key file site/<key>.txt not found")


def lastmod(rev):
    try:
        out = subprocess.run(["git", "show", f"{rev}:scripts/lastmod.json"], cwd=ROOT, capture_output=True, text=True, check=True).stdout
        return json.loads(out)
    except Exception:
        return {}


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "ExamAdda-IndexNow/1.0", "Cache-Control": "no-cache"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.status, r.read().decode("utf-8", "replace")


def main():
    k = key()
    now, before = lastmod("HEAD"), lastmod("HEAD~1")
    paths = sorted(now) if "--all" in sys.argv else sorted(p for p, v in now.items() if (before.get(p) or {}).get("d") != v["d"])
    if not paths:
        print("No changed pages."); return
    urls = [ORIGIN + p for p in paths]
    # wait (up to ~10 min) until Cloudflare serves this version: key file and the new lastmod of the first changed page
    want = f"<loc>{urls[0]}</loc><lastmod>{now[paths[0]]['d']}</lastmod>"
    for attempt in range(40):
        try:
            ks, kt = get(f"{ORIGIN}/{k}.txt?n={attempt}")
            ss, st = get(f"{ORIGIN}/sitemap.xml?n={attempt}")
            if ks == 200 and kt.strip() == k and want in st:
                break
        except Exception as e:
            print("waiting for deploy:", e)
        time.sleep(15)
    else:
        sys.exit("Live site does not show the new version yet; run the workflow again later.")
    body = json.dumps({"host": ORIGIN.split("//")[1], "key": k, "keyLocation": f"{ORIGIN}/{k}.txt", "urlList": urls[:10000]}).encode()
    req = urllib.request.Request("https://api.indexnow.org/indexnow", data=body, headers={"Content-Type": "application/json; charset=utf-8"}, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            print("IndexNow:", r.status, len(urls), "URLs")
    except urllib.error.HTTPError as e:
        # 200/202 = accepted; 422 = URLs not matching host/key; 429 = too many requests
        sys.exit(f"IndexNow refused: {e.code} {e.read()[:200]!r}")


if __name__ == "__main__":
    main()
