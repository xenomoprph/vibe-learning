# Vibe Learning：给维护它的 AI 看

新开一个会话，先读这一页：产品是什么、怎么运转、改东西要守的规矩。在这个目录里开会话，Claude Code 会自动读到它（`CLAUDE.md` 引用了它），Codex 也会读。给人看的说明在 `README.md`；页面和回答为什么是现在这样，在 `docs/design.md`。

**本机如果有 `local/` 文件夹**（不进 git），里面是维护者自己的笔记，先读 `local/NOTES.md`，它补充、也优先于这一页。

学习者用中文，回复也用中文，用大白话，少用缩写和行话。

## 一分钟了解

一个在自己电脑上运行的学习小产品。学习者在首页写一句想学的，AI 回答，每个回答配一张 AI 自己画的图（SVG），帮他在脑子里搭起模型；讲的是有先后的事，这张图分几页亮出来，边讲边画：每页出一个变化，讲它的话就画在图里、挨着它（`answer-spec.md`「一步步翻」）。回答里哪段没懂，选中它接着问，问答挂在旁边的备注里，备注还能展开成整页；左边的目录、顶上的地图记着一路是怎么问下来的。想检查自己懂没懂，点白框右上角的图标开一页复述，用自己的话讲，AI 把他讲的模型画出来、和正确的对比、改正；改好的图可以收进首页的「思维模型」。

```
浏览器里的页面  ⇄  serve.mjs（本机服务，127.0.0.1:4178）  ⇄  三种大脑之一（见下）
                         ↕
                  ~/.vibe-learning/<项目>/：topic.json、data/qa/<id>.json、files/

        本地桥 mcp-server.mjs（127.0.0.1:4179 + stdio MCP）  ⇄  WorkBuddy 里待命的对话
```

- **谁在回答，按顺序自动挑**（`template.html` 的 `sample()` 定顺序）：
  1. **本机服务 → WorkBuddy 的 `codebuddy` 命令行**（主路径）。用学习者自己的 WorkBuddy 账号和积分，模型名用平台那套（`deepseek-v4-pro` 等）。`serve.mjs` 的 `startAgent()` 负责起进程，`auth.mjs` 负责把平台令牌塞进子进程环境。
  2. **本机 Claude Code**：找不到 `codebuddy` 时退回，走 `--model opus`。
  3. **本地桥 → 待命对话**（`mcp-server.mjs`）：服务端答不了时才用，要有个 WorkBuddy 对话挂着待命。这是老路子，留着应急。
  4. **WorkBuddy 云服务**（`settings.json` 里有 `cloud` 时）：页面用 SDK 直连平台。**平台只认自己的域名**，页面在 `127.0.0.1` 上会被跨域拦住，所以只有把页面部署到平台分配的域名后才真正可用。
- **平台令牌怎么来的**（`auth.mjs`）：`codebuddy` 只认 `CODEBUDDY_AUTH_TOKEN`，不读桌面客户端登录态。令牌在 `<LOCALAPPDATA>\CodeBuddyExtension\Data\Public\auth\workbuddy-desktop.info` 里，是 AES-256-GCM 加密信封；密钥只能问 WorkBuddy 的 Electron 运行时拿——起一个 `ELECTRON_RUN_AS_NODE=1` 的一次性子进程读 `electron_browser_workbuddy_storage` 绑定，经管道返回后退出。**那个子进程不启界面、不共享登录状态，不会影响正在用的客户端。** 令牌只在内存和子进程环境里，不落盘、不写日志。
- **为什么不走 MCP sampling**：`sampling/createMessage` 能让服务器反过来借平台模型，WorkBuddy 也支持（有确认卡片），但**每次都要人点确认**，不能记住选择。
- **待命技能**：`%USERPROFILE%\.workbuddy\skills\氛围学习\SKILL.md` 是给用户日常用的入口（调 `vibe_open_page` 开网页就走人）。本项目的 `SKILL.md` 只管装、更新、排错、卸载。

