// 平台令牌：从 WorkBuddy 自己的登录态里取，交给 codebuddy 命令行用。
//
// 为什么需要它：codebuddy 命令行只认 CODEBUDDY_AUTH_TOKEN（见它的 resolveToken），不读桌面客户端的登录态。
// 而客户端的登录凭据是加密落盘的（AES-256-GCM 信封），密钥只能问 WorkBuddy 的 Electron 运行时拿。
//
// 取法：起一个「纯 Node 模式」的一次性子进程（ELECTRON_RUN_AS_NODE=1），
// 从它内置的存储绑定里读出 atRestSecretKey，经管道返回后立刻退出。
// 那个子进程不启动界面、不加载窗口、不共享登录状态，所以不会影响正在用的客户端，也不会让它掉线。
//
// 安全：token 只在本进程内存和 codebuddy 子进程的环境变量里，不落盘、不写日志。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { IS_WIN } from './platform.mjs';

const SELF = fileURLToPath(import.meta.url);
// 被 WorkBuddy.exe 以 ELECTRON_RUN_AS_NODE 方式再次执行时走这条分支：派生密钥、写管道、退出
if (process.argv.includes('--print-platform-key')) {
  try {
    const binding = process._linkedBinding('electron_browser_workbuddy_storage');
    const payload = JSON.parse(binding.loggerGet());
    if (payload && payload.version === 1 && typeof payload.atRestSecretKey === 'string') {
      const key = crypto.createHash('sha256').update(payload.atRestSecretKey, 'utf8').digest();
      process.stdout.write('VL_KEY ' + key.toString('base64') + '\n');
      process.exit(0);
    }
    process.stderr.write('schema mismatch');
    process.exit(4);
  } catch (e) {
    process.stderr.write(String((e && e.message) || e).slice(0, 200));
    process.exit(3);
  }
}

let keyCache = null;      // 密钥用一次就不变，进程内缓存
let keyFailAt = 0;
let keyFailReason = '';

function localAppData() {
  return process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
}

// 凭据文件位置是客户端自己的固定约定：<本地应用数据>/CodeBuddyExtension/Data/Public/auth
function credentialFile() {
  return path.join(localAppData(), 'CodeBuddyExtension', 'Data', 'Public', 'auth', 'workbuddy-desktop.info');
}

function workbuddyExe() {
  const candidates = [
    path.join(localAppData(), 'Programs', 'WorkBuddy', 'WorkBuddy.exe'),
    path.join(localAppData(), 'Programs', 'WorkBuddyAI', 'WorkBuddyAI.exe'),
  ];
  return candidates.find((p) => { try { return fs.statSync(p).isFile(); } catch { return false; } }) || '';
}

function platformKey() {
  if (keyCache) return keyCache;
  // 刚失败过就别反复起进程，隔一分钟再试
  if (keyFailAt && Date.now() - keyFailAt < 60000) throw new Error(keyFailReason || '取密钥暂不可用');
  const exe = workbuddyExe();
  if (!exe) { keyFailAt = Date.now(); keyFailReason = '找不到 WorkBuddy 程序'; throw new Error(keyFailReason); }
  const r = spawnSync(exe, [SELF, '--print-platform-key'], {
    env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
    timeout: 20000, encoding: 'utf8', windowsHide: true,
  });
  const m = r.stdout && r.stdout.match(/VL_KEY ([A-Za-z0-9+/=]+)/);
  if (!m) {
    keyFailAt = Date.now();
    keyFailReason = String(r.stderr || '').trim().slice(0, 160) || `exit=${r.status}`;
    throw new Error(keyFailReason);
  }
  keyCache = Buffer.from(m[1], 'base64');
  keyFailAt = 0;
  return keyCache;
}

// 信封的附加认证数据（AAD）：帧结构由客户端协议决定，只有这一种拼法，改一个字节就解不开
function envelopeAAD(env) {
  const lp = (s) => { const b = Buffer.from(s, 'utf8'); const l = Buffer.alloc(4); l.writeUInt32BE(b.length); return Buffer.concat([l, b]); };
  const u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };
  return Buffer.concat([
    Buffer.from('WB-AAD\0', 'ascii'), Buffer.from([1]), lp('WBEV1'), lp('sym-v1'),
    u32(env.suite || 1), lp(env.keyId || ''), Buffer.from([2]), Buffer.from([0]), Buffer.from([0]),
  ]);
}

function openEnvelope(field, key) {
  const env = JSON.parse(Buffer.from(field.envelope, 'base64').toString('utf8'));
  const d = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(env.nonce, 'base64'), { authTagLength: 16 });
  d.setAAD(envelopeAAD(env));
  d.setAuthTag(Buffer.from(env.authTag, 'base64'));
  return Buffer.concat([d.update(Buffer.from(env.ciphertext, 'base64')), d.final()]).toString('utf8');
}

// 平台令牌。取不到返回空字符串（让 codebuddy 自己去报未登录，别在这里拦下整条链路）
export function platformToken() {
  if (!IS_WIN && process.platform !== 'darwin') return '';
  const file = credentialFile();
  let raw;
  try { raw = fs.readFileSync(file, 'utf8'); } catch { return ''; }
  let json;
  try { json = JSON.parse(raw); } catch { return ''; }
  const field = json && json.auth && json.auth.accessToken;
  if (!field) return '';
  // 已经是明文（老版本或未加密环境）：直接用
  if (typeof field === 'string') return field.trim();
  if (field.$wbEncrypted !== 1 || typeof field.envelope !== 'string') return '';
  try {
    return openEnvelope(field, platformKey()).trim();
  } catch { return ''; }
}

// 令牌还有多久过期（毫秒）。判断不了返回 null。
export function platformTokenExpiry() {
  try {
    const j = JSON.parse(fs.readFileSync(credentialFile(), 'utf8'));
    const at = Number(j && j.auth && j.auth.expiresAt);
    return Number.isFinite(at) && at > 0 ? at - Date.now() : null;
  } catch { return null; }
}
