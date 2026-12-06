# Cloudflare 运维凭据与常用操作

> 本文件是**操作手册**，不含明文密钥。
> 明文凭据：`.secrets/cloudflare.env`（已在 `.gitignore` 中忽略，**不会**进仓库）

## 1. 凭据从哪来

| 项 | 位置 |
|---|---|
| API Token（明文） | `.secrets/cloudflare.env` → `CLOUDFLARE_API_TOKEN` |
| Token 面板地址 | https://dash.cloudflare.com/profile/api-tokens |
| 账号 ID | `.secrets/cloudflare.env` → `CF_ACCOUNT_ID` |
| 各 zone ID | `.secrets/cloudflare.env` → `CF_ZONE_*` |

用法（PowerShell）：

```powershell
Get-Content .secrets/cloudflare.env | ForEach-Object {
  if ($_ -match '^([A-Z0-9_]+)=(.+)$') { Set-Item "env:$($matches[1])" $matches[2] }
}
$h = @{ Authorization = "Bearer $env:CLOUDFLARE_API_TOKEN"; "Content-Type" = "application/json" }
```

## 2. 当前权限范围（2026-12-05 实测）

| 能力 | 状态 |
|---|---|
| 读 zones / DNS 记录 | ✅ |
| 写 DNS 记录（A / AAAA / CNAME / TXT） | ✅ |
| 清缓存 `purge_cache` | ✅（参数必须是 `purge_everything`，不是 `everything`） |
| Workers Routes（读 + 写） | ✅ |
| Workers 部署 / 读脚本源码 | ❌ 返回 `204` / `405` |
| Workers 自定义域 `POST /accounts/{acc}/workers/domains` | ❌ `405 10405 Method not allowed for this authentication scheme` |
| Tunnel 读写 + 取 token | ✅ |
| Pages 项目列表 | ⚠️ 需要 `page/per_page` 参数，否则 `8000024` |

> 结论：**部署 Worker 靠 wrangler（GitHub push 后自动构建）**，API 只用于域名/DNS/路由/隧道/缓存。

## 3. 常用调用

### 列出所有 zone
```bash
curl -s -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
  "https://api.cloudflare.com/client/v4/zones?per_page=50"
```

### 加一条灰云 A 记录（直连源站，**LE 证书必须灰云**）
```bash
curl -s -X POST -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
  -H "Content-Type: application/json" \
  "https://api.cloudflare.com/client/v4/zones/$CF_ZONE_AWMYES/dns_records" \
  -d '{"type":"A","name":"room.awmyes.cc.cd","content":"38.22.92.216","ttl":60,"proxied":false}'
```

### Workers 路由（替代 custom domain，405 时的绕法）
```bash
curl -s -X POST -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
  -H "Content-Type: application/json" \
  "https://api.cloudflare.com/client/v4/zones/$CF_ZONE_AWMYES/workers/routes" \
  -d '{"pattern":"awm.awmyes.cc.cd/*","script":"awm"}'
# 还需补一条 AAAA 100:: proxied 占位记录，否则请求到不了边缘
```

### 清缓存
```bash
curl -s -X POST -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
  -H "Content-Type: application/json" \
  "https://api.cloudflare.com/client/v4/zones/$CF_ZONE_AWMYES/purge_cache" \
  -d '{"purge_everything":true}'
```

### 查 Tunnel 健康
```bash
curl -s -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
  "https://api.cloudflare.com/client/v4/accounts/$CF_ACCOUNT_ID/cfd_tunnel/$CF_TUNNEL_KEYWARDEN" \
  | jq '.result | {status, conns: (.connections|length)}'
```

## 4. 域名与站点对照（2026-12-05 迁移后）

| 用途 | 域名 | 后端 | 代理 |
|---|---|---|---|
| 官网主入口 | `awmyes.cc.cd` | Worker `awm`（Workers Route） | 橙云 |
| 官网 | `awm.awmyes.cc.cd` | 同上 | 橙云 |
| 公益站 | `room.awmyes.cc.cd` | 38.22.92.216 Caddy → 127.0.0.1:8085 | **灰云** |
| 莉莉背包 | `lily.awmyes.cc.cd` | 38.22.94.145 Caddy → 127.0.0.1:8099 | **灰云** |
| 卡密 API | `api.covc.cc.cd` 等 4 个 | Tunnel `keywarden` → 127.0.0.1:8080 | 橙云 |

## 5. 踩过的坑（别再踩）

1. **走 Caddy 自动 ACME 的域名必须 `proxied:false`（灰云）**，否则 http-01 拿不到。
2. **`.145` 有 `:443` catch-all 站点**（给 GoodMe 客户端兜底的 `CN=goodme.qzz.io` 自签）。lily 站点必须保留**显式 `tls` 文件证书**，否则证书选择权被 catch-all 抢走，浏览器报不受信。
3. **`purge_cache` 的参数是 `purge_everything`**，写 `everything` 会 `400 / code 1012`。
4. **Workers custom domain 接口不吃这种 token**（`405 10405`），用 **Workers Routes + AAAA 100:: 占位** 等价实现。
5. **免费域名上游会回收**：`dpdns.org` 那批 2026-12 整批 NXDOMAIN；`cc.cd`（DNSHE）记得**每年续期**，或去控制台升永久。

