// 优雅重启 Orca（携带 --remote-debugging-port=0）并等待皮肤自动注入完成
import { execFileSync, spawn } from 'node:child_process';
import { listOrcaPages, readOrcaCdpPort } from './src/cdp-client.mjs';
import { CDP_FLAG, POWERSHELL_UTF8, resolveOrcaExePath } from './src/shortcuts.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const exePath = resolveOrcaExePath();
  if (!exePath) {
    throw new Error('未找到本机 Orca.exe 安装路径');
  }

  console.log('=== 1. 等待 Orca 主窗口正常退出（保留后台会话） ===');
  // Orca 的会话宿主也叫 Orca.exe。只关闭此次安装的窗口，用户取消或最小化到托盘时停止。
  const close = [
    POWERSHELL_UTF8,
    "$ErrorActionPreference = 'Stop'",
    '$windows = @(Get-Process -Name Orca -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $env:ORCA_PRISM_EXE -and $_.MainWindowHandle -ne 0 })',
    'if ($windows.Count -gt 1) { exit 2 }',
    'if ($windows.Count -eq 1) { $p = $windows[0]; if (!$p.CloseMainWindow() -or !$p.WaitForExit(20000)) { exit 3 } }',
    'elseif (Get-CimInstance Win32_Process -Filter "Name=\'Orca.exe\'" | Where-Object { $_.ExecutablePath -eq $env:ORCA_PRISM_EXE -and $_.CommandLine -notmatch "--type=" }) { exit 4 }',
  ].join('\n');
  try {
    execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', close], {
      env: { ...process.env, ORCA_PRISM_EXE: exePath }, windowsHide: true, timeout: 25000, stdio: 'pipe',
    });
  } catch (err) {
    throw new Error('无法正常关闭 Orca。请保存工作并从托盘退出后重试，未强制结束任何进程。', { cause: err });
  }

  console.log(`=== 2. 以 CDP 模式启动 Orca (${CDP_FLAG}) ===`);
  // 清除父进程可能继承的 ELECTRON_RUN_AS_NODE，避免 Electron 误以 Node CLI 模式启动
  const cleanEnv = { ...process.env };
  delete cleanEnv.ELECTRON_RUN_AS_NODE;

  let launched = false;
  if (process.platform === 'win32') {
    // 使用 WMI 创建独立进程（不继承终端 Job Object 与 ELECTRON_RUN_AS_NODE）
    const cmdLine = `"${exePath}" ${CDP_FLAG}`;
    const ps = [
      '$r = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = $env:ORCA_LAUNCH_CMD }',
      'if ($r.ReturnValue -ne 0) { throw "WMI Create failed: $($r.ReturnValue)" }',
      'Write-Output $r.ProcessId',
    ].join('; ');
    try {
      execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], {
        encoding: 'utf8',
        windowsHide: true,
        env: { ...cleanEnv, ORCA_LAUNCH_CMD: cmdLine },
      });
      launched = true;
    } catch {}
  }
  if (!launched) {
    const child = spawn(exePath, [CDP_FLAG], {
      detached: true,
      stdio: 'ignore',
      windowsHide: false,
      env: cleanEnv,
    });
    child.unref();
  }

  console.log('=== 3. 等待 Orca 渲染窗口与调试端口就绪 ===');
  let port = null;
  let pages = [];
  for (let i = 0; i < 30; i += 1) {
    await sleep(500);
    port = readOrcaCdpPort();
    if (!port) continue;
    try {
      pages = await listOrcaPages(port);
      if (pages.length > 0) break;
    } catch {}
  }

  if (!port || pages.length === 0) {
    throw new Error('等待 Orca CDP 端口或页面就绪超时');
  }
  console.log(`[✓] Orca 已就绪 (CDP port=${port}, pages=${pages.length})，守护进程将自动挂载 Obsidian Prism。`);
}

main().catch((err) => {
  console.error('[error]', err.message);
  process.exitCode = 1;
});
