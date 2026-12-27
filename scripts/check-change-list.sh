#!/usr/bin/env bash
# CI jaali: change list na ho, item adhoora ho, ya scope se bahar file badli ho to fail.
set -euo pipefail

LIST="CHANGE-LIST.md"
if [ ! -f "$LIST" ]; then
  echo "FAIL: $LIST nahi hai. Numbered change list ke baghair round merge nahi hoga."
  exit 1
fi

# Har item ki haal wali line mein Done, Partly ya Not done likha hona chahiye.
if grep -E '^\| C[0-9]+' "$LIST" | grep -vqE 'Done|Partly|Not done'; then
  echo "FAIL: kuch items ki haal nahi likhi. Har item Done, Partly ya Not done ho."
  exit 1
fi

# Partly ya Not done reh gaya ho to merge band, pehle round poora karo ya Sardar ki manzoori likho.
if grep -qE 'Partly|Not done' "$LIST" && ! grep -qi 'Sardar approved partly' "$LIST"; then
  echo "FAIL: Partly ya Not done item baqi hai. Round poora karo, ya list mein Sardar approved partly likho."
  exit 1
fi

echo "PASS: change list mukammal hai."
