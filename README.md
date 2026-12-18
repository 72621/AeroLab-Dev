# 云端造物局 AeroLab

在一座 3D 像素机场里，调整飞机、观察失速，再用橙蓝两架飞机做对照试验。

**队友从这里开始**　登录 GitHub，点 [Fork 到自己的账号](https://github.com/72621/AeroLab-Dev/fork)，只复制 `main` 即可。打开自己的副本开发，完成后向 `72621/AeroLab-Dev` 的 `main` 提交合并请求（PR）。无需向队长提供用户名或邮箱。

这里是公开开发仓库。12 月 20 日由队长在比赛仓库 `AeroLab` 提交验收后的版本，说明赛前复用内容和现场改动。

**[四人分工与交付时间](./四人分工.md)**　·　[队长验收清单和 120 秒答辩稿](./docs/tasks/D-captain.md)　·　[双机效果图](./docs/comparison.png)

| 负责人 | 个人任务卡 | 工作分支 | 目录 |
|---|---|---|---|
| A | [3D 场景与录屏](./docs/tasks/A-scene.md) | `feat/scene` | `scene/` |
| B | [物理计算与关卡](./docs/tasks/B-physics.md) | `feat/physics` | `physics/` |
| C | [AI 导师与工具调用](./docs/tasks/C-coach.md) | `feat/coach` | `coach/` |
| D · 队长 | [页面、合并与主讲](./docs/tasks/D-captain.md) | `feat/ui` | `ui/`、`shared/` |

![晴空岛上的设计工坊、虚拟风洞与跑道](./docs/base.png)

## 第一次试玩

1. 选「任务 02 → 虚拟风洞」。保留 21° 迎角和 30 m/s 风速，观察气流分离示意。
2. 点「用当前迎角试飞」，查看橙机失败的原因。
3. 点「问导师」，输入“把迎角调到 12 度”，再选「与当前方案同屏试飞」。也可直接点「双机对照」使用本地筛选的方案。
4. 暂停、拖动进度、切换数据曲线，从「飞行档案」再次载入。蓝机应在约 65.1 米处离地。

## 第一次参与开发

用 Codex 的队友可以在自己的副本里发这句话，把 A 换成自己的角色。

> 我是 A。请先读 README 和我的个人任务卡，确认 origin 指向我的 Fork，upstream 指向 72621/AeroLab-Dev，再创建或切换到我的工作分支。帮我装依赖、启动本地预览并告诉我怎么打开第 2 关。先不要改功能或推送代码。

建议安装 Git、Node.js 22.12 以上版本，使用支持 WebGL 2 的浏览器。在**自己账号下的副本**中点 **Code → HTTPS** 复制地址，替换下面 `git clone` 后的整个网址。以 A 为例，B、C 分别将 `feat/scene` 换成 `feat/physics`、`feat/coach`。

```sh
git clone https://github.com/YOUR-ACCOUNT/AeroLab-Dev.git
cd AeroLab-Dev
git remote add upstream https://github.com/72621/AeroLab-Dev.git
git switch -c feat/scene
```

`origin` 是你的副本，`upstream` 是队长的原仓库。用 `git remote -v` 核对。已建好分支的队友直接执行 `git switch feat/scene` 回到自己的分支。队长在原仓库使用现有的 `feat/ui` 分支。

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

推送后打开 [新建合并请求](https://github.com/72621/AeroLab-Dev/compare)，选择 **compare across forks**。目标选 `72621/AeroLab-Dev` 的 `main`，来源选自己副本的工作分支。填写复现步骤和实测结果，再把 PR 链接发给队长。

## 同步队友已合并的改动

A、B、C 先在自己的工作分支提交当前修改，再运行以下命令。队长在原仓库用 `origin` 代替 `upstream`。

```sh
git fetch upstream
git merge upstream/main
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

直接打开 `dist/index.html` 即可离线演示，也可以将这个单文件给队友。存档保存在当前浏览器中。离线版使用本地规则与仿真，不含任何模型密钥。原来的空投实验独立保存在 `examples/airmail.html`。

## 导师接入和教学边界

默认在本地筛选改装方案。若需接入大模型，在项目根目录的 `.env.local` 里填写 `AEROLAB_CHAT_URL`、`AEROLAB_MODEL`、`AEROLAB_KEY` 并重启开发服务。URL 使用支持 Chat Completions 和函数调用的完整接口地址。密钥只在 Node 服务端使用，禁止提交到仓库。未配置时可完整运行本地演示。配置后点击「问导师」发送的问题和飞机参数会发给指定服务。

这是虚构机型的教学仿真。14° 失速阈值、质量关系和评分均为游戏设定。风洞粒子用于解释现象，试飞按设定参数自动模拟，可拖动回放。结果不能用于实际飞行。
