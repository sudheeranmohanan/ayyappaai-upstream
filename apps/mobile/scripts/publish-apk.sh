#!/usr/bin/env bash
# Replaces the public test APK on ayyappaai.com with a new internal-test build.
# Usage: scripts/publish-apk.sh [ayyappaai.apk]
# Needs an SSH host called "ayyappaai-do". See docs/engineering/internal-test-apk.md.
set -euo pipefail

apk="${1:-ayyappaai.apk}"
host=ayyappaai-do
dir=/opt/ayyappaai/prd/website/downloads
url=https://ayyappaai.com/downloads/ayyappaai.apk

# Only a signed internal-test build may go to this link.
python3 -I - "$apk" <<'PY'
import struct, sys, zipfile

path = sys.argv[1]
with zipfile.ZipFile(path) as z:
    if z.testzip():
        sys.exit('The APK is damaged.')
    manifest = z.read('AndroidManifest.xml')
app_id = 'com.ayyappaai.mobile.internaltest'
if app_id.encode('utf-16le') not in manifest and app_id.encode() not in manifest:
    sys.exit('This is not an internal-test build.')
data = open(path, 'rb').read()
end = data.rfind(b'PK\x05\x06')
directory = struct.unpack('<I', data[end + 16:end + 20])[0]
if data[directory - 16:directory] != b'APK Sig Block 42':
    sys.exit('The APK is not signed.')
PY

sum=$(sha256sum "$apk" | cut -d' ' -f1)
echo "Publishing $apk ($sum)"

scp -q -o BatchMode=yes "$apk" "$host:$dir/.ayyappaai.apk.part"
# The rename is atomic, so visitors never get a partial file.
ssh -o BatchMode=yes "$host" "set -e; cd '$dir'
  echo '$sum  .ayyappaai.apk.part' | sha256sum -c --quiet
  chmod 644 .ayyappaai.apk.part
  if [ -e ayyappaai.apk ]; then cp -p ayyappaai.apk ~/ayyappaai.previous.apk; fi
  mv -f .ayyappaai.apk.part ayyappaai.apk"

live=$(curl -fsS -H 'Cache-Control: no-cache' "$url" | sha256sum | cut -d' ' -f1)
if [ "$live" != "$sum" ]; then
  echo "The website is serving a different file ($live)." >&2
  exit 1
fi
echo "Live and identical: $url"
