# SubStore_ClashVerge_macOS_TUN.js 使用说明

本目录仅公开通用的 **Sub-Store「文件管理」脚本** 与本说明文档，用于将本仓库 `main` 分支的 Full 分流模板转换为适配 **macOS Clash Verge Rev（Mihomo 内核）** 的配置 YAML。

> [!IMPORTANT]
> - **公开与隐私边界**：仅本脚本、本说明文档以及内置的 3 条 `.server` 节点域名映射表达式属于公开内容；脚本不含认证凭据，仅内置一个固定指向本机 `127.0.0.1:45150` 的 macOS TUN 独立节点 `KR-Oracle-Tsubasa-HY2`。Sub-Store 运行后生成的最终 Mihomo YAML、实际订阅链接、节点信息或认证凭据均可能包含敏感数据，**请勿提交到公开仓库或公开 Gist**。
> - **固定模板源（拒绝外部模板覆盖）**：脚本内固定请求本仓库官方 Raw 地址 `https://raw.githubusercontent.com/delta-henry/Custom_OpenClash_Rules/refs/heads/main/cfg/Custom_Clash_Full.ini`，不会读取任何外部传入的模板地址覆盖参数。
> - **验证状态与运行时接管**：本脚本已完成语法检查、Sub-Store 转换逻辑回归以及 Mihomo 离线 `-t` 与本地回环映射校验，但 **macOS 桌面 TUN 模式尚未在实机联网环境下开启验证**；运行时 `tun.enable` 及 TUN 设置状态由 **Clash Verge Rev 软件开关与设置页接管**。

---

## 一、导入步骤（Sub-Store -> macOS Clash Verge Rev）

### 1. 在 Sub-Store 创建文件并挂载脚本
在 Sub-Store 的 **「文件管理」** 中新建一个 **Mihomo / 本地文件**，脚本类型选择「脚本（Script Operator）」，粘贴 [`SubStore_ClashVerge_macOS_TUN.js`](SubStore_ClashVerge_macOS_TUN.js) 全部内容，并按以下三种方式之一提供节点来源（**三选一即可**，以下示例均为合成占位参数）：

1. **方式 A：通过链接参数引用 Sub-Store 已有组合或订阅（推荐，脚本可安全分享）**
   - 文件「原始内容」填 `{}`
   - 复制文件下载链接后，在链接末尾追加：
     - 组合：`#source_type=collection&source_name=DemoCollection`
     - 单订阅：`#source_type=subscription&source_name=DemoSub`
2. **方式 B：通过链接参数传入远程 `proxy-provider` 地址**
   - 文件「原始内容」填 `{}`
   - 对实际订阅链接做 URL 编码后追加：`#provider_url=https%3A%2F%2Fexample.com%2Fsub.yaml&provider_name=DemoProvider`
   - 可选参数：`provider_interval`（默认 `3600`）、`provider_ua`（默认 `clash.meta`）、`provider_proxy`（默认 `DIRECT`）。
3. **方式 C：直接在 Sub-Store 文件内容框填写 YAML**
   - 直接在文件「原始内容」中填写只含 `proxy-providers:` 或 `proxies:` 的 YAML（例如填入自己的 provider 定义），脚本会保留这些节点来源并合并生成完整配置。

### 2. 节点映射 `override-expr`（内置默认启用，支持替换与禁用）
本脚本已内置 3 条 `.server` 精确匹配映射（`DEFAULT_OVERRIDE_EXPR`），每条均使用 `select(.server == "...")` 精确守卫，对无关节点无副作用，因此**默认启用**：

