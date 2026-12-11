#!/usr/bin/env bash
# Renders every page in the sitemap once, so the first visitors and crawlers after a deploy or restart get
# cached pages: the page cache starts empty, and a first render takes seconds. Fails if any page is not a 200.
#   deploy/warm-cache.sh https://staging.my-tangle.com.ua
set -euo pipefail

site=${1:?usage: deploy/warm-cache.sh <site URL>}
# Few at a time: Node renders on about one core, and visitors share it.
parallel=${WARM_PARALLEL:-2}

# A restarted app is not up at once: Caddy answers 502 until it is.
for attempt in $(seq 1 30); do
  [ "$(curl -s -o /dev/null --max-time 30 -w '%{http_code}' "$site/sitemap.xml")" = 200 ] && break
  if [ "$attempt" = 30 ]; then
    echo "$site/sitemap.xml is not answering" >&2
    exit 1
  fi
  sleep 5
done

urls=$(curl -fsS --max-time 60 "$site/sitemap.xml" | grep -o '<loc>[^<]*' | sed 's/<loc>//')
# The sitemap lists the app's SITE_URL: never warm (and load) another site than the one asked for.
if other=$(echo "$urls" | grep -v "^$site\(/\|\$\)"); then
  echo "The sitemap lists pages of another site, check SITE_URL:" >&2
  echo "$other" | head -3 >&2
  exit 1
fi

results=$(mktemp)
trap 'rm -f "$results"' EXIT
start=$(date +%s)
# A network blip is retried; a page still failing (000 if it timed out) is reported below, not left to stop
# the script here.
echo "$urls" |
  xargs -P "$parallel" -n 1 curl -s -o /dev/null --max-time 60 --retry 2 --retry-all-errors -w '%{http_code} %{time_total} %{url_effective}\n' >"$results" ||
  true

echo "Warmed $(wc -l <"$results" | tr -d ' ') pages in $(($(date +%s) - start)) s. Slowest:"
sort -k2 -rn "$results" | head -5
failed=$(grep -v '^200 ' "$results" || true)
if [ -n "$failed" ]; then
  echo "Not 200:" >&2
  echo "$failed" >&2
  exit 1
fi
