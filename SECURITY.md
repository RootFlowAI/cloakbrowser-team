# 安全反馈

CloakBrowser Team 面向受信任的内部团队。管理员管理所有环境，普通用户可以启动和操控所有环境中的浏览器。加入同一个环境的人可以看到网页内容、使用已登录账号并改变网页状态。每种角色共用一个密码，在线连接数无法识别成员身份。

## 报告问题

请通过 [RootFlowAI](https://github.com/RootFlowAI) 维护者提供的私密渠道联系团队。如果找不到私密联系方式，可以在[项目 Issues](https://github.com/RootFlowAI/cloakbrowser-team/issues) 中仅请求一个私密反馈渠道。请将漏洞细节和复现材料保留在私密渠道中。

报告中请注明测试的提交版本、部署方式、登录角色、影响范围和最小复现步骤。请用示例数据替换密码、许可证、代理凭据、Cookie 和真实账号信息。

团队版的权限校验、登录会话和共享连接问题请向本仓库维护者反馈。涉及上游管理器或浏览器引擎的独立问题，请参考对应项目的安全政策。

- [CloakBrowser Manager 安全政策](https://github.com/CloakHQ/CloakBrowser-Manager/security/policy)
- [CloakBrowser 安全政策](https://github.com/CloakHQ/CloakBrowser/security/policy)

## 部署与访问

默认端口仅绑定在宿主机回环地址。远程访问请使用 SSH 隧道、VPN 或受限的内网 HTTPS 代理。请保护好 `.env`、`~/.cloakbrowser-team` 和备份文件。成员离开团队时，更新成员密码并重建容器以使旧会话失效。具体操作见[部署指南](docs/deployment.md)。
