// Sub-Store「文件管理」独立脚本：按本仓库 main 分支 Full 模板生成 OpenWrt Nikki（Mihomo）路由版 YAML。
// 适用场景：Nikki 主路由，日常纯 IPv4，Nikki 以 TCP Redirect + UDP TProxy 接管透明代理，TUN 关闭。
//
// 隐私边界（脚本本身不含任何订阅地址、节点域名映射、密钥或 Gist 信息）：
// - 节点来源与节点映射只从 Sub-Store 文件「原始内容」或私有链接参数读取。
// - 推荐在私有 Sub-Store 本地文件的「原始内容」中填写：
//     override-expr:            # 字符串数组，按顺序合并到各 proxy-provider 的 override.override-expr
//       - '(select(.server == "old.invalid") | .server) = "new.invalid"'
//     proxy-providers:          # 节点来源；path 必须位于 ./providers/proxy/ 下
//       DemoProvider:
//         type: http
//         url: http://192.0.2.10:3001/download/Demo
//         path: ./providers/proxy/DemoProvider.yaml
//         proxy: DIRECT
//         health-check: { enable: true, url: 'https://www.gstatic.com/generate_204', interval: 300 }
//         override: { udp: true }
//   （以上均为虚构示例，请勿照抄真实地址。）
// - 也可在文件「原始内容」直接填写 `proxies: [...]`，或通过文件链接参数提供
//   `#provider_url=<URL 编码后的订阅地址>&provider_name=DemoProvider`（可选 provider_interval/ua/proxy）。
// - 未提供任何节点来源时脚本会报错并返回 502，不输出空壳 YAML；未提供 `override-expr` 时保持节点原值，
//   不会自动改写节点服务器域名（需要映射时请显式填写，`override-expr: []` 表示显式关闭）。
//
// Nikki 接管范围：本脚本不写 port/socks-port/allow-lan/external-controller 等由 Nikki 混入注入的字段；
// 只保留透明的入口端口默认值（redir-port 7891、tproxy-port 7892）、tun.enable=false、dns.listen=0.0.0.0:1053。
// 请在 Nikki 侧同步：TCP Redirect + UDP TProxy、TUN 关闭、IPv4 代理与 DNS 劫持、DNS IPv6 关闭、
// DNS Direct Nameserver Follow Policy 设为 Enable、不开启任何“覆盖 DNS/Fake-IP 过滤/嗅探/Provider”选项，
// 且不要让 dnsmasq 把上游指向 Mihomo 的 1053 端口（避免 DNS 回环）。

const INI_URL =
  'https://raw.githubusercontent.com/delta-henry/Custom_OpenClash_Rules/refs/heads/main/cfg/Custom_Clash_Full.ini';

const RULE_PROVIDER_DIR = './providers/rule';
const PROXY_PROVIDER_DIR = './providers/proxy';

// 中国大陆域名规则集：与 OpenClash「绕过中国大陆」同源的 geosite cn.mrs，
// 这里作为普通 Mihomo http rule-provider 注册在 Nikki 规则缓存目录，不依赖 OpenClash 插件。
const CN_DOMAIN_RULE_SET_NAME = 'nikki-cn-domain';
const CN_DOMAIN_RULE_SET_REAL_IP = 'RULE-SET,' + CN_DOMAIN_RULE_SET_NAME + ',real-ip';
const CN_DOMAIN_RULE_PROVIDER = {
  type: 'http',
  behavior: 'domain',
  format: 'mrs',
  url: 'https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/cn.mrs',
  path: RULE_PROVIDER_DIR + '/' + CN_DOMAIN_RULE_SET_NAME + '.mrs',
  interval: 43200,
};

// rule 模式下通配符过滤项无法用 DOMAIN-SUFFIX 等价表达，原样放入 inline domain provider 由 Mihomo 按域名 trie 匹配。
const FAKE_IP_FILTER_WILDCARD_PROVIDER_NAME = 'nikki-fake-ip-filter-wildcard';
const FAKE_IP_FILTER_WILDCARD_PROVIDER = {
  type: 'inline',
  behavior: 'domain',
  payload: [
    '*.invalid',
    '*.localhost',
    '*.test',
    'stun.*.*',
    'stun.*.*.*',
    '*.example',
    'time.*.com',
    'time.*.gov',
    'time.*.apple.com',
    'time1.*.com',
    'time2.*.com',
    'time3.*.com',
    'time4.*.com',
    'time5.*.com',
    'time6.*.com',
    'time7.*.com',
    'ntp.*.com',
    'ntp1.*.com',
    'ntp2.*.com',
    'ntp3.*.com',
    'ntp4.*.com',
    'ntp5.*.com',
    'ntp6.*.com',
    'ntp7.*.com',
    '*.*.*.srv.nintendo.net',
    '*.*.stun.playstation.net',
    'xbox.*.*.microsoft.com',
    '*.*.xboxlive.com',
    '*.ipv6.microsoft.com',
    'teredo.*.*.*',
    'teredo.*.*',
  ],
};

