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
