#!/usr/bin/env bash
# Abre o jogo no navegador. Para encerrar, Ctrl+C neste terminal.
set -e
cd "$(dirname "$0")"
if [ -s "${NVM_DIR:-$HOME/.nvm}/nvm.sh" ]; then
  . "${NVM_DIR:-$HOME/.nvm}/nvm.sh"
  nvm use >/dev/null || nvm install
fi
[ -d node_modules ] || npm ci
exec npm run dev -- --open