const TS_NET_REAL_IP_RULE = 'DOMAIN-SUFFIX,ts.net,real-ip';
const FAKE_IP_MATCH_RULE = 'MATCH,fake-ip';

const BASE_CONFIG = {
  mode: 'rule',
  ipv6: false,
  profile: {
    'store-selected': true,
    'store-fake-ip': true,
  },
  // 嗅探用于真实 IP 连接恢复域名；skip-domain 保留 Tailscale MagicDNS、Apple 推送与米家兼容。
  sniffer: {
    enable: true,
    'force-dns-mapping': true,
    'parse-pure-ip': true,
    'override-destination': false,
    sniff: {
      HTTP: {
        ports: ['80', '8080-8880'],
      },
      TLS: {
        ports: ['443', '8443'],
      },
      QUIC: {
        ports: ['443', '8443'],
      },
    },
    'skip-domain': ['Mijia Cloud', '+.push.apple.com', '+.ts.net'],
  },
  // 路由与防火墙由 Nikki 接管：TUN 关闭，默认入口端口与 Nikki 默认值一致，可由 Nikki 混入覆盖。
  tun: {
    enable: false,
  },
  'redir-port': 7891,
  'tproxy-port': 7892,
  dns: {
    enable: true,
    listen: '0.0.0.0:1053',
    ipv6: false,
    'enhanced-mode': 'fake-ip',
    'fake-ip-range': '28.0.0.1/16',
    'use-hosts': true,
    'use-system-hosts': true,
    'respect-rules': false,
    'default-nameserver': ['223.5.5.5', '119.29.29.29'],
    'proxy-server-nameserver': [
      'https://dns.alidns.com/dns-query',
      'https://dns.pub/dns-query',
      'tls://223.5.5.5',
      'tls://119.29.29.29',
    ],
    'direct-nameserver': [
      'https://dns.alidns.com/dns-query',
      'https://dns.pub/dns-query',
      'system',
    ],
    'direct-nameserver-follow-policy': true,
    nameserver: [
      'tls://119.29.29.29',
      'tls://223.5.5.5',
      'https://dns.pub/dns-query',
      'https://dns.alidns.com/dns-query',
    ],
    // 本地域名、私网域名与 Tailscale MagicDNS 交给系统解析（路由器 dnsmasq），避免误走 Fake-IP 或代理 DNS。
    'nameserver-policy': {
      'geosite:private': 'system',
      '+.lan': 'system',
      '+.local': 'system',
      '+.localdomain': 'system',
      '+.home.arpa': 'system',
      '+.arpa': 'system',
      '+.ts.net': 'system',
    },
    // 过滤规则按顺序匹配：指定走代理的国内域名优先返回 Fake-IP，再让大陆域名集返回真实 IP。
    // 不设置 dns.filter-rr 或 hosts 过滤，HTTPS（type 65）记录按 Mihomo 默认处理并保留。
    'fake-ip-filter-mode': 'rule',
    'fake-ip-filter': [
      // 模板中走代理策略组的国内域名：必须优先 Fake-IP，避免真实 IP 连接丢失域名后落回直连。
      'DOMAIN-SUFFIX,googleapis.cn,fake-ip',
      'GEOSITE,google-cn,fake-ip',
      'DOMAIN-SUFFIX,google.cn,fake-ip',
      'DOMAIN-SUFFIX,gstatic.cn,fake-ip',
      'DOMAIN-SUFFIX,g.cn,fake-ip',
      'DOMAIN-SUFFIX,bing.com,fake-ip',
      'DOMAIN-SUFFIX,zoom.com.cn,fake-ip',
      'DOMAIN-SUFFIX,apple.com.cn,fake-ip',
      'DOMAIN-SUFFIX,icloud.com.cn,fake-ip',
      'DOMAIN-SUFFIX,browserleaks.com,fake-ip',
      'DOMAIN-SUFFIX,whoami.akamai.net,fake-ip',
      'DOMAIN-SUFFIX,whatismyip.akamai.com,fake-ip',
      // 中国大陆域名规则集：返回真实 IP，与“国内 IP 不全局绕过”配合，由规则决定直连还是代理。
      CN_DOMAIN_RULE_SET_REAL_IP,
      // 本地与系统连通性域名。
      'DOMAIN-SUFFIX,lan,real-ip',
      'DOMAIN-SUFFIX,localdomain,real-ip',
      'DOMAIN-SUFFIX,local,real-ip',
      'DOMAIN-SUFFIX,home.arpa,real-ip',
      TS_NET_REAL_IP_RULE,
      'DOMAIN-SUFFIX,msftncsi.com,real-ip',
      'DOMAIN-SUFFIX,msftconnecttest.com,real-ip',
      'DOMAIN-SUFFIX,pool.ntp.org,real-ip',
      'DOMAIN,captive.apple.com,real-ip',
      'DOMAIN,time.apple.com,real-ip',
      'DOMAIN,swscan.apple.com,real-ip',
      'DOMAIN,mesu.apple.com,real-ip',
      'DOMAIN,api-jooxtt.sanook.com,real-ip',
      'DOMAIN-SUFFIX,wargaming.net,real-ip',
      'DOMAIN,speedtest.cros.wr.pvp.net,real-ip',
      'DOMAIN-SUFFIX,jjvip8.com,real-ip',
      // 通配符项交给 inline domain provider。
      'RULE-SET,' + FAKE_IP_FILTER_WILDCARD_PROVIDER_NAME + ',real-ip',
      FAKE_IP_MATCH_RULE,
    ],
  },
};

