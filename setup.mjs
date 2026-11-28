#!/usr/bin/env node
// 装好以后做的事：install.sh / install.ps1 最后运行它。图标坏了、程序挪了地方，也可以单独运行：node setup.mjs
//   1. 确认 Claude Code 在、登录了
//   2. 做图标和快捷方式（Mac：应用程序里的 .app；Windows：桌面和开始菜单的 .lnk）
//   3. 打开它：服务在后台开起来，浏览器打开首页
//   4. 打印几句用法
// 测试用的环境变量：VIBE_LEARNING_APP_DIR（Mac 图标放哪）、VIBE_LEARNING_DESKTOP（快捷方式放哪）、VIBE_LEARNING_NO_OPEN（不打开）
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { IS_WIN, IS_MAC, resolveClaude } from './platform.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const NAME = 'Vibe Learning';
const DATA = process.env.VIBE_LEARNING_HOME || process.env.VISUAL_LEARNING_HOME || path.join(os.homedir(), '.vibe-learning');
const PORT = Number(process.env.VIBE_LEARNING_PORT || process.env.VISUAL_LEARNING_PORT) || 4178;
const notes = [];

// ---------- 1. Claude Code ----------
const claude = resolveClaude();
if (!claude) {
  console.error(IS_WIN
    ? '找不到 Claude Code。先在 PowerShell 里装好它并登录（npm i -g @anthropic-ai/claude-code，再运行 claude 登录），然后再运行一次。'
    : '找不到 Claude Code（claude 命令）。先装好它并登录，再运行一次。');
  process.exit(1);
}
try {
  const st = JSON.parse(execFileSync(claude, ['auth', 'status'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 20000, windowsHide: true }));
  if (st && st.loggedIn === false) notes.push('Claude Code 还没登录：打开命令行运行 claude，照提示登录一次，再回来用。');
} catch { /* 老版本没有这条命令，不管它 */ }

fs.mkdirSync(DATA, { recursive: true });

// ---------- 2. 图标和快捷方式 ----------
let appPath = '';
if (IS_MAC) appPath = await setupMac();
else if (IS_WIN) await setupWin();
else notes.push('这个系统上没有做图标和快捷方式，直接运行 node serve.mjs 就能打开。');

async function setupMac() {
  const APP_DIR = process.env.VIBE_LEARNING_APP_DIR || (writable('/Applications') ? '/Applications' : path.join(os.homedir(), 'Applications'));
  const DESKTOP = process.env.VIBE_LEARNING_DESKTOP || path.join(os.homedir(), 'Desktop');
  const APP = path.join(APP_DIR, NAME + '.app');
  fs.mkdirSync(APP_DIR, { recursive: true });
  execFileSync(process.execPath, [path.join(HERE, 'mac', 'make-app.mjs'), APP_DIR], { stdio: 'inherit' });
  // 桌面快捷方式：一个指向图标的链接；那里已经有别的同名东西就不动
  const link = path.join(DESKTOP, NAME);
  try {
    let st = null;
    try { st = fs.lstatSync(link); } catch { /* 没有 */ }
    if (st && st.isSymbolicLink()) fs.unlinkSync(link);
    if (!st || st.isSymbolicLink()) {
      fs.symlinkSync(APP, link);
      console.log(`桌面上放了快捷方式：${link}`);
    } else console.log(`桌面上已经有一个「${NAME}」，没有动它。`);
  } catch {
    notes.push(`桌面上的快捷方式没放上（没有权限）。可以在「应用程序」里找到 ${NAME}，把它拖到桌面或程序坞。`);
  }
  return APP;
}

async function setupWin() {
  execFileSync(process.execPath, [path.join(HERE, 'win', 'make-shortcut.mjs')], { stdio: 'inherit' });
}