1. **三种控制方式（写在私有 Sub-Store 文件的「原始内容」框内，不通过公开链接参数传递）**：
   - **默认启用（无需填写）**：文件「原始内容」填 `{}`（或仅填 `proxy-providers` / `proxies`）即可自动应用内置 3 条 `.server` 映射。
     - 配合 `#provider_url` 或手填 `proxy-providers`：自动写入对应 provider 的 `override.override-expr`（`#provider_url` 保留 `udp: true`）。
     - 配合 `#source_type`+`#source_name` 或手填 `proxies`：自动将内联节点封装为 Mihomo 原生 `type: inline` provider（`InlineProxies`，含 `payload` 与 `override.override-expr`），由 Mihomo 原生执行并通过 Full 策略组 `use` 收纳与筛选（需 Mihomo 支持 `type: inline` 与 `override-expr`，已在 `v1.19.33` 验证）。
   - **完全替换默认映射**：在文件「原始内容」顶层填写非空 `override-expr:` 字符串数组（以下为合成示例），将**替换**内置默认映射：
     ```yaml
     override-expr:
       - '(select(.server == "old.example.invalid") | .server) = "new.example.invalid"'
       - '(select(.name == "Raw-Alpha") | .name) = "🇭🇰 HK Mapped 01"'
     ```
   - **全局禁用默认映射**：在文件「原始内容」顶层填写 `override-expr: []` 即可关闭内置映射（`#provider_url` 仅输出 `override: { udp: true }`；内联节点恢复输出顶层 `proxies` + `include-all-proxies: true`，也适用于需要兼容不支持 `type: inline` 的旧版内核）。
2. **全局与单 provider 叠加、去重及单独豁免**：
   - 保留单 provider 上已有的全部 `override` 字段（如 `udp`、`additional-prefix`、`skip-cert-verify` 等）。
   - 顶层或默认映射与单 provider 自带 `override.override-expr` 合并时，按 **「全局/默认在前、单 provider 在后」** 顺序拼接并按完全一致字符串去重（保留首次出现），因此原 provider 已带同一映射时**不会重复执行**。
   - 若只想在某一个手填 provider 上禁用全局/默认映射，只需在该 provider 下设置 `override: { override-expr: [] }` 即可单独豁免。
   - 顶层 `override-expr` **仅作为脚本输入读取**，最终生成的 Mihomo YAML **绝不会**输出顶层 `override-expr`。
3. **隐私边界提示**：
   - 本仓库仅公开脚本自身、`README` 与内置的 3 条 `.server` 映射表达式；你自己的真实订阅地址、节点连接信息、认证凭据、自定义私有映射及生成的完整 YAML 均属于敏感数据，请只保存在自己的私有 Sub-Store 与本机 Clash Verge Rev 中。

### 3. 导入到 macOS Clash Verge Rev
1. 复制带参数（或已配好内容）的 Sub-Store 文件链接。
2. 打开 macOS **Clash Verge Rev** -> **订阅（Profiles）** -> 粘贴链接导入。
3. 确认拉取成功，且代理组与规则中已包含 Full 模板完整分组（含位于 `💰 金融服务` 之前的 `📈 券商与行情` 组与规则）。

### 4. 安装服务模式并由软件开关控制 TUN
1. 进入 Clash Verge Rev **设置** -> 确保 **服务模式（Service Mode）** 已安装并处于运行状态。
2. 在 Clash Verge Rev 界面通过 **TUN 模式** 开关控制启停（脚本输出默认 `tun.enable: false`，实际启停由软件接管）。

---

## 二、macOS 桌面端配置与 Clash Verge Rev 接管说明