// 置于所有模板规则之前的规则。
const PREPENDED_RULES = [
  // 禁用国外 QUIC 流量
  'AND,((GEOSITE,geolocation-!cn),(DST-PORT,443),(NETWORK,UDP)),REJECT',
];

const INLINE_RULE_TYPES = [
  'GEOSITE',
  'GEOIP',
  'DOMAIN',
  'DOMAIN-SUFFIX',
  'DOMAIN-KEYWORD',
  'IP-CIDR',
  'IP-CIDR6',
  'DST-PORT',
  'SRC-PORT',
  'NETWORK',
  'PROCESS-NAME',
  'PROCESS-PATH',
];

const RESERVED_TARGETS = new Set(['DIRECT', 'REJECT', 'REJECT-DROP', 'PASS']);

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function requireCondition(condition, message) {
  if (!condition) throw new Error(message);
}

function loadYaml(text) {
  if (typeof ProxyUtils !== 'undefined' && ProxyUtils && ProxyUtils.yaml) {
    if (typeof ProxyUtils.yaml.safeLoad === 'function') return ProxyUtils.yaml.safeLoad(text);
    if (typeof ProxyUtils.yaml.load === 'function') return ProxyUtils.yaml.load(text);
  }
  return JSON.parse(text);
}

function dumpYaml(value) {
  requireCondition(
    typeof ProxyUtils !== 'undefined' && ProxyUtils && ProxyUtils.yaml,
    '当前运行环境缺少 ProxyUtils.yaml'
  );
  if (typeof ProxyUtils.yaml.dump === 'function') return ProxyUtils.yaml.dump(value);
  if (typeof ProxyUtils.yaml.safeDump === 'function') return ProxyUtils.yaml.safeDump(value);
  throw new Error('ProxyUtils.yaml 不支持 dump 或 safeDump');
}

function getParam(args, options, keys) {
  for (const source of [args, options]) {
    if (!isPlainObject(source)) continue;
    for (const key of keys) {
      if (key === '_req' || key === '_res') continue;
      const raw = source[key];
      if (raw === undefined || raw === null) continue;
      const text = String(raw).trim();
      if (!text) continue;
      if (/^https?%3A%2F%2F/i.test(text)) {
        try {
          return decodeURIComponent(text);
        } catch (_) {
          return text;
        }
      }
      return text;
    }
  }
  return '';
}

function parseBoolean(value, defaultValue) {
  if (value === undefined || value === null || value === '') return defaultValue;
  if (typeof value === 'boolean') return value;
  const normalized = String(value).trim().toLowerCase();
  if (['1', 'true', 'yes', 'on'].includes(normalized)) return true;
  if (['0', 'false', 'no', 'off'].includes(normalized)) return false;
  return defaultValue;
}

