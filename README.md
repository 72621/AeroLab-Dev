# 云端造物局 AeroLab

[四人分工和两天验收表](./四人分工.md)

这是四人联调用的本地样例。打开后选「任务 02 → 虚拟风洞」，观察 21° 的分离示意。点击「双机对照」比较原机和调整后的飞机。可以暂停、拖动进度、切换数据曲线，或从「飞行档案」重新载入。

## 在自己的电脑上看效果

推荐 Node.js 22.12 以上和支持 WebGL 2 的浏览器。首次克隆后在项目目录运行以下命令。

```sh
npm ci
npm run dev
```

打开 [本机开发预览](http://127.0.0.1:5173/)。每个人的本机地址只显示自己电脑上的代码。要看别人的成果，先同步已合并的分支。Windows PowerShell 如果拦截 npm 脚本，用 `npm.cmd` 代替 `npm`。

## D 只需做一次

以 GitHub 为例，D 在团队账号下创建空的私有仓库，邀请另外三位成员。已有共享仓库的团队直接使用现有地址，先核对默认分支。以下命令适用于本地已有首个提交、远程是空仓库且尚未绑定 origin 的情况。把中文占位符换成真实仓库地址。

```sh
git remote add origin 团队仓库地址
git push -u origin main
```

## A、B、C、D 各自操作

其他成员用 `git clone 团队仓库地址` 后进入项目。D 已有本地项目，可跳过克隆。每个人只建自己的分支。以下以 A 为例，其他人按分工表替换分支名和目录。

```sh
git switch main
git pull --ff-only
git switch -c feat/scene
```

完成一个小功能后先检查本机效果，再提交自己负责的目录。

```sh
npm test
git status --short
git add scene/
git commit -m "调整风洞粒子的分离效果"
git push -u origin feat/scene
```

在 GitHub 发起从自己的分支到 `main` 的合并请求，附上“改了什么、怎么验证、截图”。D 一次合一个，出现冲突时由对应模块负责人一起解决。其他成员在自己的分支提交当前修改后，用下列命令同步新版主线。

```sh
git fetch origin
git merge origin/main
```

重复使用同一分支时再次进入用 `git switch feat/scene`，无需再次创建。依赖锁文件有更新时再执行 `npm ci`。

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
