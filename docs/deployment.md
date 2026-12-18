# CloakBrowser Team 部署指南

一台服务器运行管理服务和浏览器，成员用自己的网页浏览器连接。共享画面由 Linux 容器内的 KasmVNC 提供。以下命令适用于 Linux 或使用 Linux 容器的 Docker Desktop，需要 Git、Docker 和 Compose v2。

## 首次安装

```bash
git clone https://github.com/RootFlowAI/cloakbrowser-team.git
cd cloakbrowser-team
cp .env.example .env
chmod 600 .env
```

用文本编辑器打开 `.env`，参考下表填写。运行两次 `openssl rand -hex 24` 可生成两个独立的随机密码。已有部署请直接编辑现有 `.env`。

| 配置项 | 用途 |
| --- | --- |
| `ADMIN_TOKEN` | 管理密码，交给管理员保管。 |
| `USER_TOKEN` | 成员共用的访问密码，必须与管理密码不同。两项均为必填。 |
| `CLOAKBROWSER_LICENSE_KEY` | 启动浏览器需要有效密钥。留空时可由管理员在「系统设置」中保存。重启时非空环境变量优先。 |
| `ALLOWED_HOSTS` | 通过反向代理访问时填写内网域名。多个域名用英文逗号分隔，省略协议和端口。 |

```bash
docker compose config --quiet
docker compose up -d --build
docker compose ps
curl -fsS http://127.0.0.1:8080/api/health
```

服务就绪后，健康检查返回 `{"status":"ok"}`。打开 [工作台](http://127.0.0.1:8080)，使用管理密码登录。配置[许可证](https://cloakbrowser.dev/free)后，服务会从 CloakHQ 下载浏览器引擎。点击「新建环境」，保存后启动并确认能看到浏览器画面。

## 团队接入

默认 Compose 配置仅发布宿主机的 `127.0.0.1:8080`。请将工作台限制在可信团队网络内。成员可以操作所有环境中的网站和已登录账号。

### 通过 SSH 转发

每位有服务器 SSH 权限的成员在自己的电脑上运行下面的命令，将 `user@server` 换成自己的 SSH 账号和服务器地址。

```bash
ssh -N -L 127.0.0.1:18080:127.0.0.1:8080 user@server
```

保持终端连接，打开 [本地转发地址](http://127.0.0.1:18080)，输入成员密码。端口冲突时可同时更换命令和访问地址中的 `18080`。

### 通过内网 HTTPS 反向代理

在宿主机上将内网域名的根路径代理至 `http://127.0.0.1:8080`。例如在 `.env` 中设置 `ALLOWED_HOSTS=browser.example.internal`，然后运行 `docker compose up -d --force-recreate`。域名解析和 HTTPS 证书由内网代理提供。

代理需要保留原始 `Host`（含非默认端口），传递 `X-Forwarded-Proto`，并支持 WebSocket 升级。以下 Nginx 配置放入已有的内网 HTTPS `server` 块，适用于代理与服务在同一台宿主机的情况。

```nginx
location / {
    proxy_pass http://127.0.0.1:8080;
    proxy_http_version 1.1;
    proxy_set_header Host $http_host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_read_timeout 3600s;
}
```

## 验证多人操作

1. 从两台设备分别用成员密码登录，点击同一个环境。两端应显示相同的标签页，工作台的在线连接数随连接增加。
2. 在一端新建标签页，在另一端接着输入文字。鼠标和键盘焦点由所有人共享。环境配置、文件管理和停止操作仅向管理员开放。
3. 在一端点击「离开」，另一端应能继续操作。所有人离开后，浏览器仍占用一个运行名额。管理员在管理面板点击「停止」可释放名额。

## 数据、备份和升级

默认挂载将容器的 `/data` 保存到宿主机 `~/.cloakbrowser-team`。其中包含环境配置、浏览器数据、网站登录状态和通过界面保存的设置。登录会话和启动协调由服务进程在内存中维护，每套数据运行一个 `manager` 容器，保留默认的单个 Uvicorn worker。

升级前请让成员结束当前操作，由管理员停止运行中的环境，再运行 `docker compose stop`。将整个 `~/.cloakbrowser-team` 和项目目录的 `.env` 备份到受保护的位置。恢复时先停止服务，再将两者放回对应路径，并保留文件权限。

在项目目录执行以下命令升级并检查服务状态。

```bash
git pull --ff-only origin main
docker compose config --quiet
docker compose up -d --build
docker compose ps
```

登录会话有效期为 24 小时。修改密码后运行 `docker compose up -d --force-recreate`，所有成员需重新登录。重建容器会中断正在运行的浏览器。

## 常见问题

| 现象 | 检查项 |
| --- | --- |
| 服务无法启动 | 确认两个密码已填写且不同。运行 `docker compose logs --tail=100 manager` 查看启动错误。 |
| 工作台可打开，启动浏览器失败 | 在「系统设置」中检查密钥、并发额度和访问 CloakHQ 下载服务的网络连接。 |
| 域名访问返回 `Invalid host header` | 核对 `ALLOWED_HOSTS`、代理传递的 `Host` 以及容器是否已重建。 |
| 环境已启动，画面无法连接 | 确认代理支持 WebSocket，浏览器请求的域名和端口与代理传递的 `Host` 一致。 |

[返回项目首页](../README.md)
