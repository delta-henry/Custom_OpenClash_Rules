# 覆写配置

## Clash Party JavaScript 覆写

`Chunlion_OR_ClashParty.js` 用于扩展
[Chunlion_Rule-Set_DNS-Leak.yaml](https://github.com/Chunlion/Clash_Rule-Set/raw/refs/heads/main/Chunlion_Rule-Set_DNS-Leak.yaml)。

在 Clash Party 的“覆写”页面导入以下地址：

```text
https://raw.githubusercontent.com/delta-henry/Custom_OpenClash_Rules/main/overwrite/Chunlion_OR_ClashParty.js
```

该脚本会：

- 设置 Clash/Mihomo 监听端口、控制器、运行模式、日志、IPv6 和延迟参数；
- 合并设置流量嗅探、Android、Profile、Experimental 与 Fake-IP DNS 配置；
- 将 `proxy-providers.机场1.url` 设置为本机 AIO 订阅地址
  `http://127.0.0.1:38324/download/AIO`；
- 添加 `F1 TV` 策略组（继承 `Anchor_OB` 的可选策略）；
- 添加 `custom_us_proxy` 规则集并分流至 `PayPal`；
- 添加 `f1_tv` 规则集并分流至 `F1 TV`；
- 将两条规则插入 `geolocation-!cn` 之前；
- 优先继承源配置 `Anchor_CL`；新版源配置没有该锚点时回退到 `Anchor_DN`，
  保留下载间隔、大小限制和 `proxy` 设置。

源配置必须包含 `proxy-providers.机场1`、`Anchor_CL` 或 `Anchor_DN`、
`Anchor_OB`、`PayPal`、`rules` 和 `proxy-groups`。本机 `38324` 端口上的 AIO
服务必须在 Clash Party 更新订阅时可用。脚本文件必须保留 `.js` 后缀，否则
Clash Party 会将其识别为 YAML 覆写而不会执行 `main(config)`。

## OpenClash 远程覆写归档

⚠️ **注意**：本目录下的远程覆写配置文件（`Custom_Overwrite.conf` 和
`Custom_Overwrite_NoIPv6.conf`）已于 2025-12-24 归档至 `archived` 子目录，
不再维护。

### 推荐配置方式

请使用以下方式配置 OpenClash：

1. **首选方案**：按照本项目 [Wiki](https://github.com/Aethersailor/Custom_OpenClash_Rules/wiki) 中的设置方案，配合[配置模板（INI）](https://raw.githubusercontent.com/Aethersailor/Custom_OpenClash_Rules/main/cfg/Custom_Clash.ini)进行配置
2. **远程覆写**：如需使用远程覆写配置文件，推荐使用 [Giveupmoon/OpenClash_Overwrite](https://github.com/Giveupmoon/OpenClash_Overwrite)
3. **参考配置**：查看 `cfg/yaml/Custom_Clash.yaml` 作为完整的配置文件参考

归档文件可在 `archived` 目录中查看。
