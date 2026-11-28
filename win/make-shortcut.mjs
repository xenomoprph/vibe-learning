#!/usr/bin/env node
// 在 Windows 上做一个「Vibe Learning」快捷方式：双击它，和在命令行里运行 node serve.mjs 一样，
// 服务没开就在后台开起来，再用浏览器打开首页。桌面放一个，开始菜单也放一个。
// 用法：node win/make-shortcut.mjs
//
// 图标：Windows 只认 .ico，Mac 那个 icon.icns 它不认。这里拿 mac/icon.svg 用 Chromium 内核的浏览器
// 截成 256×256 的透明 PNG，再按 .ico 的格式封起来（.ico 允许直接内嵌一张 PNG）。
// 快捷方式：用一个 .lnk 指向 node.exe，参数是 serve.mjs 的路径。窗口设成最小化，
// 免得每次双击都闪一个黑框；serve.mjs 自己马上就会退出，服务在后台跑。
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { IS_WIN, findBrowser } from '../platform.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.dirname(HERE);
const NAME = 'Vibe Learning';
const SVG = path.join(path.dirname(HERE), 'mac', 'icon.svg');
const ICO = path.join(HERE, 'icon.ico');

if (!IS_WIN) {
  console.error('这个脚本是给 Windows 用的。Mac 上运行 node mac/make-app.mjs。');
  process.exit(1);
}

const ico = await makeIco();
if (ico) console.log(`图标：${ico}`);
await makeShortcuts();
console.log('快捷方式做好了。桌面上双击「Vibe Learning」就能打开。');

// PowerShell 单引号字符串：里面的单引号写两遍
function q(s) {
  return String(s).replace(/'/g, "''");
}

// ---------- 图标 ----------
async function makeIco() {
  // .ico 比 icon.svg 新就不用重做
  try {
    if (fs.statSync(ICO).mtimeMs > fs.statSync(SVG).mtimeMs) return ICO;
  } catch { /* 还没有，做一份 */ }
  const browser = findBrowser();
  if (!browser) {
    console.warn('没找到 Chrome / Edge，跳过了图标（快捷方式会用 node 的默认图标）。');
    return '';
  }
  const png = path.join(HERE, '.icon-256.png');
  // 用浏览器把 SVG 打开截一张 256×256 的透明 PNG；窗口大小就是图的大小
  try {
    execFileSync(browser, [
      '--headless=new', '--disable-gpu', '--hide-scrollbars',
      '--default-background-color=00000000',
      '--window-size=256,256',
      `--screenshot=${png}`,
      'file:///' + SVG.replace(/\\/g, '/'),
    ], { stdio: 'ignore', timeout: 60000, windowsHide: true });
  } catch (e) {
    console.warn('图标没能生成（截图失败）：' + e.message);
    return '';
  }
  let data;
  try { data = fs.readFileSync(png); } catch { console.warn('图标没能生成：没有截出图片。'); return ''; }
  fs.rmSync(png, { force: true });
  if (data.length < 100) { console.warn('图标没能生成：截出来是空的。'); return ''; }
  fs.writeFileSync(ICO, pngToIco(data));
  return ICO;
}

// 一张 256×256 的 PNG 装进 .ico 的容器里。.ico 允许这样放，Windows 10 认。
function pngToIco(png) {
  const head = Buffer.alloc(6);
  head.writeUInt16LE(0, 0); // 保留
  head.writeUInt16LE(1, 2); // 1 = 图标
  head.writeUInt16LE(1, 4); // 只有一张
  const entry = Buffer.alloc(16);
  entry.writeUInt8(0, 0); // 宽 256 写成 0
  entry.writeUInt8(0, 1); // 高 256 写成 0
  entry.writeUInt8(0, 2); // 调色板
  entry.writeUInt8(0, 3); // 保留
  entry.writeUInt16LE(1, 4); // 平面数
  entry.writeUInt16LE(32, 6); // 每像素 32 位
  entry.writeUInt32LE(png.length, 8); // 图片多大
  entry.writeUInt32LE(22, 12); // 从第 22 个字节开始
  return Buffer.concat([head, entry, png]);
}

// ---------- 快捷方式 ----------
// 用 PowerShell 的 WScript.Shell 建 .lnk（Windows 没有别的正规办法）。
// 桌面路径让 PowerShell 自己问系统要，这样 OneDrive 把桌面挪走了也不会放错地方。
async function makeShortcuts() {
  const values = {
    NODE: process.execPath,
    SERVE: path.join(REPO, 'serve.mjs'),
    DIR: REPO,
    ICON: fs.existsSync(ICO) ? ICO : process.execPath,
    NAME,
  };
  const ps = `
$ErrorActionPreference = 'Stop'
$ws = New-Object -ComObject WScript.Shell
$dirs = @([Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('Programs'))
foreach ($d in $dirs) {
  if (-not $d) { continue }
  if (-not (Test-Path -LiteralPath $d)) { New-Item -ItemType Directory -Path $d -Force | Out-Null }
  $lnk = Join-Path $d '${values.NAME}.lnk'
  $sc = $ws.CreateShortcut($lnk)
  $sc.TargetPath = '${q(values.NODE)}'
  $sc.Arguments = '"${values.SERVE.replace(/"/g, '""')}"'
  $sc.WorkingDirectory = '${q(values.DIR)}'
  $sc.IconLocation = '${q(values.ICON)},0'
  $sc.WindowStyle = 7
  $sc.Description = '${values.NAME}：问一句，AI 边讲边画一张图'
  $sc.Save()
  $chk = $ws.CreateShortcut($lnk)
  Write-Output ($lnk + '|ARGS=' + $chk.Arguments + '|ICON=' + $chk.IconLocation + '|DESC=' + $chk.Description)
}
`;
  const out = execFileSync('powershell.exe', [
    '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass',
    // -EncodedCommand 走 UTF-16，路径里有中文也不会乱码
    '-EncodedCommand', Buffer.from(ps, 'utf16le').toString('base64'),
  ], { encoding: 'utf8', timeout: 60000, windowsHide: true });
  for (const line of out.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)) console.log(`快捷方式：${line}`);
}