### 1. 相比路由器基线的桌面适配调整
- **移除路由器与本机写死项**：除下方 `KR-Oracle-Tsubasa-HY2` 固定使用的本机 `127.0.0.1:45150` 外，不写入其他静态代理端口、外部控制器监听地址、局域网共享开关、局域网 DNS 监听端口、`dns.ipv6` 强制关闭项、物理网卡名、私人订阅 URL 或认证凭据。
- **macOS 桌面 TUN 基础配置**：
  - 内置独立本机节点 `KR-Oracle-Tsubasa-HY2`（`type: socks5`、`server: 127.0.0.1`、`port: 45150`、`udp: false`），仅追加到现有 `🚀 手动选择` 策略组末尾供手动选择；不新建策略组、不覆盖同名原节点（重名时拒绝生成）、不改变默认选择，也不加入 `url-test`/`fallback`/`load-balance` 等自动策略组或地区过滤器。仅在 `127.0.0.1:45150` 的本机 Tsubasa + HY2 Mixed 代理运行且监听正常时可用；45150 仅验证过 HTTPS，socks5 UDP 未验证，故关闭 UDP。若原始内容启用 `override-expr: []` 且节点保留在顶层 `proxies`，该本机节点会改由专用 inline provider `TsubasaLocal` 承载，且仅被 `🚀 手动选择` 的 `use` 引用，避免被 `include-all-proxies` 与过滤器误收。
  - `tun.enable: false`（由 Clash Verge Rev 软件开关在运行时接管）。
  - 保留 `stack: mixed`、`auto-route: true`、`auto-detect-interface: true`、`strict-route: false`、`dns-hijack: ['any:53', 'tcp://any:53']`，不写死 `device`（由 Mihomo 在 macOS 自动分配可用 `utun` 接口）。
  - 通过 `route-exclude-address` 排除 RFC1918 私网、CGNAT `100.64.0.0/10`、链路本地、组播网段及 IPv6 `fc00::/7`、`fe80::/10`、`ff00::/8`，降低与局域网设备、企业 VPN / Overlay 网络的路由冲突。
- **DNS 解析引导与局域网兼容**：
  - `default-nameserver` 使用纯 IPv4 地址（`223.5.5.5`、`119.29.29.29`）引导加密 DNS 域名解析。
  - `proxy-server-nameserver` 使用阿里/腾讯 DoH 与 DoT 专门解析代理节点域名，避免代理建立前的解析死锁。
  - `direct-nameserver` 配置国内加密 DNS 并以 `system` 兜底，开启 `direct-nameserver-follow-policy: true`。
  - `nameserver-policy` 将 `geosite:private`、`+.lan`、`+.local`、`+.localdomain`、`+.home.arpa`、`+.arpa`、`+.ts.net` 交由 `system` 处理；`fake-ip-filter` 保留通用系统连通性检测、NTP、多媒体与游戏过滤条目，去重并补充 `time.apple.com` 与 `+.ts.net`。
  - 配置 `dns.ipv6: true` 与 `fake-ip-range6: '2001:2::0/64'`，不默认禁用 IPv6 或引入未经请求的第三方服务依赖。

### 2. 运行时接管与 Merge 优先级
根据 Clash Verge Rev 的配置增强链路：
`订阅原文 -> 应用设置（基础设置 + TUN 开关 + DNS 覆写）-> 全局扩展配置(Merge) -> 全局扩展脚本 -> 订阅扩展配置(Merge) -> 订阅扩展脚本 -> 应用设置强制回写`
1. **`tun.enable` 由应用强制接管**：即便订阅或 Merge 中写入 `tun.enable`，链路末尾仍会被 Clash Verge Rev GUI 的 TUN 开关覆盖。
2. **控制面与已保存的 TUN 对话框字段由应用接管**：各代理端口、外部控制器、全局模式、局域网共享开关、日志级别、IPv6 总开关，以及用户在 TUN 设置弹窗中保存过的非空字段（如 `stack`、`device`、`auto-route`、`route-exclude-address`、`auto-detect-interface`、`dns-hijack`、`dns-mode`、`strict-route`、`mtu`）在末尾均以应用设置为准。
3. **DNS 覆写保护**：由于生成配置包含 `proxy-server-nameserver` 与 `nameserver-policy`，Clash Verge Rev 会识别为配置自带 DNS 策略，避免被未确认的 GUI「DNS 覆写」静默覆盖；留空 `tun.dns-mode` 以沿用 Verge Rev 的默认 `Auto` 行为（如需在特定局域网强制注册 utun DNS，可在 TUN 设置弹窗切换 `DNS 模式`）。

---

## 三、离线校验记录（未含实机 TUN 联网验证）

