#!/usr/bin/env bash
# Estimates active work time on this project from .claude/timelog.csv.
# Rules: any gap <= IDLE_MIN minutes counts fully (working, reading, or waiting on Claude).
# A longer gap means you were away: only GRACE_MIN minutes of it are counted.
IDLE_MIN=${IDLE_MIN:-15}
GRACE_MIN=${GRACE_MIN:-2}
LOG="$(dirname "$0")/.claude/timelog.csv"
[ -f "$LOG" ] || { echo "No time log yet."; exit 0; }
while IFS=, read -r ts ev; do date -d "$ts" +%s; done < "$LOG" | sort -n | awk -v idle="$IDLE_MIN" -v grace="$GRACE_MIN" '
  NR>1 { g=$1-prev; if (g <= idle*60) total+=g; else { total+=grace*60; breaks++ } }
  { prev=$1 }
  END { printf "Active time: %dh %02dm  (%d away-break(s) excluded, idle cutoff %d min)\n", total/3600, (total%3600)/60, breaks, idle }'
