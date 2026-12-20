# 云端造物局 AeroLab

在一座 3D 像素机场里，调整飞机、观察失速，再用橙蓝两架飞机做对照试验。

**四位队员从这里开始**　受邀队员先用表中的 GitHub 账号[接受协作邀请](https://github.com/72621/AeroLab-Dev/invitations)。在原仓库切到自己的工作分支，向 `main` 提交合并请求（PR）。D 负责日常合并，A 负责最终验收和主讲。

这里是公开开发仓库。12 月 20 日由队长在比赛仓库 `AeroLab` 提交验收后的版本，说明赛前复用内容和现场改动。

**[四人分工与交付时间](./四人分工.md)**　·　[队长验收清单和 120 秒答辩稿](./docs/tasks/A-scene.md)　·　[双机效果图](./docs/comparison.png)

| 角色 | GitHub 账号 | 个人任务卡 | 工作分支 | 主要目录 |
|---|---|---|---|---|
| A · 队长 | `72621` | [3D 场景、验收与主讲](./docs/tasks/A-scene.md) | `feat/scene` | `scene/` |
| B | `yushengen` | [飞行物理与关卡](./docs/tasks/B-physics.md) | `feat/physics` | `physics/` |
| C | `liliqqtu` | [AI 导师与实验复盘](./docs/tasks/C-coach.md) | `feat/coach` | `coach/` |
| D | `kang5246413` | [前端、合并与部署](./docs/tasks/D-ui.md) | `feat/ui` | `ui/`、`shared/` |

![晴空岛上的设计工坊、虚拟风洞与跑道](./docs/base.png)

## 第一次试玩

**手势驾驶**　从晴空岛左上角、地图菜单或塔台点「手势驾驶」，也可以直接访问 `?module=gesture`。点击「开启摄像头」，允许访问后掌心朝向镜头，在画面中央短暂停留。校准后左右移动手掌控制滚转，上下移动控制俯仰。点「开始飞行」出发，握拳约半秒暂停。摄像头默认关闭，可用 W、A、S、D 或屏幕按钮代替。

手势识别需要 HTTPS 或本机服务器。发布时请一起部署 `npm run build` 生成的 `dist/index.html` 和 `dist/hand/`。直接双击 HTML 文件只能使用键盘和触控。

**风洞对照实验**

1. 选「任务 02 → 虚拟风洞」。保留 21° 迎角和 30 m/s 风速，观察气流分离示意。
2. 点「用当前迎角试飞」，查看橙机失败的原因。
3. 点「问导师」，输入“把迎角调到 12 度”，再选「与当前方案同屏试飞」。也可直接点「双机对照」使用本地筛选的方案。
4. 暂停、拖动进度、切换数据曲线，从「飞行档案」再次载入。蓝机应在约 65.1 米处离地。

## 第一次参与开发

用 Codex 的队友可以打开项目后发送下面这段话，只替换方括号中的账号。

> 我的 GitHub 账号是【填自己的账号】。请按 README 找到我的任务卡和工作分支。确认 origin 指向 72621/AeroLab-Dev，检查本地改动，安全切到我的现有分支。帮我装依赖、启动预览，告诉我怎么打开第 2 关和第一项任务。先不要修改功能或推送代码。

手动操作时，建议安装 Git、Node.js 22.12 以上版本，使用支持 WebGL 2 的浏览器。首次在本机获取项目时执行以下两行。已有原仓库副本的队友直接进入项目目录。

```sh
git clone https://github.com/72621/AeroLab-Dev.git
cd AeroLab-Dev
```

四个分支已经建好。以 A 为例，其他人将 `feat/scene` 换成表中自己的分支。切换前先保存本地工作。

```sh
git remote -v
git fetch origin
git switch feat/scene
git pull --ff-only
```

如果 `origin` 指向个人 Fork，可继续推送到自己的副本，再向原仓库的 `main` 提 PR。同步主线时用指向原仓库的 `upstream` 代替 `origin`。

## 在自己的电脑上看效果

只想试玩可以[下载主线源码](https://github.com/72621/AeroLab-Dev/archive/refs/heads/main.zip)并解压。在包含 `package.json` 的目录运行以下命令。

```sh
npm ci
npm run dev
```

打开 [本机开发预览](http://127.0.0.1:5173/)。每个人的本机地址只显示自己电脑上的代码。要看别人的成果，先按下文同步主线。Windows PowerShell 如果拦截 npm 脚本，用 `npm.cmd` 代替 `npm`。

## 从自己的分支提交

完成一个小功能后，打开另一个终端进入项目目录。以下仍以 A 为例。按实际工作修改目录、提交说明和分支名称，别漏掉新加的测试文件。**仓库和个人 Fork 都是公开的，请勿上传密钥或含密钥的截图。**

```sh
npm test
npm run build
git status --short
git add scene/
git commit -m "调整风洞粒子的分离效果"
git push -u origin feat/scene
```

推送后打开 [新建合并请求](https://github.com/72621/AeroLab-Dev/compare)，目标选 `main`，来源选自己的工作分支。写下复现步骤和实测结果，把 PR 链接发给 D（`kang5246413`）。D 的界面改动由另一位队友复核。

## 同步队友已合并的改动

先在自己的工作分支提交当前修改，再运行以下命令。

```sh
git fetch origin
git merge origin/main
```

依赖锁文件有更新时再执行 `npm ci`。如果遇到合并冲突，和对应模块负责人一起确认要保留的改动。

## 合并后如何给评委看

D 先提交好自己的工作，切回主线再验证。

```sh
git switch main
git pull --ff-only
npm test
npm run build
```

D 将通过测试的提交号和 `dist/index.html` 交给 A。A 在演示机上打开这个文件，验收第 2 关并确认提交版本。存档保存在当前浏览器中。离线版使用本地规则与仿真，不含任何模型密钥。原来的空投实验独立保存在 `examples/airmail.html`。

## 导师接入和教学边界

默认在本地筛选改装方案。若需接入大模型，在项目根目录的 `.env.local` 里填写 `AEROLAB_CHAT_URL`、`AEROLAB_MODEL`、`AEROLAB_KEY` 并重启开发服务。URL 使用支持 Chat Completions 和函数调用的完整接口地址。密钥只在 Node 服务端使用，禁止提交到仓库。未配置时可完整运行本地演示。配置后点击「问导师」发送的问题和飞机参数会发给指定服务。

这是虚构机型的教学仿真。14° 失速阈值、质量关系和评分均为游戏设定。风洞粒子用于解释现象，试飞按设定参数自动模拟，可拖动回放。结果不能用于实际飞行。