## 6. 凭据轮换

1. 面板新建 token，权限至少：`Zone:DNS:Edit`、`Zone:Cache Purge`、`Zone:Workers Routes:Edit`、`Account:Cloudflare Tunnel:Edit`
2. 更新 `.secrets/cloudflare.env` 的 `CLOUDFLARE_API_TOKEN`
3. 旧 token 在面板 Revoke

## 7. 故障复盘 2026-12-06：客户大面积「打不开」

**现象**：站长本机正常，多名客户反馈打不开官网；同期自查 DNS / 证书 / 边缘节点均正常。

**真因**（Cloudflare zone 设置，与域名和 DNS 无关）：

| 设置 | 原值 | 改后 | 影响 |
|---|---|---|---|
| `browser_check` | `on` | `off` | 浏览器完整性检查对微信内置浏览器、老旧 UA 会弹验证页并卡死 → 俗称「白屏 / 一直转圈」 |
| `security_level` | `medium` | `essentially_off` | 中等级别会对可疑请求弹 challenge，国内代理 IP 容易命中 |
| `always_use_https` | `off` | `on` | 避免 `http://` 明文被运营商插入跳转 |

改完即恢复。

**排查路径（可复用）**：

1. 先分流：客户访问 `https://<域名>/cdn-cgi/trace`
   - 出文本（`ip=… colo=…`）→ 链路正常，问题在浏览器/安全策略侧
   - 白屏/超时 → 到 CF 的线路问题
   - 403 / 1020 / `Checking your browser` → 安全策略（本次即此）
   - DNS 报错 → 解析层
2. 对比灰云直连的姊妹站（`room.` / `lily.`），区分「CF 橙云链路」与「域名/解析」问题。
3. 查 zone 设置：`GET /zones/{id}/settings`，重点看 `browser_check` / `security_level`。
4. 让客户改用**系统浏览器**再试一次，排除微信/QQ 内置浏览器的域名黑名单。

**一个必须记住的误判**：

用 `Resolve-DnsName -Type A` 或解析 `nslookup` 输出统计 A 记录时，会把应答里的 **NS glue（附加区）** 一起算进去，看起来像"多出 6 个陌生 IP"，很容易误判成 DNS 污染。

`awmyes.cc.cd` 查出来 8 个地址，其中 6 个 PTR 反查是 `alan.ns.cloudflare.com` —— 那是 CF 的权威 NS，不是污染。

正确做法：只看 `nslookup` 原始输出的 `Addresses:` 块（或 DoH JSON 的 `Answer` 数组），不要用正则从整段输出里抓 `Address:`。

**代价与取舍**：`security_level` 关到 `essentially_off` 后，若将来遇到 CC/扫描，应改用 **WAF 自定义规则**（按路径或速率）防护，不要重新打开全局挑战——那会再次误伤正常用户。

### 补充处置 2026-12-06：room / lily 从灰云改橙云

**现象**：修好 `browser_check` 后，仍有客户打开 `room.awmyes.cc.cd` 报 Android WebView 的 `CONNECTION_RESET (-101)`。

**判断**：`-101` 是 TCP 层被重置，不是 DNS、不是证书、也不是 browser_check。room/lily 当时是**灰云直连源站**（`38.22.92.216` / `38.22.94.145`），部分客户网络到这两个海外 IP 的 443 会被中途 RST。

**处置**：把两条 A 记录改成 `proxied: true`（橙云），客户端改连 Cloudflare 边缘，与官网走同一条链路。

```bash
# 只改 proxied，不动 content
PATCH /zones/{zone}/dns_records/{record_id}  {"proxied": true}
```

生效验证（**本机运营商缓存会滞后，必须以权威/公网直查为准**）：

```bash
dig +short A room.awmyes.cc.cd @alan.ns.cloudflare.com   # 应返回 104.x / 172.67.x
curl -sI https://room.awmyes.cc.cd/ | grep -i cf-ray      # 有 cf-ray 才算走 CF
```

**橙云后的三个注意点**：

1. **回源**：CF SSL 模式 `full`，源站 Caddy 证书必须有效（room 到 2027-03、lily 到 2027-03），失效会 521/526。
2. **证书续期**：Caddy / certbot 的 80 端口挑战要能穿过 CF。zone 开了 `always_use_https` 时 CF 会把 80 重定向到 443，LE 的 http-01 允许跨协议重定向，但源站 443 必须也能返回挑战内容——**续期前先 `certbot renew --dry-run` 演练一次**。
3. **真实 IP**：源站 Caddy 拿到的客户端 IP 变成 CF 的，需依赖 `CF-Connecting-IP` 头（.145 的 `:8080` 站点已经在用）。
