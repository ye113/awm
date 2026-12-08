# Cloudflare 运维凭据与常用操作

> 本文件是**操作手册**，不含明文密钥。
> 明文凭据：`.secrets/cloudflare.env`（已在 `.gitignore` 中忽略，**不会**进仓库）

> ⚠️ **2026-12-08 域名已迁到一级域 `5151518.xyz`**（原因：`awmyes.cc.cd` 是免费三级域，部分地区解析不到）。
> 下文的 `awmyes.cc.cd` 示例保留作历史参考，现行映射以本表为准：
>
> | 用途 | 现域名 | 承载 |
> |---|---|---|
> | 官网主入口 | `5151518.xyz` / `www.5151518.xyz` / `awm.5151518.xyz` | Worker `awm`（Workers Route） |
> | 公益站（无人房/稀有号牌/莉莉背包） | `room.5151518.xyz` | `38.22.92.216` Caddy → 127.0.0.1:8085（灰云） |
> | 莉莉背包·公益直达 | `lily.5151518.xyz`（根 302 → /lily） | 同上 |
> | 莉莉背包·付费 | `vip.5151518.xyz` | `38.22.94.145` Caddy → 127.0.0.1:8099（灰云） |
> | 下载代理 | `dl.5151518.xyz` | Worker `lz-test` |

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

### 补充处置 2026-12-06：room / lily 曾试橙云，已回滚灰云

**现象**：修好 `browser_check` 后，有客户打开 `room.awmyes.cc.cd` 报 Android WebView 的 `CONNECTION_RESET (-101)`。

**一度改橙云**：把 room/lily 的 A 记录 `proxied` 改 true，让客户端走 CF 边缘，绕开「直连源站被 RST」。海外侧正常（`cf-ray` 有值、200）。

**实测后回滚**：国内 10 次逐一对比——两条路都通，但橙云明显更慢：

| 路径 | 成功率 | 平均耗时 |
|---|---|---|
| room 直连源站（灰云） | 10/10 | **0.28s** |
| room 经 CF（橙云） | 10/10 | 2.01s |
| lily 直连源站（灰云） | 10/10 | 0.23s |
| lily 经 CF（橙云） | 10/10 | 1.94s |

橙云慢约 7 倍，且中途还出现过 20s 超时。**结论：保持灰云直连**（这也是 HANDOFF 里"灰云/DNS only，保持直连不减速"的原设计）。

```bash
# 回滚
PATCH /zones/{zone}/dns_records/{id}  {"proxied": false}
# 验证：权威直查应回到源站 IP；响应头不应再有 cf-ray
dig +short A room.awmyes.cc.cd @alan.ns.cloudflare.com
curl -sI https://room.awmyes.cc.cd/ | grep -c cf-ray   # 0
```

**客户侧 -101 的处理**：

1. 先换网络（WiFi ↔ 移动数据）重试，多为运营商对该海外 IP 的临时 RST；
2. 还不行就让客户开 `https://room.awmyes.cc.cd/cdn-cgi/trace` 看是否根本到不了（/cdn-cgi 路径由 CF 提供，灰云下不存在 → 报错即说明是直连问题）；
3. 长期方案是给源站换国内/香港可达线路，而不是在灰云与橙云之间反复切。

**如果将来确需橙云**：注意 CF SSL `full` 要源站证书有效（2027-03 到期），且 80 端口续期要能穿过 CF（`always_use_https` 会把 80 重定向到 443，续期前务必 `certbot renew --dry-run` 演练）。

```bash
# 切橙云（如需）
PATCH /zones/{zone}/dns_records/{id}  {"proxied": true}
```