以下检查均使用仓库内的 `cfg/Custom_Clash_Full.ini` 与合成节点数据离线完成：
1. **JS 语法与隐私/固定源检查**：通过 Node.js ESM 语法校验；脚本 `BASE_CONFIG` 与 `README` 不含本机绝对路径、Gist 信息、私人订阅 URL、认证凭据或外部模板覆盖参数。
2. **默认映射、替换、禁用与去重回归**：使用与 Sub-Store 一致的 `ScriptOperator` 异步包装器验证（并有意传入伪造外部模板参数确认仍仅请求固定 `INI_URL`）：
   - 默认启用（省略顶层 `override-expr`）：`provider_url` 自动写入 `udp: true` 与 3 条内置 `.server` 映射；组合/订阅内联节点自动封装为原生 `type: inline` provider（`InlineProxies`）。
   - 显式禁用（顶层 `override-expr: []`）：`provider_url` 仅保留 `override: { udp: true }`；内联节点恢复输出顶层 `proxies` 与 `include-all-proxies: true`。
   - 显式替换与单独豁免：顶层非空 `override-expr` 完全替换默认映射；已有相同映射的手填 provider 按精确字符串去重、不重复输出；保留 `udp`、`additional-prefix` 等已有字段；手填 provider 写 `override-expr: []` 可单独豁免；非法格式或缺失节点来源均拒绝并返回 502。
3. **规则与代理组完整性**：输出保持 Full 模板全部 `61` 个 `proxy-groups`（含位于 `💰 金融服务` 之前的 `📈 券商与行情`）、`69` 条 `rules`（含 `Custom_Brokerage_Market` 与 `GEOSITE,ibkr` 规则，末尾为 `MATCH,🐟 漏网之鱼`）与 `14` 个 `rule-providers`。
4. **本机独立节点回归（脱敏样例）**：默认模式与 `override-expr: []` 模式均生成 `KR-Oracle-Tsubasa-HY2`（`socks5`、`127.0.0.1:45150`、`udp: false`），仅在现有 `🚀 手动选择` 组可见（默认模式为 `proxies` 末项，`override-expr: []` 模式为 `use: [TsubasaLocal]`），默认选中项保持 `🇭🇰 香港节点`；原 `VLESS`/`HY2` 示例节点保留；重复执行结果一致且引用不重复；同名原节点存在时拒绝生成；合成 `url-test`/`fallback`/`load-balance` 模板下自动组均不包含本机节点；本机 45150 无监听时离线 `-t` 与策略组加载仍正常（本机 `verge-mihomo v1.19.35` 验证）。
5. **Mihomo 离线 `-t` 与本地回环映射实测**：在隔离临时目录预置只读 geo 数据库与 4 个合成节点（3 个目标节点 + 1 个无关节点），保持 `tun.enable: false` 且无代理监听端口运行 Mihomo（`v1.19.33 darwin arm64`）：
   - 默认 `provider_url`、默认 `type: inline` 与禁用态内联配置 `-t` 均输出 `test is successful`。
   - 启动仅绑定 `127.0.0.1` 临时回环控制端口的离线验证实例（配合后置探测表达式验证真实 `.server` 改写结果）：`http` provider 与 `type: inline` provider 均确认 3 个目标节点的 `.server` 按内置表达式顺序完成精准替换、无关节点保持原样未受影响，且对应地区策略组按规则筛选收纳（未启动 TUN、未改动系统网络；**实机启用 TUN 的联网行为尚未测试**）。

---

## 四、许可与归属

- 本脚本与说明文档随本仓库采用 [CC BY-SA 4.0（Attribution-ShareAlike 4.0 International）](../../LICENCE) 许可发布。
- 分流规则与模板延续自 [`Aethersailor/Custom_OpenClash_Rules`](https://github.com/Aethersailor/Custom_OpenClash_Rules) 与本仓库 [`delta-henry/Custom_OpenClash_Rules`](https://github.com/delta-henry/Custom_OpenClash_Rules) 的 `cfg/Custom_Clash_Full.ini`。