function parseRawContent(rawContent) {
  if (typeof rawContent !== 'string' || !rawContent.trim()) return {};
  const parsed = loadYaml(rawContent);
  if (parsed === undefined || parsed === null) return {};
  requireCondition(
    isPlainObject(parsed),
    '本地文件内容必须为空或 YAML/JSON 对象（例如 {}、proxy-providers、proxies、override-expr）'
  );
  for (const key of Object.keys(parsed)) {
    requireCondition(
      ['proxy-providers', 'proxies', 'override-expr'].includes(key),
      '本地文件内容包含不支持的顶层字段: ' + key
    );
  }
  return parsed;
}

function dedupeStrings(items) {
  const seen = new Set();
  const result = [];
  for (const item of items) {
    if (!seen.has(item)) {
      seen.add(item);
      result.push(item);
    }
  }
  return result;
}

function normalizeOverrideExprList(rawValue, fieldName) {
  if (rawValue === undefined || rawValue === null) return [];
  requireCondition(Array.isArray(rawValue), fieldName + ' 必须为字符串数组');
  const normalized = [];
  for (const item of rawValue) {
    requireCondition(
      typeof item === 'string' && item.trim().length > 0,
      fieldName + ' 中的每项必须为非空字符串'
    );
    normalized.push(item.trim());
  }
  return dedupeStrings(normalized);
}

function resolveGlobalOverrideExprs(rawDoc) {
  if (!Object.prototype.hasOwnProperty.call(rawDoc, 'override-expr')) return [];
  const rawValue = rawDoc['override-expr'];
  requireCondition(
    Array.isArray(rawValue),
    'override-expr 必须为字符串数组（显式关闭请填 []）'
  );
  return normalizeOverrideExprList(rawValue, 'override-expr');
}

function safeName(name) {
  return String(name).replace(/[^A-Za-z0-9._-]/g, '_') || 'Provider';
}

function uniqueProviderName(proxyProviders, baseName) {
  if (!Object.prototype.hasOwnProperty.call(proxyProviders, baseName)) return baseName;
  let suffix = 1;
  while (Object.prototype.hasOwnProperty.call(proxyProviders, baseName + '_' + suffix)) {
    suffix += 1;
  }
  return baseName + '_' + suffix;
}

function validateProxyProviderPath(path, name) {
  requireCondition(
    typeof path === 'string' &&
      /^\.\/providers\/proxy\/[A-Za-z0-9._-]+\.ya?ml$/.test(path) &&
      !path.includes('..'),
    'proxy-providers.' + name + '.path 必须为 ./providers/proxy/<文件名>.yaml（Nikki 缓存目录，不能越界）'
  );
}

function normalizeProxyProviders(proxyProviders) {
  const normalized = {};
  const usedPaths = new Set();
  for (const [name, config] of Object.entries(proxyProviders)) {
    requireCondition(
      typeof name === 'string' && name.trim().length > 0,
      'proxy-providers 的键必须为非空名称'
    );
    requireCondition(isPlainObject(config), 'proxy-providers.' + name + ' 必须为对象');
    const type = config.type;
    requireCondition(
      ['http', 'file', 'inline'].includes(type),
      'proxy-providers.' + name + '.type 仅支持 http、file 或 inline'
    );
    if (type === 'http') {
      requireCondition(
        typeof config.url === 'string' && /^https?:\/\//i.test(config.url),
        'proxy-providers.' + name + '.url 必须以 http:// 或 https:// 开头'
      );
      if (config.interval !== undefined && config.interval !== null) {
        requireCondition(
          Number.isFinite(Number(config.interval)) && Number(config.interval) > 0,
          'proxy-providers.' + name + '.interval 必须为正数'
        );
      }
      if (!config.path) {
        config.path = PROXY_PROVIDER_DIR + '/' + safeName(name) + '.yaml';
      }
      validateProxyProviderPath(config.path, name);
      requireCondition(
        !usedPaths.has(config.path),
        'proxy-providers 的 path 不能重复: ' + config.path
      );
      usedPaths.add(config.path);
    } else if (type === 'file') {
      requireCondition(
        typeof config.path === 'string' && config.path.trim().length > 0,
        'proxy-providers.' + name + '.path 必须为非空路径'
      );
      requireCondition(
        !config.path.includes('..') && !config.path.startsWith('/'),
        'proxy-providers.' + name + '.path 不允许绝对路径或 .. 越界'
      );
    } else if (type === 'inline') {
      requireCondition(Array.isArray(config.payload), 'proxy-providers.' + name + '.payload 必须为数组');
    }
    normalized[name] = config;
  }
  return normalized;
}

