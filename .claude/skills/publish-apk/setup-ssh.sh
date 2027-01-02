#!/usr/bin/env bash
# Sets up the "ayyappaai-do" SSH host from the Codespaces secret
# AYYAPPAAI_DO_SSH_KEY. Never prints the key.
set -euo pipefail
umask 077
mkdir -p ~/.ssh

python3 -I - <<'PY'
import base64, os, sys

name = 'AYYAPPAAI_DO_SSH_KEY'
value = os.environ.get(name, '')
# A secret added after the shell started is only in this file, in base64.
path = '/workspaces/.codespaces/shared/.env-secrets'
if os.path.exists(path):
    for line in open(path):
        if line.startswith(name + '='):
            value = line.rstrip('\n').split('=', 1)[1]
if value and 'BEGIN' not in value:
    try:
        value = base64.b64decode(value, validate=True).decode()
    except ValueError:
        pass
value = value.replace('\r', '').strip()
if not value.startswith('-----BEGIN'):
    sys.exit(name + ' is missing, or is not a private key.')
key = os.path.expanduser('~/.ssh/ayyappaai-admin.pem')
fd = os.open(key, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
os.fchmod(fd, 0o600)
os.write(fd, (value + '\n').encode())
os.close(fd)
PY

# The server's public host key, recorded on 2027-01-02.
echo 'ayyappaai-do ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIAk767BlbXDy2tKJyG9ZYK2R/vnrBIJpI6UhQ4olcvxO' > ~/.ssh/known_hosts_ayyappaai

if ! grep -qs '^Host ayyappaai-do$' ~/.ssh/config; then
  cat >> ~/.ssh/config <<'CONFIG'

Host ayyappaai-do
  HostName ayyappaai.com
  User ayyappa
  IdentityFile ~/.ssh/ayyappaai-admin.pem
  IdentitiesOnly yes
  HostKeyAlias ayyappaai-do
  UserKnownHostsFile ~/.ssh/known_hosts_ayyappaai
  StrictHostKeyChecking yes
  ConnectTimeout 10
CONFIG
fi

ssh -o BatchMode=yes ayyappaai-do true
echo 'Connected to ayyappaai-do.'
