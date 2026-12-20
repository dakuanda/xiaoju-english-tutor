#!/bin/bash
# 双击后：如果本地服务没开，就启动它，然后用 Chrome 打开小橘英语角。
set -u
SOURCE="${BASH_SOURCE[0]}"
while [ -L "$SOURCE" ]; do
  DIR="$(cd -P "$(dirname "$SOURCE")" && pwd)"
  SOURCE="$(readlink "$SOURCE")"
  case "$SOURCE" in /*) ;; *) SOURCE="$DIR/$SOURCE" ;; esac
done
APP_DIR="$(cd -P "$(dirname "$SOURCE")" && pwd)"
PORT="${XIAOJU_PORT:-8787}"
URL="http://localhost:${PORT}/"
LOG="/tmp/xiaoju-english-tutor.log"

PYTHON=""
if [ -x /usr/bin/python3 ]; then
  PYTHON=/usr/bin/python3
elif command -v python3 >/dev/null 2>&1; then
  PYTHON="$(command -v python3)"
fi
if [ -z "$PYTHON" ]; then
  echo "没有找到 python3，请先安装 Python 3.9 或更高版本。"
  read -r -p "按回车关闭窗口…" _
  exit 1
fi

cd "$APP_DIR" || exit 1
if ! curl -s -o /dev/null --max-time 1 "$URL"; then
  nohup "$PYTHON" server.py >"$LOG" 2>&1 &
  for _ in $(seq 1 40); do
    if curl -s -o /dev/null --max-time 1 "$URL"; then break; fi
    sleep 0.2
  done
fi

if curl -s -o /dev/null --max-time 1 "$URL"; then
  open -a "Google Chrome" "$URL" 2>/dev/null || open "$URL"
else
  echo "小橘英语角启动失败了，请检查日志：$LOG"
  echo "日志：$LOG"
  tail -n 10 "$LOG" 2>/dev/null
  read -r -p "按回车关闭窗口…" _
fi