function applyGlobalOverrideExpr(providerConfig, providerName, globalOverrideExprs) {
  requireCondition(
    isPlainObject(providerConfig),
    'proxy-providers.' + providerName + ' 必须为对象'
  );
  if (providerConfig.override !== undefined && providerConfig.override !== null) {
    requireCondition(
      isPlainObject(providerConfig.override),
      'proxy-providers.' + providerName + '.override 必须为对象'
    );
  }
  const existingOverride = isPlainObject(providerConfig.override)
    ? clone(providerConfig.override)
    : null;
  const hasProviderOverrideExpr = Boolean(
    existingOverride && Object.prototype.hasOwnProperty.call(existingOverride, 'override-expr')
  );
  if (hasProviderOverrideExpr) {
    requireCondition(
      Array.isArray(existingOverride['override-expr']),
      'proxy-providers.' + providerName + '.override.override-expr 必须为字符串数组'
    );
    const providerExprs = normalizeOverrideExprList(
      existingOverride['override-expr'],
      'proxy-providers.' + providerName + '.override.override-expr'
    );
    if (providerExprs.length === 0) {
      delete existingOverride['override-expr'];
      providerConfig.override = existingOverride;
      return;
    }
    providerConfig.override = {
      ...existingOverride,
      'override-expr': dedupeStrings([...globalOverrideExprs, ...providerExprs]),
    };
    return;
  }
  if (globalOverrideExprs.length > 0) {
    providerConfig.override = {
      ...(existingOverride || {}),
      'override-expr': [...globalOverrideExprs],
    };
  } else if (existingOverride) {
    providerConfig.override = existingOverride;
  }
}

