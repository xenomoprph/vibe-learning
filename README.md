# Vibe Learning

想学什么，写一句话。AI 回答你的时候，会一边讲一边把背后的道理画成一张图：有哪几样东西、它们怎么连、背后是哪条规律。看懂了图，你就能自己往下推。

**这个仓库是 [Tasihi89/vibe-learning](https://github.com/Tasihi89/vibe-learning) 的 Windows + WorkBuddy 分支**，在这里做了两件事：

1. **把 Windows 支持补齐**——图标、桌面与开始菜单快捷方式、安装脚本。上游只支持 Mac。
2. **把模型接到 WorkBuddy 自带的 `codebuddy` 命令行上**——花你自己的平台账号和积分，**不需要 API key，也不用守着对话**，回答完就走。

没有 WorkBuddy 也能用：走 MCP 通道配一个 Agent 对话待命，或者退回本机 Claude Code。区别和能力矩阵见下面「这是 WorkBuddy 的特化版本」。

![首页：写一句想学的](docs/images/home.png)

![一步步翻的图：每页出一个变化，讲它的话就画在旁边](docs/images/step.png)

![翻到最后，整张图连起来](docs/images/answer.png)

## 能做什么

- **每个回答一张 AI 自己画的图**。图上写真名字（术语），每个跟一句大白话。讲的是有先后的事，图会一页一页翻：每页出一个变化，讲它的那句话就画在旁边，像老师在白板上边讲边画。
- **哪段没看懂，选中它接着问**。问答挂在旁边的备注里，备注还能展开成一整页，里面再选中再问。
- **记着你一路是怎么问下来的**。左边的目录、顶上的地图，重点的页可以标颜色。
- **复述**：想看看自己是不是真懂了，用自己的话讲一遍。AI 把你讲的画出来，和正确的对比，改掉想错的地方。改好的图可以收进首页的「思维模型」。
- **都在你自己的电脑上**：学习记录存在本机，提问用的是你自己的 Claude Code 登录和额度。

## 这是 WorkBuddy 的特化版本

这个 fork 相对上游（[Tasihi89/vibe-learning](https://github.com/Tasihi89/vibe-learning)）主要做了两件事：

1. **Windows 适配**：图标、桌面与开始菜单快捷方式、安装脚本。
2. **接上 WorkBuddy 的模型**：走它自带的 `codebuddy` 命令行，花你自己的平台账号和积分。

所以它**默认假设你本机装了 WorkBuddy 并登录着**。不是这个情况也能用，见下表。

### 没有 WorkBuddy 怎么办

| 你的情况 | 能用什么 | 说明 |
|---|---|---|
| Windows + WorkBuddy | **全部功能** | 不需要 API key、不用守着对话、不弹确认窗 |
| 任意系统 + 任意 Agent 平台 | **MCP 通道 +「氛围学习」技能** | 程序自带一个 MCP 服务器，在 Agent 里挂一个对话待命；页面把问题交给它，它用平台模型回答 |
| 都没有 | 本机 Claude Code，或者自己改 | 只有 `serve.mjs` 里的 `startAgent()` 一个函数在调模型 |

**MCP 那条路是通用的**：只要你的 Agent 平台支持 MCP（Model Context Protocol，模型上下文协议），就能接上。做法见下文「换到别的 Agent 平台」。

### 三件它会失效的事（先说在前面）

- `codebuddy` 是 WorkBuddy 的**内部**命令，官方没有对外文档。客户端升级后参数可能变。
- 登录凭据的位置和格式同样是客户端内部的（`%LOCALAPPDATA%\CodeBuddyExtension\Data\Public\auth`）。格式一变，`auth.mjs` 就取不到令牌。
- 令牌约 30 天过期。过期后在 WorkBuddy 里重新登录即可，程序下次请求会自动重读。

### 安全边界

- 令牌**只在本机内存**里，交给 `codebuddy` 后即用即弃；不落盘、不写日志、不上传。
- 只用**你自己这台机器、你自己账号**的登录态，不对他人提供服务。
- 所有学习记录都在 `~/.vibe-learning/`，不上云。

## 安装

**Windows（推荐）**：先装好并登录 WorkBuddy；把仓库下载下来，在这个文件夹里打开 PowerShell，运行：

```powershell
.\install.ps1
```

它会把程序放到 `%USERPROFILE%\.workbuddy\skills\vibe-learning\`（同时是 WorkBuddy 的一个 skill，以后在 WorkBuddy 里说「打开 Vibe Learning」就能用），在桌面和开始菜单放「Vibe Learning」快捷方式，再打开首页。

> 没装 WorkBuddy 也能装，只是回答会退回本机 [Claude Code](https://claude.com/claude-code)（那个要先装好并登录）。

**Windows 也可以**：把下面这句话发给 WorkBuddy 或 Claude Code，让它替你装：

```
帮我安装 Vibe Learning：https://github.com/xenomoprph/vibe-learning
```

**Mac**：打开 Claude Code，把这句话发给它：

```
帮我安装 Vibe Learning：https://github.com/Tasihi89/vibe-learning
```

一两分钟就装好。装好后浏览器会自己打开首页，桌面上多一个「Vibe Learning」图标，它会告诉你怎么用。

Mac 也可以直接在「终端」里粘这一行：

```
curl -fsSL https://raw.githubusercontent.com/Tasihi89/vibe-learning/main/install.sh | bash
```

### 给 AI 看：帮用户安装时照这个做

**Windows**

1. 在这个仓库的文件夹里运行 `powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1`。它会确认装了 Claude Code、找 18 版以上的 Node（Claude Code 一般是 npm 装的，Node 跟着就有），把程序复制到 `%USERPROFILE%\.workbuddy\skills\vibe-learning\`，做图标、在桌面和开始菜单放快捷方式、打开首页。不需要管理员权限。
2. 想装到别处用 `-Dir`，想从 GitHub 重新下载用 `-FromGitHub`（默认装的是这份代码，改过没推上去也能装），不想自动打开浏览器加 `-NoOpen`。
3. 中途出错，照报错的话处理。多半是网络：上 GitHub 要开代理的，请用户打开代理再运行一次。
4. 跑完，把最后「装好了」那一段原样转告用户。
5. 页面上问不出答案、或者只出文字不出图：先看 `~/.vibe-learning/settings.json` 里的 `model`。Claude Code 如果接的不是 Anthropic 官方端点，`opus` 这个名字那边可能不认识，要写成那边真实支持的模型名（比如 `deepseek-v4-pro`），弱模型常常不肯按格式画图。

**Mac**

1. 在终端运行 `curl -fsSL https://raw.githubusercontent.com/Tasihi89/vibe-learning/main/install.sh | bash`。它会确认装了 Claude Code，把程序放到 `~/.claude/skills/vibe-learning/`（同时是一个 skill，以后用户打 `/vibe-learning` 就能用），没有 18 版以上的 Node 就下载一份只给它用的（放在 `~/.vibe-learning/_node/`），再在「应用程序」里做图标、桌面放快捷方式、打开首页。不需要管理员密码。
2. 中途出错，照报错的话处理。多半是网络：上 GitHub 或 nodejs.org 要开代理的，请用户打开代理再运行一次。
3. 跑完，把最后「装好了」那一段原样转告用户。

## 怎么用

- **打开**：点桌面上的「Vibe Learning」（Windows 开始菜单里也有；Mac 在「应用程序」里也有，可以拖到程序坞），或者在 WorkBuddy / Claude Code 里说「打开 Vibe Learning」。
- **学**：在首页写一句想学的东西，按回车。有先后的事，图会分几页，点「下一步」往下翻。
- **追问**：哪一段没看懂，用鼠标选中它，点「问 Claude」。
- **复述**：鼠标移到回答上，点右上角的复述图标，用自己的话讲一遍。

## 要知道的

- **花的是你 Claude Code 的额度**。每个回答都想得很认真，一个回答一般要一两分钟，比平时聊天花得多。
- **学习记录**存在 `~/.vibe-learning/`，只在你的电脑上。
- **AI 能碰什么**：能上网查资料；只读得到每个学习项目自己的文件夹；只能往项目的 `files/` 里存东西；不能运行命令。想让它讲你电脑上的代码、软件，在 WorkBuddy / Claude Code 里说「让 Vibe Learning 能读我电脑上的文件」（会先跟你说清楚风险）。
- 页面和回答都是中文。
- **换模型**：默认用 `opus`。Claude Code 如果接的不是 Anthropic 官方端点，在 `~/.vibe-learning/settings.json` 里写 `{"model": "那边支持的模型名"}`。模型太弱时，回答会短、也不肯画图。

## 更新和卸载

- **更新**：说「更新 Vibe Learning」，或者再运行一次安装命令（Windows 是 `.\install.ps1`，Mac 是那行 `curl`）。学习记录不动。
- **卸载**：说「卸载 Vibe Learning」。

## 谁在回答

这个产品本身不含模型。在 Windows 上装了 WorkBuddy 的话，默认就是**用你自己的 WorkBuddy 账号和积分**——不需要 API key、不需要守着对话、不弹确认窗。

原理很直白：WorkBuddy 自带一个 `codebuddy` 命令行，它支持 `-p` 非交互 + 流式输出，模型目录就是平台那一套（`deepseek-v4-pro`、`glm-5.3`、`kimi-k3.1-pro`…）。登录凭据存在本机一个加密文件里，程序起一个一次性的纯 Node 子进程问 WorkBuddy 要密钥，解开令牌后交给 `codebuddy`。全程不读不写你的登录状态，也不会让客户端掉线。

| 顺序 | 谁回答 | 条件 | 数据在哪 |
|---|---|---|---|
| 1 | **WorkBuddy 平台**（默认） | 装了 WorkBuddy 并登录着 | 全在本机 |
| 2 | 本机 Claude Code | 没有 WorkBuddy 时自动退回 | 全在本机 |
| 3 | WorkBuddy 云服务 | 把页面部署到平台分配的域名上（跨域限制要求同域） | 在云端 |

想换模型：**网页右上角的下拉框**就是，每一项后面标着积分倍率（`免费` / `0.11×` / `1.62×`），按便宜到贵排好。选完立刻生效，下次提问就用它。

也可以直接改 `~/.vibe-learning/settings.json` 里的 `model`：

```json
{ "model": "deepseek-v4-pro" }
```

- `deepseek-v4-pro`（0.51×）画图最稳，一个回答 3-4 分钟
- `deepseek-v4.1-flash`（0.11×）快，复杂图可能敷衍
- `hy4flash-free`（免费）不花积分，效果一般
- `custom-local:xxx` 是你自己在 codebuddy 里加的自定义模型，走你自己的 API 余额，不花平台积分

## 换到别的 Agent 平台

两条路。

**一、走 MCP（推荐，不用改代码）**

程序里带一个 `mcp-server.mjs`，它同时是 MCP 服务器和给页面用的本地接口。只要你的 Agent 平台支持 MCP，就能接：

1. 把 `mcp-server.mjs` 注册成 MCP 服务器（WorkBuddy 里是往 `~/.workbuddy/mcp.json` 加一条，重启客户端，再在「自定义连接器」里信任它）。
2. 在 Agent 里挂一个对话，让它循环调 `vibe_wait_question` 等题目。
3. 页面提的问题进队列，这个对话用平台模型回答，再调 `vibe_save_answer` 交回。

代价是**要有一个对话待命**（连等约 5 分钟会自己歇）；好处是不改一行代码，也不需要碰任何登录凭据。

**二、换掉模型调用**

整个程序只有一处调模型：`serve.mjs` 里的 `startAgent()`。想换成别的命令行 AI，把仓库交给你的 AI，让它先读 `AGENTS.md`，照着改这一个函数就行。

## 它是怎么运转的

```
浏览器里的页面  ⇄  serve.mjs（本机的小服务，127.0.0.1:4178）  ⇄  谁在回答（见上一节）
                         ↕                                          ↕
                  ~/.vibe-learning/<项目>/：问答、资料       127.0.0.1:4179 本地桥（MCP）
```

页面把问题和这一页的来龙去脉发给本机的小服务。走 WorkBuddy 平台时，小服务把问题放进本地桥的队列，待命的对话取走、作答、交回，页面边收边画；走本机 Claude Code 时，小服务直接起 `claude -p`。回答的格式和画图的规矩在 `answer-spec.md`，设计为什么是现在这样在 `docs/design.md`，改它之前先读 `AGENTS.md`。

## 协议

[MIT](LICENSE)。页面用到的开源库（marked、DOMPurify、KaTeX）和它们的协议见 [`vendor/`](vendor/README.md)。