// ---------- 3. 打开 ----------
// 图标/快捷方式点下去其实跑的就是 serve.mjs：服务没开就在后台开起来（代码更新过就重启），再打开浏览器
let up = false;
if (!process.env.VIBE_LEARNING_NO_OPEN) {
  try {
    if (IS_MAC) execFileSync('/usr/bin/open', [appPath]);
    else execFileSync(process.execPath, [path.join(HERE, 'serve.mjs')], { stdio: 'ignore', timeout: 60000, windowsHide: true });
    for (let i = 0; i < 60 && !up; i++) {
      await new Promise((r) => setTimeout(r, 250));
      try { up = (await (await fetch(`http://127.0.0.1:${PORT}/__vl`, { signal: AbortSignal.timeout(500) })).json()).app === 'vibe-learning'; } catch { /* 还没起来 */ }
    }
  } catch { /* 下面说 */ }
  if (!up) notes.push(`首页没能自动打开。点一下${IS_WIN ? '桌面上的' : ''}「${NAME}」图标试试；还不行，看日志 ${path.join(DATA, 'server.log')}。`);
}

// ---------- 4. 摸一下模型 ----------
// Claude Code 接的不是 Anthropic 官方端点时（用别的兼容服务省钱、或者公司网关），默认的 opus 这个名字
// 那边多半不认识，会被悄悄换成一个弱模型：回答变短、也不肯按格式画图。这里只提醒，不替人改。
let hasModel = false;
try { hasModel = typeof JSON.parse(fs.readFileSync(path.join(DATA, 'settings.json'), 'utf8'))?.model === 'string'; } catch { /* 没有这个文件 */ }
const base = process.env.ANTHROPIC_BASE_URL || '';
if (base && !/anthropic\.com/i.test(base) && !hasModel) {
  let host = base;
  try { host = new URL(base).host; } catch { /* 不是个网址就照原样写 */ }
  notes.push(`这台电脑的 Claude Code 接的是 ${host}，不是 Anthropic 官方。如果页面上答得很短、或者只出文字不出图，就在 ${path.join(DATA, 'settings.json')} 里写 {"model":"那边支持的模型名"}。`);
}

// ---------- 5. 用法 ----------
const howToOpen = IS_WIN
  ? `  · 点桌面上的「${NAME}」（开始菜单里也有）`
  : `  · 点桌面上的「${NAME}」（「应用程序」里也有，可以拖到程序坞）
  · 或者在 Claude Code 里打 /vibe-learning`;
const readAnyHint = IS_WIN
  ? `  · AI 只读得到每个学习项目自己的文件夹。想让它讲你电脑上的代码、软件，在 WorkBuddy 里说「让 Vibe Learning 能读我电脑上的文件」。`
  : `  · AI 只读得到每个学习项目自己的文件夹。想让它讲你电脑上的代码、软件，在 Claude Code 里说「让 Vibe Learning 能读我电脑上的文件」。`;

console.log(`
✓ Vibe Learning 装好了。${up ? '浏览器里已经打开了首页。' : ''}

以后怎么打开
${howToOpen}

怎么用
  1. 在首页写一句想学的东西，按回车。AI 一边讲一边画图；有先后的事，图会分几页，点「下一步」往下翻。
  2. 哪一段没看懂，用鼠标选中它，点「问 Claude」，问答会挂在旁边。
  3. 想看看自己懂没懂：鼠标移到回答上，点右上角的复述图标，用自己的话讲一遍，AI 会把你讲的画出来，帮你改对。

要知道的
  · 用的是你自己 Claude Code 的额度。每个回答都想得很认真，比平时聊天花得多。
  · 学习记录只存在这台电脑上（${DATA.replace(os.homedir(), '~')}）。
${readAnyHint}
  · 更新：在 WorkBuddy 里说「更新 Vibe Learning」。
${notes.length ? '\n还要注意\n' + notes.map((n) => '  · ' + n).join('\n') + '\n' : ''}`);

function writable(dir) {
  try { fs.accessSync(dir, fs.constants.W_OK); return true; } catch { return false; }
}