async function resolveNodeSources(rawDoc, args, options) {
  const globalOverrideExprs = resolveGlobalOverrideExprs(rawDoc);
  if (rawDoc['proxy-providers'] !== undefined && rawDoc['proxy-providers'] !== null) {
    requireCondition(
      isPlainObject(rawDoc['proxy-providers']),
      'proxy-providers 必须为对象'
    );
  }
  if (rawDoc.proxies !== undefined && rawDoc.proxies !== null) {
    requireCondition(Array.isArray(rawDoc.proxies), 'proxies 必须为数组');
  }

  const proxyProviders = isPlainObject(rawDoc['proxy-providers'])
    ? clone(rawDoc['proxy-providers'])
    : {};
  const proxies = Array.isArray(rawDoc.proxies) ? clone(rawDoc.proxies) : [];

  const providerUrl = getParam(args, options, ['provider_url', 'providerUrl', 'sub_url', 'subUrl']);
  if (providerUrl) {
    requireCondition(
      /^https?:\/\//i.test(providerUrl),
      'provider_url 必须以 http:// 或 https:// 开头'
    );
    const providerName =
      getParam(args, options, ['provider_name', 'providerName']) || 'SubStoreProvider';
    requireCondition(
      !Object.prototype.hasOwnProperty.call(proxyProviders, providerName),
      'provider_name 不能与私有内容中的 proxy-providers 重名: ' + providerName
    );
    const intervalText = getParam(args, options, ['provider_interval', 'providerInterval']);
    const interval = intervalText ? Number(intervalText) : 3600;
    requireCondition(Number.isFinite(interval) && interval > 0, 'provider_interval 必须为正数');
    const providerUa = getParam(args, options, ['provider_ua', 'providerUa']) || 'clash.meta';
    const providerProxy = getParam(args, options, ['provider_proxy', 'providerProxy']) || 'DIRECT';
    proxyProviders[providerName] = {
      type: 'http',
      url: providerUrl,
      interval,
      proxy: providerProxy,
      path: PROXY_PROVIDER_DIR + '/' + safeName(providerName) + '.yaml',
      header: { 'User-Agent': [providerUa] },
      'health-check': {
        enable: true,
        url: 'https://www.gstatic.com/generate_204',
        interval: 300,
      },
      override: { udp: true },
    };
  }

  for (const [name, config] of Object.entries(proxyProviders)) {
    requireCondition(isPlainObject(config), 'proxy-providers.' + name + ' 必须为对象');
  }
  const normalizedProviders = normalizeProxyProviders(proxyProviders);
  for (const [providerName, providerConfig] of Object.entries(normalizedProviders)) {
    applyGlobalOverrideExpr(providerConfig, providerName, globalOverrideExprs);
  }

  let sourceName = getParam(args, options, ['source_name', 'sourceName']);
  let sourceType = (getParam(args, options, ['source_type', 'sourceType']) || '').toLowerCase();
  if (sourceName) {
    if (!sourceType) sourceType = 'subscription';
    requireCondition(
      ['subscription', 'collection'].includes(sourceType),
      'source_type 仅支持 subscription 或 collection: ' + sourceType
    );
    requireCondition(
      typeof produceArtifact === 'function',
      '当前 Sub-Store 环境不支持 produceArtifact，请改用私有 proxy-providers、proxies 或 provider_url'
    );
    const includeUnsupportedProxy = parseBoolean(
      getParam(args, options, ['include_unsupported_proxy', 'includeUnsupportedProxy']),
      false
    );
    const producedProxies = await produceArtifact({
      type: sourceType,
      name: sourceName,
      platform: 'ClashMeta',
      produceType: 'internal',
      produceOpts: {
        'delete-underscore-fields': true,
        'include-unsupported-proxy': includeUnsupportedProxy,
      },
    });
    requireCondition(
      Array.isArray(producedProxies) && producedProxies.length > 0,
      'produceArtifact 未返回有效节点: ' + sourceType + '/' + sourceName
    );
    proxies.push(...producedProxies);
  }

  // 存在全局映射时把内联节点封装为原生 inline provider，由 Mihomo 执行 override-expr 并按策略组筛选。
  if (proxies.length > 0 && globalOverrideExprs.length > 0) {
    const inlineName = uniqueProviderName(normalizedProviders, 'InlineProxies');
    normalizedProviders[inlineName] = {
      type: 'inline',
      payload: clone(proxies),
      override: { 'override-expr': [...globalOverrideExprs] },
    };
    proxies.length = 0;
  }

  requireCondition(
    Object.keys(normalizedProviders).length > 0 || proxies.length > 0,
    '未配置节点来源：请在私有文件内容填写 proxy-providers 或 proxies，或使用 provider_url / source_name 参数'
  );

  return { proxyProviders: normalizedProviders, proxies, globalOverrideExprs };
}

// 收集脚本可见的节点（顶层 proxies 与 inline provider）；http/file provider 的节点由 Mihomo 运行时下载，此处不可知。
function collectVisibleNodes(config) {
  const nodes = Array.isArray(config.proxies) ? [...config.proxies] : [];
  for (const provider of Object.values(config['proxy-providers'] || {})) {
    if (provider.type === 'inline' && Array.isArray(provider.payload)) nodes.push(...provider.payload);
  }
  return nodes.filter(isPlainObject);
}

// 与 OpenClash「绕过服务器地址」配套：节点域名返回真实 IP，路由器防火墙才能按 IP 放行终端自带代理的节点连接；
// Reality 节点借用的 SNI 不参与嗅探改写，避免未放行时把节点连接改到借用的网站。
function applyNodeBypass(config) {
  const nodes = collectVisibleNodes(config);
  const normalizeHost = (value) =>
    typeof value === 'string' ? value.trim().toLowerCase().replace(/\.$/, '') : '';
  const isDomain = (host) =>
    /^[a-z0-9_-]+(\.[a-z0-9_-]+)+$/.test(host) && !/^\d+(\.\d+){3}$/.test(host);

  const servers = dedupeStrings(nodes.map((node) => normalizeHost(node.server)).filter(isDomain));
  if (servers.length > 0) {
    config.dns['fake-ip-filter'] = [
      ...servers.map((server) => 'DOMAIN,' + server + ',real-ip'),
      ...config.dns['fake-ip-filter'],
    ];
  }

  const borrowedSnis = nodes
    .filter((node) => isPlainObject(node['reality-opts']))
    .map((node) => normalizeHost(node.servername || node.sni))
    .filter(isDomain);
  config.sniffer['skip-domain'] = dedupeStrings([...config.sniffer['skip-domain'], ...borrowedSnis]);
}

