#!/bin/zsh -l
cd "${0:A:h}" || exit 1
if ! command -v node >/dev/null && [[ -s "$HOME/.nvm/nvm.sh" ]]; then
  source "$HOME/.nvm/nvm.sh"
fi
if ! command -v node >/dev/null; then
  echo '未找到 Node.js。请安装 Node.js 24，或双击 index.html 使用文件导入。'
  exit 1
fi
url='http://127.0.0.1:4391/'
is_running() {
  curl --noproxy '*' --silent --max-time 2 "$url" | grep -q '<title>拾签 · 本地书签整理</title>'
}
if is_running; then
  open "$url"
  exit 0
fi
(
  for attempt in {1..30}; do
    if is_running; then
      open "$url"
      break
    fi
    sleep 0.3
  done
) &
echo '拾签正在启动。使用期间请保留此窗口，按 Control+C 可停止服务。'
PORT=4391 exec node server.mjs
