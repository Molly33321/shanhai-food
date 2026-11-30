@echo off
setlocal
cd /d "%~dp0"
if not exist node_modules (
  echo 正在首次准备山海食集...
  call npm install
  if errorlevel 1 (
    echo 依赖安装失败，请检查 Node.js 与网络连接。
    pause
    exit /b 1
  )
)
start "" /b powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 2; Start-Process 'http://127.0.0.1:5173/'"
call npm run dev -- --host 127.0.0.1