- **装**：Mac 用 `install.sh`，Windows 用 `install.ps1`。前者把这个文件夹放到 `~/.claude/skills/vibe-learning/`（它本身就是一个 Claude Code skill，`SKILL.md` 在根目录），没有合适的 Node 就下载一份放进 `~/.vibe-learning/_node/`；Windows 版放到 `%USERPROFILE%\.workbuddy\skills\vibe-learning\`（WorkBuddy 的 skill 目录），Node 直接用它找得到的。两边最后都运行 `setup.mjs`：做图标、桌面放快捷方式、打开首页。再运行一次就是更新。
- **跨平台**：跟系统有关的事都收在 `platform.mjs`。**不要**在别处写 `open`、`xdg-open`、`/Applications` 这类东西。Windows 上 `claude` 不是一个能直接启动的命令：npm 只放了 `claude.cmd` / `claude.ps1` 两个启动器，真身是 `...\@anthropic-ai\claude-code\bin\claude.exe`，`resolveClaude()` 负责把启动器翻译成真身，`spawn('claude')` 在 Windows 上会 ENOENT。
- **打开**：点「Vibe Learning」图标，或者 `node serve.mjs`，两者一样：服务没开就在后台开起来，再在浏览器里打开首页 `http://127.0.0.1:4178/`。服务一直开到关机。在 Claude Code 里打 `/vibe-learning` 也行（照 `SKILL.md` 打开图标）。
- **开新项目**：首页写一句话 → `POST /api/new` 建好 `<项目>/topic.json`（带 `preparing`）→ 页面跳到 `/<项目>/?ask=<原话>`，自己开始回答这句话。同时服务在后台（`prepareTopic`）照 `topic-spec.md` 让 AI 起标题、写底稿、找资料、想几个接着问的问题，写回 `topic.json`；页面发现它变了，不刷新就换上新标题。
- **提问**：`template.html` 里的 `buildPrompt()` 把材料拼成一条消息：学习者是谁、项目、资料在哪、底稿、`answer-spec.md` 全文、这一页是怎么一路长出来的、这一页最近 5 个问答、是不是在备注卡片里问的、问题本身。发到 `api/ask`，服务用 `runAgent()` 起 `claude -p`（Opus，思考力度 high）。回答是一行一个 JSON（文字块、图块），服务边收边转给页面，页面边收边画，写完存成 `data/qa/<id>.json`。
- **AI 能碰什么**：能上网查；默认只读得到这个项目的文件夹和 `sources` 里写的路径（数据目录的 `settings.json` 里 `readAnywhere: true` 时整台电脑都读得到）；只能往项目的 `files/` 里写；不能运行命令。见 `serve.mjs` 的 `CLAUDE_TOOLS`。
- **页面自己更新**：开着的页面每两秒问一次 `api/rev`。`template.html`、`home.html`、`answer-spec.md` 改了就刷新；`topic.json` 变了就重新取项目信息。

## 换成别的 AI（Codex 等）

只有 `serve.mjs` 的 `startAgent()` 在调 `claude -p`：输入是一段文字（提示词），输出要边写边交出文字（`onDelta`），查资料时报个状态（`onStatus`），最后给出全文。换成别的命令行 AI，改这一个函数，再照 `CLAUDE_TOOLS` 的意思给它同样的权限（能上网、只读项目文件夹、只写 `files/`、不能运行命令）。画图的质量要实际问几个问题看看，回答格式在 `answer-spec.md`。

## 文件

