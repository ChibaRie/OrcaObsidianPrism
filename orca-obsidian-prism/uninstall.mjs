import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isPrismDaemonProcess, isProcessAlive, PID_PATH, readDaemonPid, teardownAllPages } from './src/daemon.mjs';
import { resolveStartupVbsPath, restoreOrcaShortcuts } from './src/shortcuts.mjs';

export function stopDaemonByPidFile(pidPath = PID_PATH, {
  isAlive = isProcessAlive, verifyProcess = isPrismDaemonProcess, terminate = process.kill,
} = {}) {
  const pid = readDaemonPid(pidPath);
  if (!pid) return false;
  if (!isAlive(pid)) {
    fs.rmSync(pidPath, { force: true });
    return false;
  }
  // PID 可能已被系统复用，确认进程入口后才发送终止信号。
  try {
    if (pid === process.pid || !verifyProcess(pid)) return false;
    terminate(pid);
  } catch {
    return false;
  }
  if (readDaemonPid(pidPath) === pid) fs.rmSync(pidPath, { force: true });
  return true;
}

async function main() {
  console.log(stopDaemonByPidFile() ? '[ok] 已停止 Prism 守护进程' : '[skip] 无可停止的 Prism 守护进程');
  console.log('[ok] 已清理 ' + await teardownAllPages() + ' 个 Orca 窗口');

  const vbsPath = resolveStartupVbsPath();
  fs.rmSync(vbsPath, { force: true });
  console.log('[ok] 已清理 Prism 自启脚本');

  for (const item of restoreOrcaShortcuts()) {
    console.log('  [' + item.status + '] ' + item.path);
  }
  console.log('[ok] Prism 卸载步骤执行完毕');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(() => {
    console.error('[error] Prism 卸载失败');
    process.exitCode = 1;
  });
}
