// Sub-Store「文件管理」独立文件脚本：为 macOS Clash Verge Rev 生成 Mihomo YAML（适配桌面 TUN 与 DNS）。
// 运行位置：Sub-Store「文件管理」-> 新建/编辑「本地」文件（内容填 {}，或填写 YAML 格式的 proxy-providers / proxies）并挂载本脚本。
// 请勿在本脚本内硬编码私人订阅链接、机场域名、Gist 信息、本机端口、控制器或物理网卡名称。
//
// 注入节点来源的三种方式（任选其一，可组合）：
// 1. 订阅参数传入 Sub-Store 组合/订阅名（推荐，适合分享脚本且无需暴露节点 URL）：
//    文件链接后附加 #source_type=collection&source_name=DemoCollection
//    或 #source_type=subscription&source_name=DemoSub
// 2. 订阅参数传入远程 proxy-provider 链接（URL 如含特殊字符需做 URL 编码）：
//    #provider_url=https%3A%2F%2Fexample.com%2Fsub.yaml&provider_name=DemoProvider
// 3. 在 Sub-Store「文件管理」该文件的内容框中直接填写包含 proxy-providers 或 proxies 的 YAML/JSON。
//
// 可选节点映射入口（仅从私有 Sub-Store 文件原始内容 $content 读取，不通过公开链接参数传入）：
// - 本脚本内置默认服务器映射 DEFAULT_OVERRIDE_EXPR（均带 select(.server == "...") 精确守卫，对无关节点零副作用），
//   默认启用；可在私有文件「原始内容」顶层通过 `override-expr` 控制：
//   1. 省略顶层 `override-expr`：自动启用内置默认映射（内联节点会自动封装为原生 `type: inline` provider `InlineProxies`）。
//   2. 填写非空数组 `override-expr: [...]`：完全替换为你的自定义表达式。
//   3. 填写空数组 `override-expr: []`：禁用内置默认映射（内联节点恢复顶层 `proxies` + `include-all-proxies: true`）。
// - 最终 YAML 绝不输出顶层 `override-expr`，而是合并写入各 provider 的 `override.override-expr` 由 Mihomo 原生执行
//   （全局在先、单 provider 在后并按完全相同字符串去重，保留 `udp`、`additional-prefix` 等已有字段；单 provider 写 `override-expr: []` 可单独豁免）。
//
// 模板来源说明：
// - 本脚本固定请求官方仓库 main 分支 Full 模板（https://raw.githubusercontent.com/hengruili2000/Custom_OpenClash_Rules/refs/heads/main/cfg/Custom_Clash_Full.ini），
//   不读取或接受任何外部传入的模板地址覆盖参数。
//
// 可选参数（通过 $arguments 或 URL 查询 $options 传入）：
// - provider_interval / provider_ua / provider_proxy: 自定义 provider_url 模式下的更新间隔、UA 与拉取策略
// - include_unsupported_proxy: 是否在 produceArtifact 中保留扩展协议节点（true/false）
//
// Clash Verge Rev 运行时接管说明：
// - 导入后请在 Clash Verge Rev 中开启「服务模式」并通过 GUI 的 TUN 开关控制开关；本脚本输出的 tun.enable 为 false。
// - Clash Verge Rev 的本地监听端口、外部控制器、全局模式与已保存的 TUN 设置页字段优先级高于配置文件。

const INI_URL =
  'https://raw.githubusercontent.com/hengruili2000/Custom_OpenClash_Rules/refs/heads/main/cfg/Custom_Clash_Full.ini';

const DEFAULT_OVERRIDE_EXPR = [
  '(select(.server == "91612bj3-b76c.aws-agent.biz") | .server) = "76996bj6-09x5.apt-agent.com"',
  '(select(.server == "b96c5sh0-fde6.aws-agent.biz") | .server) = "18233sh6-02d1.apt-agent.com"',
  '(select(.server == "fde93gz6-1y61.aws-agent.biz") | .server) = "89571gz6-06k1.apt-agent.com"',
];

