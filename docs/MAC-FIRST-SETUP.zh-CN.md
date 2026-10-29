# ChatGPT Computer：Mac 首次设置

目标：让指定 ChatGPT 账号通过私有隧道访问这台 Mac，并在聊天中成功读取一个已授权目录。适用于本仓库的 Apple Silicon/macOS 预览版；Linux 安装见 [README](../README.md)。

## 1. 安装并打开 Mac 应用

如果已安装 ChatGPT Computer，直接从“应用程序”打开，进入第 2 步。

本仓库目前没有发布可直接下载的 GitHub Release 安装包。需要在 Mac 上准备 Node.js 22+、Corepack、Python 3 和 Apple 命令行工具，然后构建：

```sh
git clone https://github.com/luxiaolei/chatgpt-open-remote-mcp.git
cd chatgpt-open-remote-mcp
bash macos/build-dmg.sh
open 'build/macos/ChatGPT Computer.dmg'
```

把应用拖到“应用程序”，再从那里打开。构建详情见 [Mac 说明](../macos/README.md)。当前应用为本机临时签名，尚未公证；请使用可信源码构建的副本，并遵循 macOS 的打开提示。

应用会打开本机管理页 `http://127.0.0.1:3211/`。管理页登录过期时重新打开应用即可。已有安装先复用现有配置，无需重新创建账号或隧道。

## 2. 选择允许访问的文件夹

在“电脑设置”中点击“选择文件夹”，添加要交给 ChatGPT 的目录，点击“保存权限并重启服务”。如果已有任务正在运行，先等待任务结束再重启。确认顶部“本机服务”在线。

首次可保持只读，需要时再开启写入、命令或屏幕权限。所有已连接账号共用这里的权限；“运行任意命令”以当前 Mac 用户身份执行，**不受所选文件夹范围限制**。屏幕查看和控制还需要 macOS 的屏幕录制、辅助功能授权。

## 3. 准备 OpenAI 隧道与运行 Key

在对应的 Platform 组织中打开 [隧道设置](https://platform.openai.com/settings/organization/tunnels)，创建或复用隧道，记录 `tunnel_...` ID，并关联实际使用的 ChatGPT 工作区。创建/修改需要 Tunnels Read + Manage；运行隧道和在 ChatGPT 中选择它需要 Tunnels Read + Use。

在 [API Key 设置](https://platform.openai.com/settings/organization/api-keys)准备有该隧道使用权限的运行 Key。不要把管理用 Admin Key 当成长驻运行 Key，也不要将密钥发到聊天、提交 Git 或放入截图。Key 用于隧道认证；ChatGPT 订阅登录不能替代它。权限与工作区关联以 [OpenAI 官方说明](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels)为准。

## 4. 在管理页连接账号

打开“账号与连接” → “添加账号”，填写备注名称、隧道 ID 和运行 API Key，点击“保存并连接”，等待显示“在线”。每个要接入的账号按现有管理页模式分别配置。

Key 保存在本机 `~/Library/Application Support/ChatGPT Computer/secrets/`，状态页不会显示密钥。若只想连接电脑，暂时无需安装 Chat Bridge 或配置“项目与任务”；这部分用于额外的浏览器账号和项目调度。

## 5. 在 ChatGPT 中连接并验收

用目标账号打开 [ChatGPT 插件页面](https://chatgpt.com/plugins)，添加自定义 MCP 服务，Connection 选择 Tunnel，选择或填入第 3 步的同一个隧道 ID。管理页默认配置未设置 MCP HTTP 认证，选择 No Auth；若管理员另行设置认证，按实际配置填写。审阅提示并创建连接；工作区须允许添加和使用自定义 MCP 服务。

在聊天中选中这个连接，依次发送：

```text
调用 system.info，确认连接到的主机名称和已启用权限。
```

```text
用 fs.list 列出我刚授权的文件夹，仅列目录，不修改文件。
```

第二条需给出第 2 步授权目录的真实绝对路径。只有在该账号的聊天中拿到正确主机信息和目录结果，才算设置完成；管理页“在线”只是连接健康状态。

## 连不上时按这一层排查

| 现象 | 下一步 |
| --- | --- |
| 管理页提示从 Mac 应用打开 | 重新打开 ChatGPT Computer，刷新管理页登录。 |
| 本机服务离线 | 到“电脑设置”启动服务；若失败，查看本机 `logs/backend.log`。 |
| 本机在线，账号隧道未连接 | 查看对应的 `logs/account-*.log`，核对网络和运行 Key。 |
| `401 invalid_api_key` | 当前 Key 被拒绝，需在本机替换为有效运行 Key，再重启对应隧道；反复重启或重装应用不会修复认证。已有账号暂没有图形化更换 Key 入口，需要维护人员在本机安全更新。 |
| ChatGPT 提示 `tunnel_client_not_seen` | 检查对应账号隧道，而不只看本机服务；保持隧道运行，并核对 ChatGPT 选中的 ID。 |
| ChatGPT 看不到隧道 | 核对目标工作区关联、Tunnels Read + Use 和自定义 MCP 服务权限。 |
| 文件操作返回 `PATH_NOT_ALLOWED` | 将准确目录加入“电脑设置”，保存并在任务结束后重启服务。 |
| 文件访问被 macOS 拒绝 | 检查“隐私与安全性”中的系统授权；管理页授权不代替 macOS 权限。 |

配置和日志位于 `~/Library/Application Support/ChatGPT Computer/`。排障时只分享必要的错误码；不要分享密钥文件、管理页登录令牌或完整敏感日志。