function compileIni(text, nodeSources) {
  const config = clone(BASE_CONFIG);
  const providers = Object.keys(nodeSources.proxyProviders || {});
  const hasInlineProxies = Array.isArray(nodeSources.proxies) && nodeSources.proxies.length > 0;

  if (hasInlineProxies) config.proxies = clone(nodeSources.proxies);
  if (providers.length > 0) config['proxy-providers'] = clone(nodeSources.proxyProviders);
  applyNodeBypass(config);

  const groups = [];
  const rules = [];
  const ruleProviders = {};
  let section = '';
  let generatorEnabled = true;

  for (const raw of text.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith(';') || line.startsWith('#')) continue;
    if (/^\[.*\]$/.test(line)) {
      section = line.slice(1, -1).toLowerCase();
      continue;
    }
    if (section !== 'custom') continue;
    const equals = line.indexOf('=');
    if (equals < 0) continue;
    const key = line.slice(0, equals).trim();
    const value = line.slice(equals + 1).trim();

    if (key === 'enable_rule_generator') generatorEnabled = value !== 'false';

    if (key === 'custom_proxy_group') {
      const [name, type, ...items] = value.split('`');
      requireCondition(
        name && ['select', 'url-test', 'fallback', 'load-balance'].includes(type),
        '不支持的代理组: ' + value
      );
      const group = { name, type };
      let options = items;
      if (type !== 'select') {
        requireCondition(items.length >= 3, '自动组缺少测速 URL 或间隔: ' + name);
        const interval = items[items.length - 1].split(',');
        group.url = items[items.length - 2];
        group.interval = Number(interval[0]);
        requireCondition(/^https?:\/\//.test(group.url) && group.interval > 0, '自动组参数无效: ' + name);
        if (interval[1]) group.timeout = Number(interval[1]);
        if (interval[2] && type === 'url-test') group.tolerance = Number(interval[2]);
        options = items.slice(0, -2);
      }
      const references = options.filter((item) => item.startsWith('[]')).map((item) => item.slice(2));
      const filters = options.filter((item) => !item.startsWith('[]'));
      requireCondition(filters.length <= 1, '每组仅支持一个节点筛选正则: ' + name);
      if (filters.length) {
        if (providers.length > 0) group.use = [...providers];
        if (hasInlineProxies) group['include-all-proxies'] = true;
        group.filter = filters[0].replace(/\\\\/g, '\\');
      }
      if (references.length) group.proxies = references;
      requireCondition(
        group.use || group['include-all-proxies'] || group.proxies,
        '代理组没有节点来源: ' + name
      );
      groups.push(group);
    }

    if (key === 'ruleset') {
      const comma = value.indexOf(',');
      requireCondition(comma > 0, '无效 ruleset: ' + value);
      const target = value.slice(0, comma);
      const definition = value.slice(comma + 1);
      if (definition.startsWith('[]')) {
        const parts = definition.slice(2).split(',');
        if (parts[0] === 'FINAL' || parts[0] === 'MATCH') {
          requireCondition(parts.length === 1, '无效 FINAL/MATCH: ' + definition);
          rules.push('MATCH,' + target);
        } else {
          requireCondition(
            INLINE_RULE_TYPES.includes(parts[0]) && parts.length >= 2,
            '不支持的内联规则: ' + definition
          );
          rules.push([parts[0], parts[1], target, ...parts.slice(2)].join(','));
        }
      } else {
        const match = definition.match(/^(clash-domain|clash-classic|clash-ipcidr):(https?:\/\/.+?)(?:,(\d+))?$/);
        requireCondition(match, '远程 ruleset 需使用 clash-domain/classic/ipcidr: ' + definition);
        const [, kind, url, intervalText] = match;
        const basename = url
          .split('?')[0]
          .split('/')
          .pop()
          .replace(/\.(yaml|yml|mrs|list)$/i, '');
        const name = basename.replace(/[^A-Za-z0-9_-]/g, '_');
        requireCondition(name, '无法生成规则集名称: ' + url);
        requireCondition(!ruleProviders[name], '规则集名称冲突: ' + name);
        const behavior = {
          'clash-domain': 'domain',
          'clash-classic': 'classical',
          'clash-ipcidr': 'ipcidr',
        }[kind];
        const format = /\.mrs(?:\?|$)/i.test(url) ? 'mrs' : 'yaml';
        ruleProviders[name] = {
          type: 'http',
          behavior,
          url,
          path: RULE_PROVIDER_DIR + '/' + name + '.' + format,
          interval: intervalText ? Number(intervalText) : 86400,
          format,
        };
        rules.push('RULE-SET,' + name + ',' + target);
      }
    }
  }

  requireCondition(generatorEnabled, '当前脚本要求 enable_rule_generator=true');
  requireCondition(groups.length && rules.length, 'INI 缺少代理组或规则，不输出不完整配置');

  const names = new Set(groups.map((group) => group.name));
  requireCondition(names.size === groups.length, 'INI 有重复代理组名称');
  const targets = new Set([...names, 'DIRECT', 'REJECT', 'REJECT-DROP', 'PASS']);
  for (const group of groups) {
    for (const target of group.proxies || []) {
      requireCondition(targets.has(target), '代理组引用不存在: ' + target);
    }
  }
  for (const rule of rules) {
    const parts = rule.split(',');
    const target =
      parts[parts.length - 1] === 'no-resolve' ? parts[parts.length - 2] : parts[parts.length - 1];
    requireCondition(targets.has(target), '规则引用的代理组不存在: ' + target);
  }
  requireCondition(rules[rules.length - 1].startsWith('MATCH,'), '最后一条规则必须是 FINAL/MATCH');

  // 大陆域名规则集供 fake-ip-filter 规则引用；模板若已注册同名规则集则校验兼容后复用。
  if (Object.prototype.hasOwnProperty.call(ruleProviders, CN_DOMAIN_RULE_SET_NAME)) {
    requireCondition(
      ['domain', 'classical'].includes(ruleProviders[CN_DOMAIN_RULE_SET_NAME].behavior),
      '模板已注册的规则集 ' + CN_DOMAIN_RULE_SET_NAME + ' 的 behavior 必须为 domain 或 classical'
    );
  } else {
    ruleProviders[CN_DOMAIN_RULE_SET_NAME] = clone(CN_DOMAIN_RULE_PROVIDER);
  }

  requireCondition(
    !Object.prototype.hasOwnProperty.call(ruleProviders, FAKE_IP_FILTER_WILDCARD_PROVIDER_NAME),
    '规则集名称冲突: ' + FAKE_IP_FILTER_WILDCARD_PROVIDER_NAME
  );
  ruleProviders[FAKE_IP_FILTER_WILDCARD_PROVIDER_NAME] = clone(FAKE_IP_FILTER_WILDCARD_PROVIDER);

  for (const [name, provider] of Object.entries(ruleProviders)) {
    if (provider.path !== undefined) {
      requireCondition(
        typeof provider.path === 'string' &&
          provider.path.startsWith(RULE_PROVIDER_DIR + '/') &&
          !provider.path.includes('..') &&
          /^\.\/providers\/rule\/[A-Za-z0-9._-]+$/.test(provider.path),
        '规则集路径必须位于 ' + RULE_PROVIDER_DIR + ' 且不能越界: ' + name
      );
    }
  }

  config['proxy-groups'] = groups;
  config['rule-providers'] = ruleProviders;
  config.rules = [...PREPENDED_RULES, ...rules];
  return config;
}