const BASE_CONFIG = {
  mode: 'rule',
  profile: {
    'store-selected': true,
    'store-fake-ip': true,
  },
  tun: {
    enable: false,
    stack: 'mixed',
    'auto-route': true,
    'auto-detect-interface': true,
    'strict-route': false,
    'dns-hijack': ['any:53', 'tcp://any:53'],
    'route-exclude-address': [
      '10.0.0.0/8',
      '100.64.0.0/10',
      '127.0.0.0/8',
      '169.254.0.0/16',
      '172.16.0.0/12',
      '192.168.0.0/16',
      '224.0.0.0/4',
      '240.0.0.0/4',
      'fc00::/7',
      'fe80::/10',
      'ff00::/8',
    ],
  },
  dns: {
    enable: true,
    ipv6: true,
    'enhanced-mode': 'fake-ip',
    'fake-ip-range': '198.18.0.1/16',
    'fake-ip-range6': '2001:2::0/64',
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
    'nameserver-policy': {
      'geosite:private': 'system',
      '+.lan': 'system',
      '+.local': 'system',
      '+.localdomain': 'system',
      '+.home.arpa': 'system',
      '+.arpa': 'system',
      '+.ts.net': 'system',
    },
    'fake-ip-filter-mode': 'blacklist',
    'fake-ip-filter': [
      '+.lan',
      '+.localdomain',
      '*.invalid',
      '*.localhost',
      '*.test',
      '+.local',
      '+.home.arpa',
      '+.ts.net',
      '+.msftncsi.com',
      '+.msftconnecttest.com',
      '*.time.edu.cn',
      '*.ntp.org.cn',
      '+.pool.ntp.org',
      '+.bilivideo.com',
      '+.douyinvod.com',
      'captive.apple.com',
      'connect.rom.miui.com',
      'wifi.vivo.com.cn',
      'connectivitycheck.platform.hicloud.com',
      '+.feishu.cn',
      '+.dingtalk.com',
      '+.chat.bilibili.com',
      'stun.*.*',
      'stun.*.*.*',
      '*.example',
      'time.apple.com',
      'time.*.com',
      'time.*.gov',
      'time.*.edu.cn',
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
      'time1.cloud.tencent.com',
      'swscan.apple.com',
      'mesu.apple.com',
      'music.163.com',
      '*.music.163.com',
      '*.126.net',
      'musicapi.taihe.com',
      'music.taihe.com',
      'songsearch.kugou.com',
      'trackercdn.kugou.com',
      '*.kuwo.cn',
      'api-jooxtt.sanook.com',
      'api.joox.com',
      'y.qq.com',
      '*.y.qq.com',
      'streamoc.music.tc.qq.com',
      'mobileoc.music.tc.qq.com',
      'isure.stream.qqmusic.qq.com',
      'dl.stream.qqmusic.qq.com',
      'aqqmusic.tc.qq.com',
      'amobile.music.tc.qq.com',
      'localhost.ptlogin2.qq.com',
      '*.xiami.com',
      '*.music.migu.cn',
      'music.migu.cn',
      '+.wotgame.cn',
      '+.wggames.cn',
      '+.wowsgame.cn',
      '+.wargaming.net',
      '*.*.*.srv.nintendo.net',
      '*.*.stun.playstation.net',
      'xbox.*.*.microsoft.com',
      '*.*.xboxlive.com',
      '*.ipv6.microsoft.com',
      'teredo.*.*.*',
      'teredo.*.*',
      'speedtest.cros.wr.pvp.net',
      '+.jjvip8.com',
      'www.douyu.com',
      'activityapi.huya.com',
      'activityapi.huya.com.w.cdngslb.com',
      'www.bilibili.com',
      'api.bilibili.com',
      'a.w.bilicdn1.com',
      '+.apt-agent.com',
    ],
  },
};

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
    if (typeof ProxyUtils.yaml.safeLoad === 'function') {
      return ProxyUtils.yaml.safeLoad(text);
    }
    if (typeof ProxyUtils.yaml.load === 'function') {
      return ProxyUtils.yaml.load(text);
    }
  }
  return JSON.parse(text);
}

function dumpYaml(value) {
  requireCondition(
    typeof ProxyUtils !== 'undefined' && ProxyUtils && ProxyUtils.yaml,
    '当前运行环境缺少 ProxyUtils.yaml'
  );
  if (typeof ProxyUtils.yaml.dump === 'function') {
    return ProxyUtils.yaml.dump(value);
  }
  if (typeof ProxyUtils.yaml.safeDump === 'function') {
    return ProxyUtils.yaml.safeDump(value);
  }
  throw new Error('ProxyUtils.yaml 不支持 dump 或 safeDump');
}

