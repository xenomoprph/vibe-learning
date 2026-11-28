---
name: vibe-learning
description: Vibe Learning（中文名「氛围学习」）的安装、更新、排错和卸载。用户说「安装 Vibe Learning」「更新 Vibe Learning」「Vibe Learning 打不开 / 报错」「让 Vibe Learning 能读我电脑上的文件」「卸载 Vibe Learning」，或者要改它的代码时使用。日常使用（打开网页、开始学习、待命回答）请用「氛围学习」这个技能。
---

# Vibe Learning（氛围学习）

这个 skill 所在的文件夹就是整个程序。Windows 上一般在 `%USERPROFILE%\.workbuddy\skills\vibe-learning`，Mac 上是 `~/.claude/skills/vibe-learning`。学是在浏览器的网页里学。

**日常使用不在这里**：说「使用氛围学习」会走「氛围学习」那个技能，它负责打开网页并待命回答问题。本文件只管装、更新、修、卸。

跟用户说话用中文、用大白话，不讲技术细节，除非他问。

下面的命令里，`$VL` 指这个文件夹（命令里的 `$VL` 换成实际路径再执行）。

## 打开（只想看一眼）

**优先调 MCP 工具 `vibe_open_page`**：它会把网页服务和浏览器一起搞定，而且服务由常驻的桥带着，不会中途死掉。

**不要在 WorkBuddy 的对话里用命令行跑 `node serve.mjs` 来开网页**：命令一结束，它起的后台服务会被连带回收，浏览器打开就是「拒绝连接」。命令行这条路只在两个场景用——用户直接双击桌面图标（explorer 环境，不受影响），或者机器上不装 WorkBuddy 只用 Claude Code。

需要命令行时的写法：

```
node "$VL/serve.mjs"
```

它会在后台开好本机服务（`http://127.0.0.1:4178`），再用系统默认浏览器打开首页。Mac 上也可以点「Vibe Learning」图标（`open -a "Vibe Learning"`），Windows 上点桌面上的「Vibe Learning」快捷方式，两者跑的都是这条命令。

但是：**只打开网页不会有人回答问题**。回答要靠「氛围学习」技能把对话挂到待命状态。用户是想学东西，就提醒他一句「说『使用氛围学习』，我就能在这儿接着回答你网页上的提问」。

打不开时，运行 `node "$VL/setup.mjs"` 重新做图标和快捷方式，它会顺便报出问题在哪。

打开以后，用一两句话告诉他首页在浏览器里开好了。他是第一次用、或者问怎么用，照下面「怎么用」讲给他。

## 我想学 X

先照「打开」把服务开起来，等 `curl -s --noproxy '*' http://127.0.0.1:4178/__vl` 有回应，再替他开一个项目（`<他的原话>` 照原样放进 JSON）：

```
curl -s --noproxy '*' -X POST -H 'Content-Type: application/json' -H 'Origin: http://127.0.0.1:4178' -d '{"q":"<他的原话>"}' http://127.0.0.1:4178/api/new
```

拿到 `slug` 后运行 `node "$VL/serve.mjs" <slug>`，浏览器会打开这一页，页面自己开始回答这句话。告诉他回答在浏览器里。

## 怎么用（讲给他听）

- 在首页写一句想学的东西，按回车。AI 一边讲一边画图；有先后的事，图会分几页，点「下一步」往下翻。
- 哪一段没看懂，用鼠标选中它，点「问 Claude」，问答会挂在旁边；还能在旁边接着追问，或者点开成一整页。
- 想看看自己懂没懂：鼠标移到回答上，点右上角的复述图标，用自己的话讲一遍，AI 会把他讲的画出来、帮他改对。改好的图能收进首页的「思维模型」。
- 用的是他自己 Claude Code 的额度，每个回答都想得很认真，比平时聊天花得多。学习记录只存在这台电脑的 `~/.vibe-learning/` 里。

## 更新

Windows：

```
powershell -NoProfile -ExecutionPolicy Bypass -File "$VL/install.ps1"
```

Mac：

```
bash "$VL/install.sh"
```

会从 GitHub 下载最新版、重做图标和快捷方式、重启服务，学习记录不动。跑完把最后那段「装好了」的话照着告诉他。

## 让它能读电脑上的文件

页面上的 AI 默认只读得到每个学习项目自己的文件夹。他想让它讲自己电脑上的代码、软件、设置时，先用一句话说清：打开以后它能读这台电脑上的所有文件；它也会上网查资料，网页里万一藏着骗 AI 的话，可能被骗去读私人文件。他同意了，在 `~/.vibe-learning/settings.json` 里写 `{"readAnywhere": true}`（文件已经有别的内容就只加这一项），下一次提问起生效。想关掉，删掉这一项。

## 换模型

默认用 `opus`。这台电脑的 Claude Code 如果接的不是 Anthropic 官方端点（比如接了别的兼容服务），`opus` 这个名字那边可能不认识，就要在同一个 `settings.json` 里加一项，写那边真实支持的模型名：

```json
{ "model": "deepseek-v4-pro" }
```

用弱模型时常见两个毛病：答得短、不肯按格式画图（页面上只有文字没有图）。遇到就把模型换强一点。

## 出问题

- **点图标没反应、首页打不开**：运行 `node "$VL/serve.mjs"` 看它说什么；日志在 `~/.vibe-learning/server.log`。端口被占了，告诉他是哪个程序占的（可以设环境变量 `VIBE_LEARNING_PORT` 换一个）。
- **页面上说「找不到 claude 命令」**：Claude Code 没装或者装了但没在 PATH 里。Windows 上装法是 `npm i -g @anthropic-ai/claude-code`，装完重开一个终端；然后运行 `node "$VL/setup.mjs"`。
- **页面上说「没有登录」**：让他在命令行运行 `claude`，照提示登录。
- **页面上说「连不上 Claude」**：先看命令行里的 Claude Code 能不能用。他上网要开代理的话，让他打开代理再试。
- **用量到上限**：等额度恢复再问。
- **Windows 上双击快捷方式闪一下就没了**：多半是 Node 不在原来的位置了（换过版本、卸过 WorkBuddy）。运行 `node "$VL/setup.mjs"` 重做快捷方式。

## 卸载

先 `node "$VL/serve.mjs" stop`，再删掉桌面和开始菜单（Mac 是「应用程序」和程序坞）里的「Vibe Learning」，最后删掉 `$VL` 这个文件夹。学习记录在 `~/.vibe-learning/`，要不要删问他。

## 改它

想改页面、回答的样子，或者换成别的 AI，在 `$VL` 里开一个会话，先读 `AGENTS.md`。
