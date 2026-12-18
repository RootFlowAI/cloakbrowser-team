# CloakBrowser Team

CloakBrowser Team 是由 RootFlowAI 维护的非官方社区版，基于 [CloakBrowser Manager](https://github.com/CloakHQ/CloakBrowser-Manager) 开发。管理员统一配置浏览器环境（Profile），团队成员点击同一个环境，就能同时操作同一个浏览器。

[部署指南](docs/deployment.md) · [提交问题](https://github.com/RootFlowAI/cloakbrowser-team/issues) · [安全反馈](SECURITY.md) · [MIT 许可证](LICENSE)

![团队工作台，展示浏览器环境、运行状态和在线连接数，使用示例数据](assets/workspace.png)

## 两种角色

登录时输入访问密码，系统自动识别角色。管理员持有管理密码，普通用户共用成员密码。每次登录都有独立会话，退出当前会话时，其他设备可以继续操作。

| 操作 | 管理员 | 普通用户 |
| --- | :---: | :---: |
| 查看所有环境及在线连接数 | ✓ | ✓ |
| 启动环境、加入或离开共享浏览器 | ✓ | ✓ |
| 操作浏览器中的网页 | ✓ | ✓ |
| 新建、编辑、复制或删除环境 | ✓ | — |
| 在管理面板停止浏览器 | ✓ | — |
| 管理文件、同步剪贴板、使用 CDP 或修改系统设置 | ✓ | — |

<details>
<summary>查看登录页和管理员配置页（示例数据）</summary>

![输入访问密码登录](assets/login.png)

![管理员新建浏览器环境](assets/profile-settings.png)

</details>

## 用 Docker Compose 启动

准备好 Git、Docker 和 Compose v2。首次安装时，在部署机器上运行以下命令。

```bash
git clone https://github.com/RootFlowAI/cloakbrowser-team.git
cd cloakbrowser-team
cp .env.example .env
chmod 600 .env
```

编辑 `.env`，为 `ADMIN_TOKEN` 和 `USER_TOKEN` 分别填写不同的非空密码。可以运行两次 `openssl rand -hex 24` 生成密码。启动浏览器需要 CloakBrowser 许可，可将密钥填入 `CLOAKBROWSER_LICENSE_KEY`，也可以登录后由管理员在「系统设置」中保存。[获取免费密钥](https://cloakbrowser.dev/free)

```bash
docker compose config --quiet
docker compose up -d --build
```

打开 [本机工作台](http://127.0.0.1:8080)，用管理密码登录，点击「新建环境」。默认端口仅对部署机器开放。团队成员可通过 [SSH 隧道或内网反向代理](docs/deployment.md#团队接入) 登录同一台服务器。

## 两个人怎样一起操作

1. 两位成员分别在自己的电脑上登录，点击同一个环境。第一位成员启动浏览器，第二位成员直接加入。两人同时点击也只启动一个实例。
2. 一人在远程浏览器里打开新标签页，另一人能看到并继续操作。所有人共享网页登录状态、鼠标和键盘焦点，提交表单、退出网站账号等操作会影响所有参与者。
3. 点击「离开」或关闭本地工作台页面即可断开当前连接。最后一人离开后，浏览器继续运行。管理员可点「停止」结束会话。在远程桌面里直接关闭浏览器最后一个窗口也会影响所有人。

工作台按连接统计在线数量，同一人打开两个查看页面会计为两个连接。许可并发额度按运行中的浏览器实例计算。共享画面依赖 Linux 容器中的 KasmVNC，macOS 和 Windows 原生模式使用本机窗口。

## 许可与致谢

管理应用源码采用 [MIT 许可证](LICENSE)，保留 CloakHQ 原始版权声明。浏览器引擎由部署端从 CloakHQ 官方渠道下载，适用独立的 [CloakBrowser 二进制许可](BINARY-LICENSE.md)。向外部客户提供浏览器控制能力需要单独取得 OEM/SaaS 授权。

感谢 [CloakBrowser](https://github.com/CloakHQ/CloakBrowser) 和 [CloakBrowser Manager](https://github.com/CloakHQ/CloakBrowser-Manager) 的开发者。界面使用的[天空照片](https://www.pexels.com/photo/53594/)来自 Pexels，遵循 [Pexels 许可](https://www.pexels.com/license/)。

<details>
<summary>上游贡献者</summary>

- [lhq1363511234-arch](https://github.com/lhq1363511234-arch) — native Windows support foundation
- [quorentindupres-dev](https://github.com/quorentindupres-dev) — native macOS workflow and Manager integration concepts
- [shellus](https://github.com/shellus): auth-gated status endpoint and unauthenticated health probe, offline VNC startup, multi-tag profile filters, and configurable sidebar width
- [hayka-pacha](https://github.com/hayka-pacha) — profile reset endpoint
- [theaafofficial](https://github.com/theaafofficial) — duplicating a profile with its browser state, and per-profile files with download capture
- [qjebbs](https://github.com/qjebbs) — live view clipboard and disconnect fixes
- [FionnODoc](https://github.com/FionnODoc) — security report: file read through the frontend route
- [mertkayacs](https://github.com/mertkayacs) — clipboard copy over plain HTTP and across tabs

</details>