function getParam(args, options, keys) {
  const sources = [args, options];
  for (const source of sources) {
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
    '本地文件内容必须为空或 YAML/JSON 对象（例如 {}、proxy-providers 或 proxies）'
  );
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

function uniqueProviderName(proxyProviders, baseName) {
  if (!Object.prototype.hasOwnProperty.call(proxyProviders, baseName)) {
    return baseName;
  }
  let suffix = 1;
  while (
    Object.prototype.hasOwnProperty.call(
      proxyProviders,
      baseName + '_' + suffix
    )
  ) {
    suffix += 1;
  }
  return baseName + '_' + suffix;
}

function resolveGlobalOverrideExprs(rawDoc) {
  if (!Object.prototype.hasOwnProperty.call(rawDoc, 'override-expr')) {
    return [...DEFAULT_OVERRIDE_EXPR];
  }
  const rawValue = rawDoc['override-expr'];
  requireCondition(
    Array.isArray(rawValue),
    'override-expr 必须为字符串数组（如需禁用内置默认映射请填 []）'
  );
  return normalizeOverrideExprList(rawValue, 'override-expr');
}

function applyGlobalOverrideExpr(
  providerConfig,
  providerName,
  globalOverrideExprs
) {
  requireCondition(
    isPlainObject(providerConfig),
    'proxy-providers.' + providerName + ' 必须为对象'
  );
  if (
    providerConfig.override !== undefined &&
    providerConfig.override !== null
  ) {
    requireCondition(
      isPlainObject(providerConfig.override),
      'proxy-providers.' + providerName + '.override 必须为对象'
    );
  }
  const existingOverride = isPlainObject(providerConfig.override)
    ? clone(providerConfig.override)
    : null;
  const hasProviderOverrideExpr = Boolean(
    existingOverride &&
      Object.prototype.hasOwnProperty.call(existingOverride, 'override-expr')
  );
  if (hasProviderOverrideExpr) {
    requireCondition(
      Array.isArray(existingOverride['override-expr']),
      'proxy-providers.' +
        providerName +
        '.override.override-expr 必须为字符串数组'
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
    const mergedExprs = dedupeStrings([
      ...globalOverrideExprs,
      ...providerExprs,
    ]);
    providerConfig.override = {
      ...existingOverride,
      'override-expr': mergedExprs,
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

async function resolveNodeSources(rawDoc, args, options, fileMeta) {
  const globalOverrideExprs = resolveGlobalOverrideExprs(rawDoc);
  if (
    rawDoc['proxy-providers'] !== undefined &&
    rawDoc['proxy-providers'] !== null
  ) {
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

  const providerUrl = getParam(args, options, [
    'provider_url',
    'providerUrl',
    'sub_url',
    'subUrl',
  ]);
  if (providerUrl) {
    requireCondition(
      /^https?:\/\//i.test(providerUrl),
      'provider_url 必须以 http:// 或 https:// 开头'
    );
    const providerName =
      getParam(args, options, ['provider_name', 'providerName']) || 'SubStore';
    const intervalText = getParam(args, options, [
      'provider_interval',
      'providerInterval',
    ]);
    const interval = intervalText ? Number(intervalText) : 3600;
    requireCondition(
      Number.isFinite(interval) && interval > 0,
      'provider_interval 必须为正数'
    );
    const providerUa =
      getParam(args, options, ['provider_ua', 'providerUa']) || 'clash.meta';
    const providerProxy =
      getParam(args, options, ['provider_proxy', 'providerProxy']) || 'DIRECT';
    const safeFileName =
      providerName.replace(/[^A-Za-z0-9._-]/g, '_') || 'SubStore';

    proxyProviders[providerName] = {
      type: 'http',
      url: providerUrl,
      interval,
      proxy: providerProxy,
      path: './providers/' + safeFileName + '.yaml',
      header: {
        'User-Agent': [providerUa],
      },
      'health-check': {
        enable: true,
        url: 'https://www.gstatic.com/generate_204',
        interval: 300,
      },
      override: {
        udp: true,
      },
    };
  }

  for (const [providerName, providerConfig] of Object.entries(proxyProviders)) {
    applyGlobalOverrideExpr(providerConfig, providerName, globalOverrideExprs);
  }

  let sourceName = getParam(args, options, ['source_name', 'sourceName']);
  let sourceType = (
    getParam(args, options, ['source_type', 'sourceType']) || ''
  ).toLowerCase();

  if (
    !sourceName &&
    Object.keys(proxyProviders).length === 0 &&
    proxies.length === 0 &&
    isPlainObject(fileMeta) &&
    typeof fileMeta.sourceName === 'string' &&
    fileMeta.sourceName.trim()
  ) {
    sourceName = fileMeta.sourceName.trim();
    if (!sourceType && typeof fileMeta.sourceType === 'string') {
      sourceType = fileMeta.sourceType.trim().toLowerCase();
    }
  }

  if (sourceName) {
    if (!sourceType) sourceType = 'subscription';
    requireCondition(
      ['subscription', 'collection'].includes(sourceType),
      'source_type 仅支持 subscription 或 collection: ' + sourceType
    );
    requireCondition(
      typeof produceArtifact === 'function',
      '当前 Sub-Store 环境不支持 produceArtifact，请改用 provider_url 或本地文件内容注入节点'
    );
    const includeUnsupportedProxy = parseBoolean(
      getParam(args, options, [
        'include_unsupported_proxy',
        'includeUnsupportedProxy',
      ]),
      Boolean(isPlainObject(fileMeta) && fileMeta.includeUnsupportedProxy)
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

  if (proxies.length > 0 && globalOverrideExprs.length > 0) {
    const inlineName = uniqueProviderName(proxyProviders, 'InlineProxies');
    proxyProviders[inlineName] = {
      type: 'inline',
      payload: clone(proxies),
      override: {
        'override-expr': [...globalOverrideExprs],
      },
    };
    proxies.length = 0;
  }

  requireCondition(
    Object.keys(proxyProviders).length > 0 || proxies.length > 0,
    '未配置节点来源：请通过 #source_name=...、#provider_url=... 或本地文件内容（proxy-providers / proxies）提供节点'
  );

  return { proxyProviders, proxies };
}

function compileIni(text, nodeSources) {
  const config = clone(BASE_CONFIG);
  const providers = Object.keys(nodeSources.proxyProviders || {});
  const hasInlineProxies =
    Array.isArray(nodeSources.proxies) && nodeSources.proxies.length > 0;

  if (hasInlineProxies) {
    config.proxies = clone(nodeSources.proxies);
  }
  if (providers.length > 0) {
    config['proxy-providers'] = clone(nodeSources.proxyProviders);
  }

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

    if (key === 'enable_rule_generator') {
      generatorEnabled = value !== 'false';
    }

    if (key === 'custom_proxy_group') {
      const [name, type, ...items] = value.split('`');
      requireCondition(
        name && ['select', 'url-test', 'fallback', 'load-balance'].includes(type),
        '不支持的代理组: ' + value
      );
      const group = { name, type };
      let options = items;
      if (type !== 'select') {
        requireCondition(
          items.length >= 3,
          '自动组缺少测速 URL 或间隔: ' + name
        );
        const interval = items[items.length - 1].split(',');
        group.url = items[items.length - 2];
        group.interval = Number(interval[0]);
        requireCondition(
          /^https?:\/\//.test(group.url) && group.interval > 0,
          '自动组参数无效: ' + name
        );
        if (interval[1]) group.timeout = Number(interval[1]);
        if (interval[2] && type === 'url-test') {
          group.tolerance = Number(interval[2]);
        }
        options = items.slice(0, -2);
      }

      const references = options
        .filter((item) => item.startsWith('[]'))
        .map((item) => item.slice(2));
      const filters = options.filter((item) => !item.startsWith('[]'));
      requireCondition(
        filters.length <= 1,
        '每组仅支持一个节点筛选正则: ' + name
      );

      if (filters.length) {
        if (providers.length > 0) group.use = [...providers];
        if (hasInlineProxies) group['include-all-proxies'] = true;
        // INI 的转义反斜杠还原一次；YAML 序列化再处理输出转义。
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
          requireCondition(
            parts.length === 1,
            '无效 FINAL/MATCH: ' + definition
          );
          rules.push('MATCH,' + target);
        } else {
          requireCondition(
            INLINE_RULE_TYPES.includes(parts[0]) && parts.length >= 2,
            '不支持的内联规则: ' + definition
          );
          rules.push([parts[0], parts[1], target, ...parts.slice(2)].join(','));
        }
      } else {
        const match = definition.match(
          /^(clash-domain|clash-classic|clash-ipcidr):(https?:\/\/.+?)(?:,(\d+))?$/
        );
        requireCondition(
          match,
          '远程 ruleset 需使用 clash-domain/classic/ipcidr: ' + definition
        );
        const [, kind, url, intervalText] = match;
        const basename = url
          .split('?')[0]
          .split('/')
          .pop()
          .replace(/\.(yaml|yml|mrs|list)$/i, '');
        const name = basename.replace(/[^A-Za-z0-9_-]/g, '_');
        requireCondition(name, '无法生成规则集名称: ' + url);
        const behavior = {
          'clash-domain': 'domain',
          'clash-classic': 'classical',
          'clash-ipcidr': 'ipcidr',
        }[kind];
        const format = /\.mrs(?:\?|$)/i.test(url) ? 'mrs' : 'yaml';
        const entry = {
          type: 'http',
          behavior,
          url,
          path: './providers/' + name + '.' + format,
          interval: intervalText ? Number(intervalText) : 86400,
          format,
        };
        requireCondition(
          !ruleProviders[name] ||
            JSON.stringify(ruleProviders[name]) === JSON.stringify(entry),
          '规则集名称冲突: ' + name
        );
        ruleProviders[name] = entry;
        rules.push('RULE-SET,' + name + ',' + target);
      }
    }
  }

  requireCondition(generatorEnabled, '当前脚本要求 enable_rule_generator=true');
  requireCondition(
    groups.length && rules.length,
    'INI 缺少代理组或规则，不输出不完整配置'
  );

  const names = new Set(groups.map((group) => group.name));
  requireCondition(names.size === groups.length, 'INI 有重复代理组名称');

  const targets = new Set([
    ...names,
    'DIRECT',
    'REJECT',
    'REJECT-DROP',
    'PASS',
  ]);
  for (const group of groups) {
    for (const target of group.proxies || []) {
      requireCondition(targets.has(target), '代理组引用不存在: ' + target);
    }
  }
  for (const rule of rules) {
    const parts = rule.split(',');
    const target =
      parts[parts.length - 1] === 'no-resolve'
        ? parts[parts.length - 2]
        : parts[parts.length - 1];
    requireCondition(targets.has(target), '规则引用的代理组不存在: ' + target);
  }
  requireCondition(
    rules[rules.length - 1].startsWith('MATCH,'),
    '最后一条规则必须是 FINAL/MATCH'
  );

  config['proxy-groups'] = groups;
  config['rule-providers'] = ruleProviders;
  config.rules = rules;
  return config;
}

try {
  const args = typeof $arguments !== 'undefined' && $arguments ? $arguments : {};
  const options = typeof $options !== 'undefined' && $options ? $options : {};
  const fileMeta = typeof $file !== 'undefined' && $file ? $file : undefined;
  const rawContent = typeof $content === 'string' ? $content : '';

  const rawDoc = parseRawContent(rawContent);
  const nodeSources = await resolveNodeSources(rawDoc, args, options, fileMeta);

  // 唯一查询参数绕过转换服务的 INI 缓存；GitHub 新提交仍可能有短暂传播延迟。
  const response = await $substore.http.get({
    url:
      INI_URL + (INI_URL.includes('?') ? '&' : '?') + '_refresh=' + Date.now(),
    headers: { 'Cache-Control': 'no-cache' },
    timeout: 20000,
  });
  const status = Number(response.statusCode || response.status);
  requireCondition(
    status === 200 && typeof response.body === 'string',
    'GitHub INI 下载失败: HTTP ' + status
  );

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
  if (typeof $options !== 'undefined' && $options) {
    $options._res = { status: 502 };
  }
  throw error;
}
