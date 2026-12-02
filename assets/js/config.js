/* ==========================================================================
 * AWM 站点 · 全部内容配置（纯静态，不依赖服务器）
 * --------------------------------------------------------------------------
 * 改下载链接 / QQ 群 / 版本号 —— 只改这个文件，刷新即可。
 * Cloudflare Pages / GitHub Pages 直接托管根目录，无需构建后端。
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
    full_name: 'AWM 超自然辅助',
    tagline: '下载 · 功能 · 社区，一站直达',
    announcement: '参数上传优化：上传时可自行选择是否设为付费',
    author: 'AWM 开发组',
    footer_note: '愿你我惺惺相惜'
  },

  version: {
    current: '0.2.5',
    date: '2026-12-02',
    size: '22.3 MB',
    platform: 'Windows 10 / 11 · x64'
  },

  /* 蓝奏云文件夹：后续新版本直接丢进这个文件夹即可，链接不用改 */
  downloads: [
    {
      id: 'awm-full',
      name: 'AWM 完整包',
      desc: '启动器 + 注入器 + 配置，解压即用',
      url: 'https://wwbeq.lanzoub.com/b019w772sd',
      pwd: '123',
      tag: '推荐',
      primary: true
    }
  ],

  game: {
    name: '超自然',
    desc: '官方客户端下载入口，请以官网版本为准',
    official_url: 'https://www.chaoziran.com/',
    download_url: 'https://www.chaoziran.com/'
  },

  shop: {
    name: '购卡',
    desc: '卡密在线购买，付款后自动发货',
    url: 'https://jyy.xslnb.com/shop/WVIDXR9E'
  },

  community: {
    qq_url: 'https://qm.qq.com/q/qfx1bO4OGI',
    qq_label: '点击链接加入群聊【二代九儿狙击】',
    qq_number: '1109329652'
  },

  /* 姊妹服务：AWM 公益站（无人房 / 稀有号牌 / 莉莉背包）。改这里即可换入口链接/文案 */
  roomkeeper: {
    name: 'AWM 公益站',
    url: 'https://room.yexinghan.dpdns.org/',
    tagline: '无人房 · 稀有房号 · 莉莉背包'
  },

  highlights: [
    { icon: '🎯', title: '自研预测', desc: '按距离分段设置弹速，拉枪更稳', url: './features.html#aimbot' },
    { icon: '🌀', title: '内存 / 静默', desc: '两种瞄准方式，独立热键随时切换', url: './features.html#aimbot' },
    { icon: '📊', title: '可调字体', desc: '字号、透明度、组间距全部可调', url: './features.html#draw' },
    { icon: '👁️', title: '视觉增强', desc: '地图除雾、广角视野、超级夜视', url: './features.html#memory' },
    { icon: '🧭', title: '传送导航', desc: '高价值阈值筛选 + 导航线粗细', url: './features.html#teleport' },
    { icon: '🙌', title: '快捷操作', desc: '一键开棺、一键发力、秒交互', url: './features.html#memory' }
  ]
};
