#!/usr/bin/env bash
cd "$(dirname "$0")"
npm run setup || { echo 'Setup failed. Copy the error above and ask for help.'; read -r; exit 1; }
npm run dev
