/* ==========================================================================
 * AWM 站点 · 全部内容配置（纯静态，不依赖服务器）
 * --------------------------------------------------------------------------
 * 改下载链接 / 群号 / 版本号 —— 只改这个文件，刷新即可。
 * ========================================================================== */
window.RS_CONFIG = {
  /* 资源相对路径前缀。独立域名或仓库根目录部署保持 "./" 即可。 */
  base: './',

  /* 载入动画：'once' | true | false */
  loader: 'once',
  loaderMinMs: 650,   // 只用来避免 loader 闪一下；首屏内容本身不再被遮住
  loaderMaxMs: 5000,

  cursorFX: true,
  countUp: true
};

/* 站点内容 */
window.RS_DATA = {
  site: {
    name: 'AWM',
    full_name: 'AWM',
    tagline: '软件下载 · 使用说明 · 售后支持',
    announcement: 'v0.2.10 已发布（参数上限解锁 + 保存修复），请前往下载中心获取最新版本。',
    author: 'AWM 团队',
    footer_note: '愿你我惺惺相惜'
  },

  version: {
    current: '0.2.10',
    date: '2026-12-09',
    size: '27.0 MB',
    platform: 'Windows 10 / 11 · x64'
  },

  /* 蓝奏云文件夹：后续新版本直接丢进这个文件夹即可，链接不用改 */
  downloads: [
    {
      id: 'awm-full',
      name: 'AWM 完整包',
      desc: '主程序与配置文件，解压即用',
      url: 'https://wwbeq.lanzoup.com/b019wdpxwh',
      pwd: '123',
      tag: '推荐',
      primary: true
    }
  ],

  game: {
    name: '游戏本体',
    desc: '官方客户端下载入口，请以官网版本为准',
    official_url: 'https://www.chaoziran.com/',
    download_url: 'https://www.chaoziran.com/'
  },

  shop: {
    name: '购卡',
    desc: '在线购买，付款后自动发货',
    url: 'https://jyy.xslnb.com/shop/WVIDXR9E'
  },

  support: {
    name: '售后与支持',
    desc: '安装、使用、续费等问题走这里',
    url: 'https://qm.qq.com/q/qfx1bO4OGI'
  },

  community: {
    qq_url: 'https://qm.qq.com/q/qfx1bO4OGI',
    qq_label: '点击加入用户群',
    qq_number: '1109329652'
  },

  /* 姊妹服务：AWM 公益站。改这里即可换入口链接/文案 */
  roomkeeper: {
    name: 'AWM 公益站',
    url: 'https://room.5151518.xyz/',
    tagline: '房号与账号服务'
  },

  faq: [
    { q: '下载后打不开 / 提示缺少文件？', a: '通常是解压不完整。请用 7-Zip 或 WinRAR 完整解压到本地目录，不要直接在压缩包里双击运行。' },
    { q: '压缩包被安全软件拦截怎么办？', a: '把整个解压目录加入白名单即可。若文件已被隔离，先从隔离区恢复，再添加白名单后重试。' },
    { q: '怎么更新到新版本？', a: '到下载中心重新下载最新完整包，覆盖到旧目录即可，配置文件会保留。' },
    { q: '卡密在哪查、怎么续费？', a: '卡密由购卡页自动发货，续费与绑定问题请带上卡密联系群内客服。' },
    { q: '支持哪些系统？', a: 'Windows 10 / 11（64 位）。macOS 与 Linux 暂不支持。' },
    { q: '遇到问题怎么反馈？', a: '优先在用户群内反馈并附上截图与版本号，处理更快。' }
  ]
};