| 文件 | 用途 |
|---|---|
| `SKILL.md` | skill 说明（Claude Code 和 WorkBuddy 通用）：打开、我想学 X、更新、能读整台电脑、换模型、出问题、卸载 |
| `install.sh` | 安装和更新（Mac）：下载到 `~/.claude/skills/vibe-learning/`、找或下载 Node、运行 `setup.mjs` |
| `install.ps1` | 安装和更新（Windows）：复制到 `%USERPROFILE%\.workbuddy\skills\vibe-learning\`、找 Node、运行 `setup.mjs`。默认装这份代码（`-FromGitHub` 才上网拉），`-Source` / `-Dir` / `-NoOpen` 见脚本开头。文件要存成 UTF-8 带 BOM，否则 PowerShell 5.1 读中文乱码 |
| `platform.mjs` | 各平台不一样的事：`resolveCodebuddy()`（找 WorkBuddy 自带的 codebuddy 命令行，返回 node + 脚本）、`resolveClaude()`（找 Claude Code 的真身）、`openUrl()`（打开浏览器）、`spawnBackground()`（后台起服务、不弹黑窗）、`killPid()`、`findBrowser()`（给检查脚本找 Chrome/Edge） |
| `auth.mjs` | 从 WorkBuddy 登录态里取平台令牌，塞给 codebuddy 用。起一次性纯 Node 子进程拿密钥、解 AES-256-GCM 信封。令牌只在内存里，不落盘 |
| `models.mjs` | 网页右上角那个模型选择器的清单：id、中文名、积分倍率、一句话说明。清单来自 `codebuddy --help` 的模型名单，倍率来自平台模型目录的 `credits` 字段；`~/.codebuddy/models.json` 里学习者自己加的模型会并入（标「自有额度」）。新版本客户端加了模型这里会漏，但手写 `settings.json` 的 `model` 照样生效 |
| `mcp-server.mjs` | 本地桥，一个进程干两件事：stdio 上跑 MCP 协议给 WorkBuddy 用（`vibe_wait_question` 取题、`vibe_save_answer` 交答案、`vibe_status` 看队列），127.0.0.1:4179 上给网页开小接口（`/health`、`/ask`、`/result`）。stdout 只能走协议消息，日志一律 stderr |
| `setup.mjs` | 装好以后做的事：检查 Claude Code、做图标和快捷方式（Mac 调 `mac/make-app.mjs`，Windows 调 `win/make-shortcut.mjs`）、打开首页，最后打印给用户的几句用法 |
| `serve.mjs` | 本机服务，也是命令行：`node serve.mjs` 打开首页，`node serve.mjs <项目>` 打开某个项目，`stop` 关掉，`run` 前台运行。首页、开新项目（后台开题）、学习页、存取问答、提问都在这里 |
| `render.mjs` | 现场把 `topic.json` 和回答格式填进 `template.html`；首页的项目列表；检查一个项目的数据格式 |
| `template.html` | 学习页，所有项目共用，不为某个项目改它。AI 画的 SVG 在这里清理（去掉脚本和外部资源、给 id 加前缀）后放进页面 |
| `home.html` | 首页：开新项目、学过的项目、收进来的思维模型 |
| `answer-spec.md` | 回答格式：页面上的 AI 每次都照它答 |
| `topic-spec.md` | 开题：新项目建好后，后台的 AI 照它起标题、写底稿、想接着问的问题 |
| `schema.md` | 数据目录、`topic.json`、`data/qa/` 的格式 |
| `check.mjs` | `node check.mjs <项目目录>`：查数据格式，再用无头 Chrome 打开学习页，宽屏、中等窗口、大屏、手机各一次，把各项交互都点一遍 |
| `e2e.mjs` | `node e2e.mjs <服务地址> <一句话> <截图目录>`：用 Chrome 调试协议按真实时间走一遍「首页写一句话 → 跳进新项目 → 等回答写完」，会真的花一次回答的额度 |
| `mac/make-app.mjs` | `node mac/make-app.mjs [文件夹]`：做「Vibe Learning.app」，点它等于运行 `node serve.mjs`。应用里记着 node、这个文件夹的位置和做的时候的 PATH；每次打开从登录 shell 里取代理设置交给 claude。名字不要改：改了，用户桌面上的快捷方式会失效 |
| `win/make-shortcut.mjs` | `node win/make-shortcut.mjs`：在桌面和开始菜单做「Vibe Learning.lnk」，指向 node.exe + `serve.mjs`，窗口设成最小化。图标用 `mac/icon.svg` 经 Chromium 截成 256×256 的 PNG，再封成 `win/icon.ico`（.ico 允许直接内嵌一张 PNG）。名字同样不要改 |
| `mac/icon.svg`、`mac/icon.icns` | 应用的图标。改了 `icon.svg`，用无头 Chrome 截成 1024 的透明 PNG，`sips` 缩成各个尺寸，`iconutil` 生成 `icon.icns`。图里不要自带阴影，系统会加 |
| `vendor/` | 页面用的开源库（marked、DOMPurify、KaTeX），服务从 `/_vendor/` 发给页面，不从 CDN 取 |
| `docs/design.md` | 设计记录 |
| `docs/learning-science.md` | 设计背后的研究证据 |
| `docs/images/` | `README.md` 里的截图 |

服务固定在 `127.0.0.1:4178`（`VIBE_LEARNING_PORT` 可改），数据目录 `~/.vibe-learning/`（`VIBE_LEARNING_HOME` 可改），见 `schema.md`。`serve.mjs`、`render.mjs` 改过以后再运行 `node serve.mjs`，会自动重启服务；`template.html`、`home.html`、`answer-spec.md` 改了不用重启，开着的页面两秒内自己刷新。

## 改东西

- 对页面有意见，改 `template.html`；要改回答格式，改 `answer-spec.md`；改了数据结构，同时改 `schema.md`。改完对每个项目跑 `check.mjs`，有新交互就在 `check.mjs` 里加一项检查，并确认改之前的版本过不了这项检查。
- 想要的是少。加功能前先问学习者；页面上不放操作说明类的文字。`docs/design.md` 里记着试过、去掉了的东西。
- **重做（多版本）**：同一题的多版靠问答的 `revOf` 串起来，见 `schema.md`。改渲染时记住四件事——① `renderStream` 用 `collapseVersions()` 只渲染选中的那一版；② 追问和复述都按**根 id** 认（`notesOn` / `retellsOf` 里都先 `rootOf`），不能再按某个具体版本的 id 精确比对，否则切到新版追问就消失了；被折叠的 id 记在 `ALIAS` 里，卡片上的 `data-qa` 要换成当前显示那版的 id；③ 版本编号**不存盘**，渲染时按 `at` 重算，所以删掉中间一版会自动往前补号；④ 找锚点位置一律走 `locate()`，它会从整段原话一路退到关键词（`squish` / `keywordsOf`），**退到找不到时返回 null 就行**，侧栏卡片本来就已经渲染了，不能因为找不到就抛错或者不显示。重做的提示词在 `buildRetryPrompt()`，它会把上一版的文字原文**和每张图的完整 SVG 源码**一起给模型——不给源码它就不知道自己的坐标哪里撞了。
- **重做不分回答类型**：复述页的回答同样要给 `[data-redo]`（复述页只是不给复述按钮，见 `qaHTML` 里的 `rt`），版本条也一样给；在复述页重做时 `doRedo` 要把 `retell` 一起传下去，否则新版会变成普通回答、那一页的复述身份就丢了。
- **话题标签（label）**：学习者的提问很口语、一堆铺垫，当目录太啰嗦，所以每轮问答有个 6~14 字的凝练标签（像章节名），地图里的问题行、侧栏卡片用它，原话留着做悬停提示和正文。三件要知道的：① **生成时机**是回答结束之后（`settle()` 里），不是流式开头——拿完整回答做依据更准，等它回来的时候页面先显示原话，不阻塞；② 走的是**单独一次极短调用** `POST <项目>/api/label`（`effort: 'low'`、不带工具），故意不塞进主回答的 JSON 流，因为那套格式很脆，多一个字段就容易丢图；③ 标签是 `label`（内容）+ `labelBy`（`ai` / `user`），`user` 的不会被自动总结盖掉，重做出来的新版沿用根版本的标签、不重新起名。旧数据没有标签是常态，页面显示一个虚线空位让人自己填，「总结标签」按钮随时能补。
- **重做弹窗贴在右边，不居中盖住页面**：`openRedo` 给 `.modal` 加 `side` 类、`closeModal()` 里摘掉（截图、看文件那两个仍是居中的，打开前会先 `remove('side')`）。`.modal.side` 只占右边 400px、没有遮罩、左边完全穿透——学习者要能一边对着回答卡片一边写要改什么。点空白处不关（手里可能已经写了半句话），靠「关闭」按钮和 Esc。
- **图里的高亮是垫色块，不是描边、也不是下划线**：SVG 的 `tspan` 没有 `background`，所以 `paintSVGCm()` 在字后面插一块 `rect.cm-bg`——位置用 `getBBox()` 量，插在 `<text>` 之前（垫在字下面），等 `wrapRange` 插完 DOM 才能量。颜色必须是**不透明**的 `color-mix(in srgb, var(--accent) 15%, var(--sheet))`：半透明会和图里原有的黄底混成灰绿，很脏。两条坑：① 别用 `stroke` + `paint-order` 做光晕，宽描边会把图的线条糊掉，很难看；② 别指望 `text-decoration-color`，`getComputedStyle` 会给你颜色值，但浏览器在 SVG 文本上不照着画（判断这类事必须截图看像素，不能只信计算样式）。
- 回答格式和发给 AI 的材料里，不写要不要读文件、要不要上网查，让它自己安排。
- 改了 `serve.mjs`、`render.mjs` 或 `platform.mjs`，服务又正开着（`curl --noproxy '*' 127.0.0.1:4178/__vl` 有回应、`code` 和现在的文件对不上），改完重启一次：重新运行 `node serve.mjs`（或者点一下图标），它发现代码变了会自己重启。页面会自己刷新，服务不会。
- 改了 `mcp-server.mjs`（本地桥），**必须重启 WorkBuddy**：桥是 WorkBuddy 按 `~/.workbuddy/mcp.json` 拉起来的子进程，不会热加载。改完也用 `curl -s --noproxy '*' 127.0.0.1:4179/health` 确认新版本起来了（返回里有 `version`）。
- 只在本地提交 git，推送前问学习者。提交说明、代码注释、文档会公开，不写学习者个人的事和他的原话。
- 定下来的设计决定，写进 `docs/design.md`，写清原因。

## 数据

- 学习者的问答和资料，不改不删，除非他要求。改数据前先看清 `data/qa/` 里有哪些文件、各是什么时候写的，他可能刚在页面上问过。
- 他对回答不满意（看不懂、太简略、太白话）：先找 `answer-spec.md` 里是哪一条让回答变成这样，改它。要重画已有的回答时，先把项目的 `data/` 和 `topic.json` 复制到数据目录下的 `_backup/<日期时间>-<项目>/`，再按新格式改写 `blocks`，问题和时间不动。
- 重画被备注引用过的回答：别的问答的 `anchor.text` 是在这个回答里选中的原文，页面靠它找位置。重画后要在新回答里挑对应的那一段，改掉 `anchor` 的 `text`、`start`、`end`，再用 `check.mjs` 确认备注还对得上。

## 测试

- 截图只看得到静态画面，滚动、溢出、图有没有画出来靠 `check.mjs`。看效果用无头浏览器截图：`node -e "import('./platform.mjs').then(m=>console.log(m.findBrowser()))"` 拿到 Chrome/Edge 的路径（也可以用环境变量 `CHROME` 指定），然后 `<浏览器> --headless=new --screenshot=<文件> --window-size=1500,1000 --virtual-time-budget=6000 <地址>`。
- 要测真实的提问、开题，另起一个服务，用临时的数据目录和端口（`VIBE_LEARNING_HOME=<临时目录> VIBE_LEARNING_PORT=4188 node serve.mjs run`），测完删掉，别动学习者真实的数据。关这个测试服务用 `VIBE_LEARNING_PORT=4188 node serve.mjs stop`，不要用 `pkill -f "serve.mjs run"`：学习者自己的服务也是这条命令，会被一起关掉。
- 用 `e2e.mjs` 走完整流程（首页写一句话 → 跳进新项目 → 等回答写完 → 截图），会真的花一次额度。Windows 上它自己找 Edge/Chrome，端口也是随机的，能和开着的浏览器共存。
- 测安装（Mac）：`VIBE_LEARNING_SOURCE=<本地文件夹> VIBE_LEARNING_DIR=<临时目录>/skill VIBE_LEARNING_HOME=<临时目录>/data VIBE_LEARNING_APP_DIR=<临时目录>/apps VIBE_LEARNING_DESKTOP=<临时目录>/desktop VIBE_LEARNING_NO_OPEN=1 bash install.sh`，不碰真的「应用程序」、桌面和 skill。
- 测安装（Windows）：`.\install.ps1 -Source <本地文件夹> -Dir <临时目录>\skill -NoOpen`，不碰真的 skill 目录和浏览器。
- 在 Bash 里测服务时，`curl` 加 `--noproxy '*'`，不然本机请求可能被转给代理。
