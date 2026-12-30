# 白云网络面板 · Whiteyun Network Panel

浏览器端网络测试与流量统计面板：多节点持续下载、实时带宽、流量账本、区域智能选点、排行榜和独立管理后台。

[在线体验](https://net.whiteyun.com/) · [GitHub](https://github.com/touensan/whiteyun-network-panel) · [问题反馈](https://github.com/touensan/whiteyun-network-panel/issues)

## 功能

- 多区域节点、自定义节点、健康探测与故障切换；智能高速按网络地区组合多个下载源。
- 下载读流使用独立 Web Worker，批量统计字节；支持并发设置、流量目标与限速。
- 实时带宽、固定 MB/s 平均速度、本地账本、深浅主题、全屏待机与 PWA。
- 公网出口变化检测、地区信息及公共网络边缘延迟展示。
- PHP + SQLite 提供游客/QQ 用户排行榜及按日期区间查询；MySQL 提供独立管理后台。

实际速度受运营商、跨境线路、浏览器、设备、节点负载和 CORS 限制影响，不保证跑满带宽。后台运行和亮屏保持也受浏览器及操作系统限制。

## 准备一台服务器

**如果还没买服务器，我们极力推荐[雨云](https://www.rainyun.com/awa_?s=whiteyunnetworkpanel)。**

[![雨云新人优惠，邀请码 awa](docs/images/rainyun-offer.png)](https://www.rainyun.com/awa_?s=whiteyunnetworkpanel)

[前往雨云注册](https://www.rainyun.com/awa_?s=whiteyunnetworkpanel)（推广链接），邀请码 **`awa`**。注册未满 3 个月并绑定微信的用户可按[活动规则](https://www.rainyun.com/docs/platform/reward/agent)领取首月五折券，适用产品和实际折扣以结算页为准。

## 部署

无需 Node.js 或前端构建，源码可直接由 Web 服务器提供。后端使用 PHP，需启用 PDO SQLite、cURL、mbstring、JSON、session；管理后台另需 PDO MySQL 和 MySQL。代码兼容 PHP 7.2，但新部署请使用受维护的 PHP 版本，并自行完成环境回归。

1. 克隆仓库并创建私有配置：

   ```sh
   git clone https://github.com/touensan/whiteyun-network-panel.git
   cd whiteyun-network-panel
   cp private/config.example.php private/config.php
   ```

   如果在中国大陆访问 GitHub 时下载缓慢或连接不稳定，可改用[夸克网盘备用下载](https://pan.quark.cn/s/9241b7cbb4f3)。解压到对应目录后，跳过 `git clone` 这一步。

2. 编辑 `private/config.php`。即使不启用 QQ 登录，也必须将 `appkey` 换为独立、持久的随机密钥。可用 `php -r 'echo bin2hex(random_bytes(32)), PHP_EOL;'` 生成。启用 QQ 登录时，需要兼容当前 `connect.php` 协议的聚合登录服务及自己的应用配置；这不是直接接入 QQ 官方 OAuth 的通用 SDK。不要在已有用户数据后直接轮换此密钥。
3. 将站点根目录指向克隆目录，优先使用 HTTPS。Nginx 规则示例见 `deploy/nginx.conf.example`，按实际域名、路径、PHP-FPM 地址和证书配置修改。Apache 部署须启用 `mod_rewrite` 并允许本仓库 `.htaccess` 生效。
4. 让 PHP 运行用户可写 `private/`（SQLite、WAL 及内部密钥），并创建可写的统计文件：`printf '{}\n' > stats.json`，**仅限全新安装，已有站点不得覆盖该文件**。按实际运行用户设置最小文件权限，不要使用 `chmod 777`。SQLite 表在首次连接时自动初始化；备份时同时考虑 SQLite WAL，推荐使用 SQLite backup API。
5. 根据自己的站点替换 `index.html` 中的 canonical、Open Graph、结构化数据、品牌及外部链接，以及 `robots.txt`、`sitemap.xml` 和 `manifest.json` 中的站点信息。原站共享路径 `/whiteyun-brand-icons/` 不随仓库分发，社交分享图可改用本仓库 `/assets/whiteyun-gray-cloud-512-v1.png`。
6. 确认 `/private/config.php`、`/private/ranking.sqlite`、`/stats.json`、`/.git/config` 均无法从公网读取，再启用服务。不要把 PHP 内置开发服务器直接暴露到公网。

仅静态托管时，下载测试和浏览器本地账本可使用；PHP 登录、服务端排行、管理和同源出口检测不可用。HTTPS 对 Service Worker、部分亮屏能力及安全登录很重要。

### 可选管理后台

后台路径为 `/admin/`，不依赖 QQ 登录。先创建空 MySQL 数据库及仅有该数据库权限的用户，然后填写配置中的 `admin_mysql`。通过服务器终端初始化第一个管理账户：

```sh
# Bash：交互输入强密码，不把密码写进命令历史。
read -r -p 'Admin username: ' ADMIN_INIT_USER
read -r -s -p 'Admin password: ' ADMIN_INIT_PASSWORD
export ADMIN_INIT_USER ADMIN_INIT_PASSWORD
php -r 'define("NET_PANEL_INTERNAL", true); require "private/bootstrap.php"; require "private/admin.php"; if (!net_panel_admin_initialize_credential(getenv("ADMIN_INIT_USER"), getenv("ADMIN_INIT_PASSWORD"))) { fwrite(STDERR, "Initialization rejected\n"); exit(1); } echo "Admin initialized\n";'
unset ADMIN_INIT_USER ADMIN_INIT_PASSWORD
```

该服务器端函数可建立管理账户，但不会覆盖同名账户的已有密码；返回成功只表示该用户名已存在，不代表旧密码已被重置。请仅在新安装时执行上述初始化。数据库表会自动创建。已有白云生产配置未设置 `admin_mysql` 时仍沿用原有本机连接方式；新部署应显式配置。

## 安全、隐私与使用边界

- 仓库只包含源码、静态资源和配置示例；不包含生产密钥、数据库、用户统计、备份或本地协作文档。`.gitignore` 使用根目录允许清单，新增公开文件需显式加入。
- 对外公开的排行是浏览器上报后的聚合展示，不是防作弊计费系统，不应用于资金结算或奖励发放。
- 部署在 CDN/反向代理之后时，必须让可信入口覆盖真实 IP 请求头。直连部署应去除不可信的代理头，只使用连接来源地址，避免接受伪造地址。
- 网络位置查询、公共延迟探测和节点下载会向对应第三方服务发起请求；自建站点应提供适合自己的隐私说明。
- 下载会真实消耗流量，可能产生费用。仅测试自己有权使用的网络和资源，遵守节点提供者条款及限额，不要将公共文件用于无限压测、绕过限制或攻击。长期高带宽测试请使用自有或明确授权的节点。
- 本仓库从当前可公开源码建立首个提交，不包含生产站历史备份。发现问题请提交不含凭据或用户数据的最小复现。

## 目录

| 路径 | 用途 |
| --- | --- |
| `index.html` / `app.css` / `app.js` | 页面、样式与主逻辑 |
| `download-engine-worker.js` / `latency-worker.js` | 下载读流与延迟检测 |
| `auth.php` / `ranking.php` / `index.php` | 登录、排行和统计接口 |
| `private/` | 后端实现与私有配置，禁止公网访问 |
| `admin/` | 独立管理后台 |
| `assets/` | 本地依赖、图标、字体及第三方许可证 |

## 许可证与致谢

本项目新增代码采用 [MIT License](LICENSE)。复用部分保留原作者版权与许可证，以 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) 和 `assets/*-LICENSE` 为准。特别感谢 [NetworkPanel](https://github.com/ljxi/NetworkPanel) 的开源实现，以及 ECharts、Tabler、Remix Icon、NoSleep.js 等项目。开源许可不代表第三方节点提供持续下载服务的授权。

问题反馈：[wsygxb@qq.com](mailto:wsygxb@qq.com)

<details>
<summary>微信</summary>

<img src="docs/contact/wechat-feedback.jpg" width="240" alt="微信二维码">

</details>