try {
  const args = typeof $arguments !== 'undefined' && $arguments ? $arguments : {};
  const options = typeof $options !== 'undefined' && $options ? $options : {};
  const rawContent = typeof $content === 'string' ? $content : '';
  const rawDoc = parseRawContent(rawContent);
  const nodeSources = await resolveNodeSources(rawDoc, args, options);

  // 唯一查询参数绕过转换服务的 INI 缓存；GitHub 新提交仍可能有短暂传播延迟。
  const response = await $substore.http.get({
    url: INI_URL + (INI_URL.includes('?') ? '&' : '?') + '_refresh=' + Date.now(),
    headers: { 'Cache-Control': 'no-cache' },
    timeout: 20000,
  });
  const status = Number(response.statusCode || response.status);
  requireCondition(status === 200 && typeof response.body === 'string', 'GitHub INI 下载失败: HTTP ' + status);

  const config = compileIni(response.body, nodeSources);
  $content = dumpYaml(config);
  if (typeof $options !== 'undefined' && $options) {
    $options._res = {
      headers: {
        'Content-Type': 'text/yaml; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    };
  }
} catch (error) {
  // 即使所在版本捕获脚本异常，也不要把原始 {} 当成完整 YAML 输出。
  $content = '';
  if (typeof $options !== 'undefined' && $options) $options._res = { status: 502 };
  throw error;
}
