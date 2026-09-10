(() => {
  'use strict';

  const TB = 1024 ** 4;
  const STORAGE = {
    total: 'networkPanel.totalBytes.v2',
    threads: 'networkPanel.threads.v2',
    selectedNode: 'networkPanel.selectedNode.v2',
    customNodes: 'networkPanel.customNodes.v2',
    history: 'networkPanel.history.v2',
    background: 'networkPanel.background.v2',
    autoRun: 'networkPanel.autoRun.v1',
    autoRetry: 'networkPanel.autoRetry.v3',
    autoFallback: 'networkPanel.autoFallback.v2',
    theme: 'networkPanel.theme.v2',
    clientId: 'networkPanel.clientId.v2',
    dailyLedger: 'networkPanel.dailyLedger.v3',
    hourlyLedger: 'networkPanel.hourlyLedger.v3',
    goalTB: 'networkPanel.goalTB.v3',
    speedLimit: 'networkPanel.speedLimit.v3',
    speedUnit: 'networkPanel.speedUnit.v1',
    firstSeen: 'networkPanel.firstSeen.v3',
    onlineSeconds: 'networkPanel.onlineSeconds.v1',
    pausedSnapshot: 'networkPanel.pausedSnapshot.v1'
  };

  // Browser-readable public files collected from giie.eu.org on 2026-08-24.
  // Keep these short-lived: most are ordinary CDN assets rather than dedicated speed-test endpoints.
  const GIIE_NODES = [
    ['01', '爱奇艺 CDN', '32 MB', 'https://app.iqiyi.com/lequ/20260707/qiyiguo_official16.7.0.apk'],
    ['02', '阿里云 CDN 视频', '22 MB', 'https://cloud.video.taobao.com/vod/ob_elzAR0USI6YAmmXUvGkOsCWV-ZbhN1JGSkbBYxoc.mp4'],
    ['03', '阿里云 CDN 图片', '264 KB', 'https://img.alicdn.com/imgextra/i4/O1CN01ayOUUU1eYvHzJ2FA4_!!6000000003884-0-tps-5760-2080.jpg'],
    ['04', '咪咕视频', '379 KB', 'https://img.cmvideo.cn/sports/uploadImages/2025/12/15/1000000013861061b14e.png'],
    ['05', '美团外卖', '26 MB', 'https://s3plus.meituan.net/v1/mss_f5ecef526b384cbaa1117230d53b4bd6/smart/%E6%96%B0%E5%B0%8F%E9%BB%84%E8%9C%82_xflyci.mp4'],
    ['06', '58 同城图片', '579 KB', 'https://img.58cdn.com.cn/git/teg-app-fe/vr-house-viewer-V5-test/static/v5.8.7/loc_sprite_60page_556_d00c8bea.png'],
    ['07', '58 同城视频', '11 MB', 'https://bhvideo008.58wos.com.cn/SaQpOnMlKSz/sydctransform/8910dd89-37cb-4c90-a3e2-69273fad633c.1763882874868.51544-1790848043.mp4'],
    ['08', '七猫中文网', '2.7 MB', 'https://cdn.qimao.com/bookimg/zww/upload/avatar/0/1690174000789916.png'],
    ['09', '金山毒霸', '1.1 MB', 'https://www.ijinshan.com/vip/vip/img/secret-clean.a9684b3.png'],
    ['10', '小红书', '732 KB', 'https://fe-static.xhscdn.com/formula-static/spectrum/public/img/display-img.5e021ab.png'],
    ['11', '鲁大师安装包', '141 MB', 'https://cdn-file-ssl-pc.ludashi.com/pc/ldsstu/premium/ludashisetup.exe'],
    ['12', '鲁大师资源', '1.3 MB', 'https://cdn-file.ludashi.com/web/lds_laboratory_new/static/media/fluent.98738dbc27a6da98028f.gif'],
    ['13', '讯飞星火', '5.0 MB', 'https://openres.xfyun.cn/xfyundoc/2025-07-13/3d97e261-2164-4d65-9a33-ec0eaeb77ff5/1752405451147/PingFangSC-Regular.woff2'],
    ['14', '斗鱼 TV', '548 KB', 'https://sta-op.douyucdn.cn/douyu-vrp-admin/2025/12/12/4c16574ed9e337ff56203126a971e1f0.jpg/cwebp'],
    ['15', '百合网', '835 KB', 'https://images10.baihe.com/login/201412/bj.jpg'],
    ['16', '探探网', '891 KB', 'https://static.tancdn.com/pe-webplatform/7GoUBNUgYZLB-C8sJFWh7Ksp.png'],
    ['17', '陌陌网', '14 MB', 'https://s.momocdn.com/s1/u/babbigjacc/momo-website/video/momoTVC-1024-new.mp4'],
    ['18', '同程旅行动图', '1.3 MB', 'https://file.40017.cn/tcweb/pc/img/index/dt-rocket-icon.gif'],
    ['19', '腾讯视频 1', '7.4 MB', 'https://gif.media.qpic.cn/mzc00200znyfa5u_415_237_1765789929765/0'],
    ['20', '腾讯视频 2', '8.1 MB', 'https://vcover-vt-pic.puui.qpic.cn/vcover_vt_pic/0/mzc00200vbafupy1766113338801/0'],
    ['21', '华为云 CDN 高速', '26 MB', 'https://res-video.hc-cdn.com/cloudbu-site/china/zh-cn/WeLink/0416/1618543170266000950.mp4'],
    ['22', '小米影像视频 1', '49 MB', 'https://cdn.cnbj1.fds.api.mi-img.com/mi-mall/e8b84f9055fc9278399f2d7367ac24d0.mp4'],
    ['23', '小米影像视频 2', '19 MB', 'https://cdn.cnbj1.fds.api.mi-img.com/mi-mall/87842e2015e55d816588da5c591d75f0.mp4'],
    ['24', '小米小爱同学', '23 MB', 'https://cdn.cnbj1.fds.api.mi-img.com/aife/ai-hyper-xiaoai-fe/build/static/media/video1.02c63230.mp4'],
    ['25', '小米产品视频', '18 MB', 'https://cdn.cnbj1.fds.api.mi-img.com/product-images/new-product-images/xiaomi-17-pro_28479/media/LofIC.mp4'],
    ['26', '夸克 / UC', '69 MB', 'https://image.uc.cn/s/uae/g/3o/broccoli/resource/202512/fe2b35d3a8a02cf4.mp4'],
    ['27', '电信邮箱', '278 KB', 'https://189mail.dlife.cn/web/webmail/jsp/189misc/client/images/bg_left.238fe8c4.png'],
    ['28', '千图网', '4.2 MB', 'https://icon.qiantucdn.com/images/assets/2025-11_q_6927ba5e1d8d8_86.png'],
    ['29', '搜狐 TV', '211 KB', 'https://photocdn.tv.sohu.com/img/20251203/vrsa_ver9971025.webp'],
    ['30', '网易游戏', '3.0 MB', 'https://g.fp.ps.netease.com/cg-image/file/69266e64c57280dc95d55a46102I2hmR07'],
    ['31', '网易云音乐', '5.5 MB', 'https://s5.music.126.net/static_public/5d2e7e0f4c302eee822efc3d_5d2e7e0f4c302eee822efc3f/27f10e613772ca9aa2cca89f35be6c17.mp4'],
    ['32', 'OPPO 手机', '4.8 MB', 'https://msecfs.opposhop.cn/video-comment/20251122/728798a09fbd0f7697e26185286313341479038639_20251122014408_720.mp4'],
    ['33', '联想电脑', '1.5 MB', 'https://p4.lefile.cn/product/adminweb/2025/04/25/B4kyiylqKwSC9xZZNhYwbk3nm-8718.jpg'],
    ['34', 'vivo 手机', '9.8 MB', 'https://wwwstatic.vivo.com.cn/vivoportal/files/resource/product/1761905418761/images/pc/appearance.webm'],
    ['35', 'WPS 365', '827 KB', 'https://qn.cache.wpscdn.cn/encs/plus/img/footer-banner.new.3b49ee8.png'],
    ['36', '天翼云盘', '4.0 MB', 'https://cloud.dlife.cn/web/main/video/fast-banner.mp4'],
    ['37', '理想汽车', '78 MB', 'https://p.ampmake.com/lilibrary/hd/863473025131367/5426f9e9-b1d2-42dc-9c1b-56b2b386c9ab.mp4'],
    ['38', '特斯拉汽车', '454 KB', 'https://digitalassets-shop.tesla.cn/image/upload/f_auto,q_auto/v1/content/dam/tesla/CAR_ACCESSORIES/MODEL_3/INTERIOR/2057184-00-A_0_2000.jpg'],
    ['39', '360 图片 1', '285 KB', 'https://se2.360simg.com/t0102fc738fc2661fdf.jpg'],
    ['40', '360 图片 2', '680 KB', 'https://p3.ssl.qhimg.com/t110b9a9301ac4f37095210fc56.png'],
    ['41', '360 图片 3', '9.4 MB', 'https://p1.ssl.qhimg.com/t110b9a930136de37ef66d49549.png'],
    ['42', '有赞 CDN', '458 KB', 'https://img01.yzcdn.cn/upload_files/2025/03/21/398a201eefaa5133b6566ce13d660117.jpg'],
    ['43', '今日头条', '20 MB', 'https://lf9-static.bytednsdoc.com/obj/eden-cn/uhbfnupkbps/video/earth_v6.mp4'],
    ['44', '拼多多', '28 MB', 'https://cd.pddpic.com/volantis-open/mobile-CI-tag/2025-12-16/3f0d9c696148843dafb0a10b27ccc0f6.apk'],
    ['45', '京东 APP', '128 MB', 'https://storage.jd.com/jdmobile/JDMALL-PC2.apk'],
    ['46', '中国移动云盘新版', '144 MB', 'https://yun.mcloud.139.com/mCloudPc/v860/mCloud-8.6.0-001.exe'],
    ['47', 'BootCDN', '2.2 MB', 'https://www.bootcdn.cn/assets/js/libraries-bootcss.min.json'],
    ['48', '中国移动视频', '38 MB', 'https://obs-wx-ysj-xnl-pro-001.obs.cidc-rp-12.joint.cmecloud.cn/public/video/20250805-101631.mp4'],
    ['49', '同程旅行图片', '2.1 MB', 'https://pavo.elongstatic.com/i/ori/nw_000f9DQc.jpg'],
    ['51', '华为云测速 1', '1.4 MB', 'https://res-static.hc-cdn.cn/cloudbu-site/china/zh-cn/welink_guanwang/20220718-153150(WeLinkPC).png'],
    ['52', '华为云测速 2', '449 KB', 'https://res-static.hc-cdn.cn/cloudbu-site/china/zh-cn/active.webp'],
    ['53', '华为云测速 3', '2.0 MB', 'https://res-video.hc-cdn.com/cloudbu-site/china/zh-cn/yunying/token/banner-pc-03.mp4'],
    ['54', '百度云 CDN 1', '4.9 MB', 'https://now.bdstatic.com/store/v2/6a045a1/easy-landing/fce7099/product/tab1_mobileeae3c5.mp4'],
    ['55', '百度云 CDN 2', '6.6 MB', 'https://now.bdstatic.com/store/v2/6a045a1/easy-landing/fce7099/product/tab1_video56dd07.mp4'],
    ['56', '百度云 CDN 3', '6.9 MB', 'https://adsmind.ugdtimg.com/ads_svp_video__0bc3duaxyaabxaaeqh5veztrwhiepqoqc7ca.f140010.mp4'],
    ['57', 'Cloudflare CDN 50MB', '48 MB', 'https://speed.cloudflare.com/__down?bytes=50000000'],
    ['58', '中国移动云盘高速 1', '118 MB', 'https://yun.mcloud.139.com/mCloudPc/v832/mCloud_Setup-001.exe'],
    ['59', '中国移动云盘高速 2', '2.4 GB', 'https://yun.mcloud.139.com/hongseyunpan/2.43G.zip'],
    ['61', '咪咕爱看', '2.5 MB', 'https://img.aikan.miguvideo.com/publish/noms/2024/04/22/1O5MNLF3AN2JL.gif'],
    ['62', '搜狐视频', '336 KB', 'https://photocdn.tv.sohu.com/img/q_mini/20260301/frag_item_1772380307925_qo.webp'],
    ['63', '橙篇 AI', '短时文件', 'https://edu-wenku.bdimg.com/v1/pc/aigc/big-square-img-1716650513807.png'],
    ['64', '芒果 TV', '2.1 MB', 'https://img.shuziwenbo.cn/static/captain/_next/static/media/443a8609f096ffb6-s.p.ttf'],
    ['65', '哔哩哔哩', '765 KB', 'https://s1.hdslb.com/bfs/static/jinkela/long/font/HarmonyOS_Regular.d.woff2'],
    ['66', '豆包 AI', '2.0 MB', 'https://lf-flow-web-cdn.doubao.com/obj/flow-doubao/doubao/chat/static/js/async/7359.ab07cdf0.js'],
    ['67', '乐视 TV 1', '1.8 MB', 'https://i0.letvimg.com/lc19_iscms/202404/18/19/28/8bd92ce0634a403bb62c79c2e17db8de.gif'],
    ['68', '乐视 TV 2', '416 KB', 'https://i3.letvimg.com/lc07_iscms/202311/21/14/57/61e544fc3e164462a3324a12d773a64e.jpg'],
    ['69', '抖音视频', '2.6 MB', 'https://lf-douyin-pc-web.douyinstatic.com/obj/douyin-pc-web/ies/douyin_web/66921.c56228db.js'],
    ['70', '猫眼演出 1', '1.7 MB', 'https://p1.pipi.cn/mediaplus/fantasy_perform_fe/e42958fc77e77e9fd1b7863810148f76001f3.png'],
    ['71', '猫眼演出 2', '1.7 MB', 'https://p1.pipi.cn/mediaplus/fantasy_perform_fe/e42958fc8b077e8dd425ce4b5a1dde0d4c360.png'],
    ['72', '虎牙直播', '773 KB', 'https://huyaimg.msstatic.com/cdnimage/upcoming/up_17682955298761_pic.jpg'],
    ['73', 'YY 直播', '1.0 MB', 'https://emyms.bs2cdn.yy.com/rubiks-material/675bad380e1bce56c2be49ec.jpg'],
    ['74', '微盟', '2.8 MB', 'https://cdn2.weimob.com/saas/@assets/saas-fe-website-web-stc/_next/static/media/banner.c6ce7a1d.png'],
    ['75', '九秀直播', '460 KB', 'https://img1.imgtx.9xiuzb.com/upload/idcard/2026/01/26/107576832162920ihopyd5itp.jpg'],
    ['76', '企鹅直播', '270 KB', 'https://upstatic.qiecdn.com/upload/homeset/202201241426092718.png'],
    ['77', '战旗直播', '984 KB', 'https://img3.zhanqi.tv/uploads/2019/01/b0c82-2019011417081900437.png']
  ].map(([sourceId, name, size, url]) => ({
    id: `giie-${sourceId}`,
    name,
    line: 'giie.eu.org · 短时',
    group: '咕噜测速',
    region: '来源站聚合',
    size,
    usage: 'short',
    url
  }));

  const BUILTIN_NODES = [
    {
      id: 'smart-auto',
      name: '智能高速',
      line: '按地区多源分流',
      group: '高速推荐',
      region: '自动选择',
      size: '多节点持续',
      usage: 'long',
      url: 'https://cachefly.cachefly.net/100mb.test',
      profiles: {
        mainland: [
          'https://desk.ctyun.cn:8999/desktop-prod/software/windows_tob_client/15/64/202030001/CtyunClouddeskUniversal_2.3.0_202030001_x86_20240327104015_Setup.exe',
          'https://hkg.download.datapacket.com/100mb.bin',
          'https://cachefly.cachefly.net/100mb.test',
          'https://speed.cloudflare.com/__down?bytes=99999999'
        ],
        asia: [
          'https://hkg.download.datapacket.com/100mb.bin',
          'https://sgp.download.datapacket.com/100mb.bin',
          'https://tyo.download.datapacket.com/100mb.bin',
          'https://speed.cloudflare.com/__down?bytes=99999999'
        ],
        europe: [
          'https://fra.download.datapacket.com/100mb.bin',
          'https://fra-de-ping.vultr.com/vultr.com.100MB.bin',
          'https://ams-nl-ping.vultr.com/vultr.com.100MB.bin',
          'https://lon-gb-ping.vultr.com/vultr.com.100MB.bin'
        ],
        americas: [
          'https://lax.download.datapacket.com/100mb.bin',
          'https://nyc.download.datapacket.com/100mb.bin',
          'https://sao.download.datapacket.com/100mb.bin',
          'https://speed.cloudflare.com/__down?bytes=99999999'
        ],
        oceania: [
          'https://syd-au-ping.vultr.com/vultr.com.100MB.bin',
          'https://sgp.download.datapacket.com/100mb.bin',
          'https://cachefly.cachefly.net/100mb.test',
          'https://speed.cloudflare.com/__down?bytes=99999999'
        ],
        mea: [
          'https://ist.download.datapacket.com/100mb.bin',
          'https://jnb.download.datapacket.com/100mb.bin',
          'https://cachefly.cachefly.net/100mb.test',
          'https://speed.cloudflare.com/__down?bytes=99999999'
        ],
        global: [
          'https://cachefly.cachefly.net/100mb.test',
          'https://speed.cloudflare.com/__down?bytes=99999999',
          'https://hkg.download.datapacket.com/100mb.bin',
          'https://fra.download.datapacket.com/100mb.bin',
          'https://lax.download.datapacket.com/100mb.bin'
        ]
      }
    },
    { id: 'ctyun', name: '天翼云桌面', line: '中国电信', group: '国内线路', region: '中国大陆', size: '83 MB', usage: 'long', url: 'https://desk.ctyun.cn:8999/desktop-prod/software/windows_tob_client/15/64/202030001/CtyunClouddeskUniversal_2.3.0_202030001_x86_20240327104015_Setup.exe' },
    { id: 'iqiyi-backup', name: '爱奇艺高速', line: '爱奇艺 CDN · 短时', group: '国内线路', region: '中国大陆', size: '89 MB', usage: 'short', url: 'https://cdndata.video.iqiyi.com/cdn/pca/20260818/14.8.0.10198/channel/1787041585340/IQIYIsetup_app.exe' },

    { id: 'cachefly', name: 'CacheFly 100MB', line: '全球 CDN', group: '全球 CDN', region: '全球 Anycast', size: '100 MB', usage: 'long', url: 'https://cachefly.cachefly.net/100mb.test' },
    { id: 'cloudflare-95', name: 'Cloudflare 95MB', line: 'Cloudflare Anycast', group: '全球 CDN', region: '全球 Anycast', size: '95.4 MB', usage: 'long', url: 'https://speed.cloudflare.com/__down?bytes=99999999' },
    { id: 'steam-akamai', name: 'Steam Akamai', line: 'Akamai CDN · 短时', group: '全球 CDN', region: '全球 CDN', size: '10.3 MB', usage: 'short', url: 'https://cdn.akamai.steamstatic.com/steam/apps/1063730/extras/NW_Sword_Sorcery_2.gif' },
    { id: 'bunny-100', name: 'Bunny CDN 100MB', line: 'Bunny CDN · 短时', group: '全球 CDN', region: '全球 CDN', size: '100 MB', usage: 'short', url: 'https://test.b-cdn.net/100MB.bin' },
    { id: 'bunny-1g', name: 'Bunny CDN 1GB', line: 'Bunny CDN · 短时', group: '全球 CDN', region: '全球 CDN', size: '1 GB', usage: 'short', url: 'https://test.b-cdn.net/1000MB.bin' },

    { id: 'dp-hkg', name: 'DataPacket 香港', line: 'DataPacket', group: '亚太区域', region: '中国香港', size: '100 MB', usage: 'long', url: 'https://hkg.download.datapacket.com/100mb.bin' },
    { id: 'dp-sgp', name: 'DataPacket 新加坡', line: 'DataPacket', group: '亚太区域', region: '新加坡', size: '100 MB', usage: 'long', url: 'https://sgp.download.datapacket.com/100mb.bin' },
    { id: 'dp-tyo', name: 'DataPacket 东京', line: 'DataPacket', group: '亚太区域', region: '日本东京', size: '100 MB', usage: 'long', url: 'https://tyo.download.datapacket.com/100mb.bin' },
    { id: 'vultr-hnd', name: 'Vultr 东京', line: 'Vultr 云节点', group: '亚太区域', region: '日本东京', size: '100 MB', usage: 'long', url: 'https://hnd-jp-ping.vultr.com/vultr.com.100MB.bin' },
    { id: 'vultr-osk', name: 'Vultr 大阪', line: 'Vultr 云节点', group: '亚太区域', region: '日本大阪', size: '100 MB', usage: 'long', url: 'https://osk-jp-ping.vultr.com/vultr.com.100MB.bin' },
    { id: 'vultr-sel', name: 'Vultr 首尔', line: 'Vultr 云节点', group: '亚太区域', region: '韩国首尔', size: '100 MB', usage: 'long', url: 'https://sel-kor-ping.vultr.com/vultr.com.100MB.bin' },
    { id: 'vultr-sgp', name: 'Vultr 新加坡', line: 'Vultr 云节点', group: '亚太区域', region: '新加坡', size: '100 MB', usage: 'long', url: 'https://sgp-ping.vultr.com/vultr.com.100MB.bin' },
    { id: 'vultr-syd', name: 'Vultr 悉尼', line: 'Vultr 云节点', group: '亚太区域', region: '澳大利亚悉尼', size: '100 MB', usage: 'long', url: 'https://syd-au-ping.vultr.com/vultr.com.100MB.bin' },
    { id: 'vultr-hnd-1g', name: 'Vultr 东京 1GB', line: 'Vultr 云节点', group: '亚太区域', region: '日本东京', size: '1 GB', usage: 'long', url: 'https://hnd-jp-ping.vultr.com/vultr.com.1000MB.bin' },
    { id: 'vultr-sgp-1g', name: 'Vultr 新加坡 1GB', line: 'Vultr 云节点', group: '亚太区域', region: '新加坡', size: '1 GB', usage: 'long', url: 'https://sgp-ping.vultr.com/vultr.com.1000MB.bin' },

    { id: 'dp-fra', name: 'DataPacket 法兰克福', line: 'DataPacket', group: '欧洲区域', region: '德国法兰克福', size: '100 MB', usage: 'long', url: 'https://fra.download.datapacket.com/100mb.bin' },
    { id: 'vultr-ams', name: 'Vultr 阿姆斯特丹', line: 'Vultr 云节点', group: '欧洲区域', region: '荷兰阿姆斯特丹', size: '100 MB', usage: 'long', url: 'https://ams-nl-ping.vultr.com/vultr.com.100MB.bin' },
    { id: 'vultr-fra', name: 'Vultr 法兰克福', line: 'Vultr 云节点', group: '欧洲区域', region: '德国法兰克福', size: '100 MB', usage: 'long', url: 'https://fra-de-ping.vultr.com/vultr.com.100MB.bin' },
    { id: 'vultr-lon', name: 'Vultr 伦敦', line: 'Vultr 云节点', group: '欧洲区域', region: '英国伦敦', size: '100 MB', usage: 'long', url: 'https://lon-gb-ping.vultr.com/vultr.com.100MB.bin' },
    { id: 'vultr-par', name: 'Vultr 巴黎', line: 'Vultr 云节点', group: '欧洲区域', region: '法国巴黎', size: '100 MB', usage: 'long', url: 'https://par-fr-ping.vultr.com/vultr.com.100MB.bin' },
    { id: 'vultr-fra-1g', name: 'Vultr 法兰克福 1GB', line: 'Vultr 云节点', group: '欧洲区域', region: '德国法兰克福', size: '1 GB', usage: 'long', url: 'https://fra-de-ping.vultr.com/vultr.com.1000MB.bin' },

    { id: 'dp-lax', name: 'DataPacket 洛杉矶', line: 'DataPacket', group: '美洲区域', region: '美国洛杉矶', size: '100 MB', usage: 'long', url: 'https://lax.download.datapacket.com/100mb.bin' },
    { id: 'dp-nyc', name: 'DataPacket 纽约', line: 'DataPacket', group: '美洲区域', region: '美国纽约', size: '100 MB', usage: 'long', url: 'https://nyc.download.datapacket.com/100mb.bin' },
    { id: 'dp-sao', name: 'DataPacket 圣保罗', line: 'DataPacket', group: '美洲区域', region: '巴西圣保罗', size: '100 MB', usage: 'long', url: 'https://sao.download.datapacket.com/100mb.bin' },
    { id: 'vultr-lax', name: 'Vultr 洛杉矶', line: 'Vultr 云节点', group: '美洲区域', region: '美国洛杉矶', size: '100 MB', usage: 'long', url: 'https://lax-ca-us-ping.vultr.com/vultr.com.100MB.bin' },
    { id: 'vultr-sea', name: 'Vultr 西雅图', line: 'Vultr 云节点', group: '美洲区域', region: '美国西雅图', size: '100 MB', usage: 'long', url: 'https://wa-us-ping.vultr.com/vultr.com.100MB.bin' },
    { id: 'vultr-nj', name: 'Vultr 新泽西', line: 'Vultr 云节点', group: '美洲区域', region: '美国新泽西', size: '100 MB', usage: 'long', url: 'https://nj-us-ping.vultr.com/vultr.com.100MB.bin' },
    { id: 'vultr-tx', name: 'Vultr 达拉斯', line: 'Vultr 云节点', group: '美洲区域', region: '美国德州', size: '100 MB', usage: 'long', url: 'https://tx-us-ping.vultr.com/vultr.com.100MB.bin' },
    { id: 'vultr-atl', name: 'Vultr 亚特兰大', line: 'Vultr 云节点', group: '美洲区域', region: '美国亚特兰大', size: '100 MB', usage: 'long', url: 'https://ga-us-ping.vultr.com/vultr.com.100MB.bin' },

    { id: 'dp-ist', name: 'DataPacket 伊斯坦布尔', line: 'DataPacket', group: '中东非洲', region: '土耳其伊斯坦布尔', size: '100 MB', usage: 'long', url: 'https://ist.download.datapacket.com/100mb.bin' },
    { id: 'dp-jnb', name: 'DataPacket 约翰内斯堡', line: 'DataPacket', group: '中东非洲', region: '南非约翰内斯堡', size: '100 MB', usage: 'long', url: 'https://jnb.download.datapacket.com/100mb.bin' },

    { id: 'testfile-100', name: 'TestFile 100MB', line: '测试文件 · 短时', group: '文件测试', region: '全球路由', size: '100 MB', usage: 'short', url: 'https://dl.testfile.cc/100mb.dat' },
    { id: 'testfile-200', name: 'TestFile 200MB', line: '测试文件 · 短时', group: '文件测试', region: '全球路由', size: '200 MB', usage: 'short', url: 'https://dl.testfile.cc/200mb.dat' },

    { id: 'gcore-hkg', name: 'Gcore 香港', line: '专业测速 · 短时', group: '专业测速', region: '中国香港', size: '100 MB 流', usage: 'short', url: 'https://hk2-speedtest.tools.gcore.com/speedtest-backend/garbage.php?ckSize=100&cors=true' },
    { id: 'gcore-sgp', name: 'Gcore 新加坡', line: '专业测速 · 短时', group: '专业测速', region: '新加坡', size: '100 MB 流', usage: 'short', url: 'https://sg1-speedtest.tools.gcore.com/speedtest-backend/garbage.php?ckSize=100&cors=true' },
    { id: 'gcore-tyo', name: 'Gcore 东京', line: '专业测速 · 短时', group: '专业测速', region: '日本东京', size: '100 MB 流', usage: 'short', url: 'https://cc1-speedtest.tools.gcore.com/speedtest-backend/garbage.php?ckSize=100&cors=true' },
    { id: 'gcore-sel', name: 'Gcore 首尔', line: '专业测速 · 短时', group: '专业测速', region: '韩国首尔', size: '100 MB 流', usage: 'short', url: 'https://kx-speedtest.tools.gcore.com/speedtest-backend/garbage.php?ckSize=100&cors=true' },
    { id: 'gcore-ams', name: 'Gcore 阿姆斯特丹', line: '专业测速 · 短时', group: '专业测速', region: '荷兰阿姆斯特丹', size: '100 MB 流', usage: 'short', url: 'https://am3-speedtest.tools.gcore.com/speedtest-backend/garbage.php?ckSize=100&cors=true' },
    { id: 'gcore-fra', name: 'Gcore 法兰克福', line: '专业测速 · 短时', group: '专业测速', region: '德国法兰克福', size: '100 MB 流', usage: 'short', url: 'https://fr5-speedtest.tools.gcore.com/speedtest-backend/garbage.php?ckSize=100&cors=true' },
    { id: 'gcore-lon', name: 'Gcore 伦敦', line: '专业测速 · 短时', group: '专业测速', region: '英国伦敦', size: '100 MB 流', usage: 'short', url: 'https://thn2-speedtest.tools.gcore.com/speedtest-backend/garbage.php?ckSize=100&cors=true' },
    { id: 'gcore-dxb', name: 'Gcore 迪拜', line: '专业测速 · 短时', group: '专业测速', region: '阿联酋迪拜', size: '100 MB 流', usage: 'short', url: 'https://eti-speedtest.tools.gcore.com/speedtest-backend/garbage.php?ckSize=100&cors=true' },
    { id: 'gcore-lax', name: 'Gcore 洛杉矶', line: '专业测速 · 短时', group: '专业测速', region: '美国洛杉矶', size: '100 MB 流', usage: 'short', url: 'https://la2-speedtest.tools.gcore.com/speedtest-backend/garbage.php?ckSize=100&cors=true' },
    { id: 'gcore-nyc', name: 'Gcore 纽约', line: '专业测速 · 短时', group: '专业测速', region: '美国纽约', size: '100 MB 流', usage: 'short', url: 'https://ny2-speedtest.tools.gcore.com/speedtest-backend/garbage.php?ckSize=100&cors=true' },

    { id: 'libre-ams', name: 'LibreSpeed 阿姆斯特丹', line: '社区测速 · 短时', group: '社区测速', region: '荷兰阿姆斯特丹', size: '100 MB 流', usage: 'short', url: 'https://ams.speedtest.clouvider.net/backend/garbage.php?ckSize=100&cors=true' },
    { id: 'libre-fra', name: 'LibreSpeed 法兰克福', line: '社区测速 · 短时', group: '社区测速', region: '德国法兰克福', size: '100 MB 流', usage: 'short', url: 'https://fra.speedtest.clouvider.net/backend/garbage.php?ckSize=100&cors=true' },
    { id: 'libre-lon', name: 'LibreSpeed 伦敦', line: '社区测速 · 短时', group: '社区测速', region: '英国伦敦', size: '100 MB 流', usage: 'short', url: 'https://lon.speedtest.clouvider.net/backend/garbage.php?ckSize=100&cors=true' },
    { id: 'libre-lax', name: 'LibreSpeed 洛杉矶', line: '社区测速 · 短时', group: '社区测速', region: '美国洛杉矶', size: '100 MB 流', usage: 'short', url: 'https://la.speedtest.clouvider.net/backend/garbage.php?ckSize=100&cors=true' },
    { id: 'libre-nyc', name: 'LibreSpeed 纽约', line: '社区测速 · 短时', group: '社区测速', region: '美国纽约', size: '100 MB 流', usage: 'short', url: 'https://nyc.speedtest.clouvider.net/backend/garbage.php?ckSize=100&cors=true' },
    { id: 'libre-hel', name: 'LibreSpeed 赫尔辛基', line: '社区测速 · 短时', group: '社区测速', region: '芬兰赫尔辛基', size: '100 MB 流', usage: 'short', url: 'https://www.librespeed.fi/backend/garbage.php?ckSize=100&cors=true' },
    { id: 'libre-prg', name: 'LibreSpeed 布拉格', line: '社区测速 · 短时', group: '社区测速', region: '捷克布拉格', size: '100 MB 流', usage: 'short', url: 'https://speedtest.cesnet.cz/backend/garbage.php?ckSize=100&cors=true' },
    { id: 'libre-rom', name: 'LibreSpeed 罗马', line: '社区测速 · 短时', group: '社区测速', region: '意大利罗马', size: '100 MB 流', usage: 'short', url: 'https://st-be-rm2.infra.garr.it/garbage.php?ckSize=100&cors=true' },
    ...GIIE_NODES
  ];
  const NODE_GROUPS = ['高速推荐', '国内线路', '全球 CDN', '亚太区域', '欧洲区域', '美洲区域', '中东非洲', '文件测试', '专业测速', '社区测速', '咕噜测速', '自定义节点'];
  const NODE_GROUP_ICONS = {
    '高速推荐': 'ri-rocket-2-line',
    '国内线路': 'ri-building-4-line',
    '全球 CDN': 'ri-global-line',
    '亚太区域': 'ri-map-pin-2-line',
    '欧洲区域': 'ri-earth-line',
    '美洲区域': 'ri-earth-line',
    '中东非洲': 'ri-earth-line',
    '文件测试': 'ri-file-download-line',
    '专业测速': 'ri-speed-up-line',
    '社区测速': 'ri-community-line',
    '咕噜测速': 'ri-radar-line',
    '自定义节点': 'ri-links-line'
  };
  const SPEED_LIMITS = [0, 50, 100, 300, 500];
  const RANKING_PAGE_SIZES = [5, 10, 15, 20, 30, 50, 100, 200, 500];
  const SPEED_UNITS = {
    mbps: { label: 'Mbps', factor: 1, gaugeDecimals: 1, summaryDecimals: 2 },
    MBps: { label: 'MB/s', factor: 1 / 8, gaugeDecimals: 2, summaryDecimals: 2 },
    KBps: { label: 'KB/s', factor: 125, gaugeDecimals: 0, summaryDecimals: 0 },
    gbps: { label: 'Gbps', factor: 1 / 1000, gaugeDecimals: 3, summaryDecimals: 3 }
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const safeJson = (value, fallback) => { try { return JSON.parse(value) ?? fallback; } catch { return fallback; } };
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const query = new URLSearchParams(location.search);
  const requestedTheme = ['light', 'dark'].includes(query.get('theme')) ? query.get('theme') : null;
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  const PAUSED_SNAPSHOT_TTL = 30 * 86400000;

  function readPausedSnapshot() {
    const snapshot = safeJson(localStorage.getItem(STORAGE.pausedSnapshot), null);
    if (!snapshot || !Number.isFinite(Number(snapshot.savedAt)) || Date.now() - Number(snapshot.savedAt) > PAUSED_SNAPSHOT_TTL) {
      localStorage.removeItem(STORAGE.pausedSnapshot);
      return null;
    }
    return snapshot;
  }

  const pausedSnapshot = readPausedSnapshot();

  const customNodes = safeJson(localStorage.getItem(STORAGE.customNodes), [])
    .filter((node) => node && node.id && node.name && node.url)
    .map((node) => ({ ...node, group: '自定义节点', region: node.region || '自定义', line: node.line || '自定义', size: node.size || '未知', usage: node.usage || 'long' }));

  const state = {
    totalBytes: Math.max(0, Number(localStorage.getItem(STORAGE.total)) || 0),
    totalOnlineSeconds: Math.max(0, Number(localStorage.getItem(STORAGE.onlineSeconds)) || 0),
    threads: clamp(Number(localStorage.getItem(STORAGE.threads)) || 8, 1, 64),
    selectedId: localStorage.getItem(STORAGE.selectedNode) || 'smart-auto',
    running: false,
    workers: new Map(),
    downloadEngineWorkers: new Map(),
    downloadEngineFailed: false,
    downloadEngineFallbackNotified: false,
    activeDownloadProfile: '',
    workerSequence: 0,
    sessionStartedAt: 0,
    nodeStartedAt: 0,
    sessionStartBytes: 0,
    lastTickAt: performance.now(),
    lastTickBytes: 0,
    lastDataAt: 0,
    currentMbps: 0,
    displayMbps: 0,
    metricDisplayTotalBytes: 0,
    metricTargetTotalBytes: 0,
    metricDisplayAverageMbps: 0,
    metricTargetAverageMbps: 0,
    metricDisplayBandwidthMbps: 0,
    metricTargetBandwidthMbps: 0,
    pausedBandwidthMbps: Math.max(0, Number(pausedSnapshot?.bandwidthMbps) || 0),
    lastBandwidthMbps: Math.max(0, Number(pausedSnapshot?.bandwidthMbps) || 0),
    metricMotionReady: false,
    lastMetricPaint: 0,
    lastGaugeFrame: 0,
    gaugeScale: 1000,
    gaugeStartedAt: 0,
    lastGaugeRender: 0,
    gaugeOptionKey: '',
    averageMBps: Math.max(0, Number(pausedSnapshot?.averageMBps) || 0),
    peakMbps: 0,
    speedHistory: [],
    health: new Map(),
    fullHealthProbeStarted: false,
    healthProbeGeneration: 0,
    failureCounts: new Map(),
    pendingDownloadFailures: 0,
    fallbackScheduled: false,
    fallbackTimer: null,
    selectionGeneration: 0,
    manualSelectionUntil: 0,
    autoFallback: localStorage.getItem(STORAGE.autoFallback) !== 'false',
    autoRun: localStorage.getItem(STORAGE.autoRun) === 'true',
    autoRetry: localStorage.getItem(STORAGE.autoRetry) !== 'false',
    history: safeJson(localStorage.getItem(STORAGE.history), []).slice(0, 20),
    dailyLedger: safeJson(localStorage.getItem(STORAGE.dailyLedger), {}),
    hourlyLedger: safeJson(localStorage.getItem(STORAGE.hourlyLedger), {}),
    goalTB: clamp(Number(localStorage.getItem(STORAGE.goalTB)) || 10, 1, 100),
    speedLimit: Math.max(0, Number(localStorage.getItem(STORAGE.speedLimit)) || 0),
    speedUnit: SPEED_UNITS[localStorage.getItem(STORAGE.speedUnit)] ? localStorage.getItem(STORAGE.speedUnit) : 'mbps',
    pendingLedgerBytes: 0,
    lastPersistenceAt: performance.now(),
    lastGoalChartUpdate: 0,
    tickTimer: null,
    reportTimer: null,
    chartTimer: null,
    latencyTimer: null,
    latencyMeasuring: false,
    latencyChannels: {
      mainland: { history: [], sequence: 0, latestAt: 0 },
      cloudflare: { history: [], sequence: 0, latestAt: 0 }
    },
    latencyWorker: null,
    latencyWorkerFailed: false,
    visitorIdentityTimer: null,
    visitorLoading: false,
    visitorAccessIpLatestAt: 0,
    visitorDetectedIp: '',
    visitorResolvedIp: '',
    visitorPendingIp: '',
    visitorGeoRetryTimer: null,
    visitorBestGeo: null,
    visitorLocation: '',
    visitorOperator: '',
    visitorCountryCode: Intl.DateTimeFormat().resolvedOptions().timeZone === 'Asia/Shanghai' ? 'CN' : '',
    auth: { authenticated: false, csrfToken: '', user: null, summary: null },
    rankingRequest: 0,
    rankingPage: 1,
    rankingPageSize: 10,
    rankingPageCount: 1,
    rankingTotal: 0,
    rankingCustomStart: '',
    rankingCustomEnd: '',
    rankingDraftStart: '',
    rankingDraftEnd: '',
    rankingCalendarMonth: '',
    rankingAvailableStart: '',
    rankingAvailableEnd: '',
    screenWakeActive: false,
    clientId: localStorage.getItem(STORAGE.clientId) || createClientId(),
    theme: requestedTheme || localStorage.getItem(STORAGE.theme) || systemTheme,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    demo: query.has('demo'),
    qa: query.has('qa'),
    charts: {}
  };

  let screenWakeController = null;
  let backgroundResumeTimer = null;
  try {
    const legacyIosMatch = navigator.userAgent.match(/(?:iPhone|iPad|iPod).*OS (\d+)_/i);
    const supportsSafeNoSleep = !legacyIosMatch || Number(legacyIosMatch[1]) >= 10;
    if (supportsSafeNoSleep && typeof window.NoSleep === 'function') screenWakeController = new window.NoSleep();
  } catch { /* 亮屏保持不可用时保留普通全屏 */ }

  function createClientId() {
    const id = crypto.randomUUID ? crypto.randomUUID() : `client-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    localStorage.setItem(STORAGE.clientId, id);
    return id;
  }

  function allNodes() { return [...BUILTIN_NODES, ...customNodes]; }
  function getNode(id = state.selectedId) { return allNodes().find((node) => node.id === id) || BUILTIN_NODES[0]; }
  function smartProfileKey(countryCode = state.visitorCountryCode) {
    const code = String(countryCode || '').toUpperCase();
    if (code === 'CN') return 'mainland';
    if (['AU', 'NZ', 'FJ', 'PG'].includes(code)) return 'oceania';
    if (['US', 'CA', 'MX', 'BR', 'AR', 'CL', 'CO', 'PE', 'EC', 'UY', 'PY', 'BO', 'VE', 'GY', 'SR', 'GF'].includes(code)) return 'americas';
    if (['TR', 'IL', 'AE', 'SA', 'QA', 'KW', 'BH', 'OM', 'JO', 'LB', 'IQ', 'IR', 'YE', 'EG', 'ZA', 'NG', 'KE', 'MA', 'DZ', 'TN', 'GH', 'ET', 'TZ', 'UG'].includes(code)) return 'mea';
    if (['AT', 'BE', 'BG', 'CH', 'CZ', 'DE', 'DK', 'ES', 'EE', 'FI', 'FR', 'GB', 'GR', 'HR', 'HU', 'IE', 'IS', 'IT', 'LT', 'LU', 'LV', 'NL', 'NO', 'PL', 'PT', 'RO', 'RS', 'SE', 'SI', 'SK', 'UA'].includes(code)) return 'europe';
    if (['HK', 'MO', 'TW', 'JP', 'KR', 'KP', 'SG', 'MY', 'TH', 'VN', 'PH', 'ID', 'IN', 'PK', 'BD', 'LK', 'NP', 'MN', 'KH', 'LA', 'MM', 'BN'].includes(code)) return 'asia';
    return 'global';
  }
  function smartProfileLabel(key = smartProfileKey()) {
    return ({ mainland: '中国大陆', asia: '亚洲', europe: '欧洲', americas: '美洲', oceania: '大洋洲', mea: '中东非洲', global: '全球' })[key] || '全球';
  }
  function getNodeUrls(node = getNode()) {
    const profile = node.profiles?.[smartProfileKey()] || node.profiles?.global;
    const urls = Array.isArray(profile) && profile.length ? profile : [node.url];
    return [...new Set(urls.filter(Boolean))];
  }
  function getNodePrimaryUrl(node = getNode()) { return getNodeUrls(node)[0] || node.url; }
  function healthFor(id) {
    if (!state.health.has(id)) state.health.set(id, { status: 'idle', latency: null, error: '' });
    return state.health.get(id);
  }
  function setHealth(id, patch) {
    const previous = healthFor(id);
    const next = { ...previous, ...patch };
    state.health.set(id, next);
    if (previous.status !== next.status || previous.latency !== next.latency || previous.error !== next.error) {
      refreshNodeHealth(id);
      if (id === state.selectedId) updateSelectedNodeMeta();
    }
  }
  function healthVisual(health) {
    if (health.status === 'checking') return { className: 'slow', label: '正在检测' };
    if (health.status !== 'good' || !Number.isFinite(health.latency)) return { className: 'offline', label: '离线' };
    if (health.latency <= 150) return { className: 'good', label: `延迟良好 · ${health.latency}ms` };
    if (health.latency <= 350) return { className: 'slow', label: `延迟一般 · ${health.latency}ms` };
    return { className: 'high', label: `延迟较高 · ${health.latency}ms` };
  }
  function healthLabel(status) { return ({ good: '可用', checking: '检测中', bad: '离线', idle: '离线' })[status] || '离线'; }

  function refreshNodeHealth(id) {
    const visual = healthVisual(healthFor(id));
    $$('[data-health-node]').forEach((dot) => {
      if (dot.dataset.healthNode !== id) return;
      dot.classList.remove('good', 'slow', 'high', 'offline');
      dot.classList.add(visual.className);
      dot.title = visual.label;
      dot.setAttribute('aria-label', visual.label);
    });
  }

  function formatBytes(bytes, decimals = 2) {
    const safeBytes = Math.max(0, Number(bytes) || 0);
    if (safeBytes === 0) return { value: '0.00', unit: 'KB', text: '0 KB' };
    const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
    const index = Math.min(Math.floor(Math.log(safeBytes) / Math.log(1024)), units.length - 1);
    const value = safeBytes / (1024 ** index);
    const precision = index <= 1 ? 0 : decimals;
    return { value: value.toFixed(precision), unit: units[index], text: `${value.toFixed(precision)} ${units[index]}` };
  }

  function formatDuration(ms) {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return [hours, minutes, seconds].map((part) => String(part).padStart(2, '0')).join(':');
  }

  function formatEta(seconds) {
    if (!Number.isFinite(seconds) || seconds <= 0) return '—';
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.max(1, Math.floor((seconds % 3600) / 60));
    if (days > 0) return `${days}天${hours}小时`;
    if (hours > 0) return `${hours}小时${minutes}分`;
    return `${minutes}分钟`;
  }

  function speedUnitConfig() { return SPEED_UNITS[state.speedUnit] || SPEED_UNITS.mbps; }
  function speedFromMbps(mbps) { return Math.max(0, Number(mbps) || 0) * speedUnitConfig().factor; }
  function averageSpeedNumber(mbps) {
    const config = SPEED_UNITS.MBps;
    return (Math.max(0, Number(mbps) || 0) * config.factor).toFixed(config.summaryDecimals);
  }
  function speedNumber(mbps, context = 'summary') {
    const config = speedUnitConfig();
    const decimals = context === 'gauge' ? config.gaugeDecimals : config.summaryDecimals;
    return speedFromMbps(mbps).toFixed(decimals);
  }
  function formatSpeed(mbps) { return `${speedNumber(mbps)} ${speedUnitConfig().label}`; }
  function formatGaugeAxis(mbps) {
    const value = speedFromMbps(mbps);
    if (state.speedUnit === 'KBps' && value >= 1000) return `${Math.round(value / 1000)}k`;
    if (state.speedUnit === 'gbps') return value.toFixed(value > 0 && value < 1 ? 1 : 0);
    if (value > 0 && value < 10) return value.toFixed(1).replace(/\.0$/, '');
    return `${Math.round(value)}`;
  }

  function localDateKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  function localHourKey(date = new Date()) { return `${localDateKey(date)}T${String(date.getHours()).padStart(2, '0')}`; }
  function displayTotalBytes() { return state.demo && !state.running ? 8.72 * TB : state.totalBytes; }
  function demoSessionBytes() { return state.demo && !state.running ? 286.4 * 1024 ** 3 : Math.max(0, state.totalBytes - state.sessionStartBytes); }
  function todayBytes() { return state.demo && !state.running ? 286.4 * 1024 ** 3 : Number(state.dailyLedger[localDateKey()]) || 0; }
  function monthBytes() {
    if (state.demo && !state.running) return 3.18 * TB;
    const prefix = localDateKey().slice(0, 7);
    return Object.entries(state.dailyLedger).reduce((sum, [key, value]) => sum + (key.startsWith(prefix) ? Number(value) || 0 : 0), 0);
  }

  function escapeHtml(value) { return String(value).replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[char]); }
  function escapeAttr(value) { return escapeHtml(value).replace(/`/g, '&#96;'); }
  function cacheBust(url) { return new URL(url).toString(); }

  function toast(message) {
    const element = $('#toast');
    element.textContent = message;
    element.classList.add('is-visible');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => element.classList.remove('is-visible'), 2600);
  }

  function setGlobalStatus(type, text) {
    const dot = $('#globalStatusDot');
    dot.className = 'status-dot';
    if (type === 'running') dot.classList.add('is-running');
    if (type === 'error') dot.classList.add('is-error');
    $('#globalStatusText').textContent = text;
    $('#footerStatus').textContent = type === 'error' ? text : type === 'running' ? '持续消耗中 · 所有系统正常' : text;
  }

  function renderNodeMenu() {
    const menu = $('#nodeMenu');
    if (!menu) return;
    menu.replaceChildren();
    const list = document.createElement('div');
    list.className = 'node-menu-scroll';
    NODE_GROUPS.forEach((groupName) => {
      const nodes = allNodes().filter((node) => node.group === groupName);
      if (!nodes.length) return;
      const title = document.createElement('div');
      title.className = 'node-group-title';
      title.innerHTML = `<strong>${escapeHtml(groupName)}</strong><span>${nodes.length} 个</span>`;
      list.append(title);
      nodes.forEach((node) => {
        const health = healthFor(node.id);
        const visual = healthVisual(health);
        const option = document.createElement('button');
        option.type = 'button';
        option.className = `node-option${node.id === state.selectedId ? ' is-selected' : ''}`;
        option.role = 'option';
        option.setAttribute('aria-selected', String(node.id === state.selectedId));
        option.innerHTML = `<span class="node-option-icon"><i class="${NODE_GROUP_ICONS[node.group] || 'ri-links-line'}" aria-hidden="true"></i><i class="health-dot ${visual.className}" data-health-node="${escapeAttr(node.id)}" title="${escapeAttr(visual.label)}" aria-label="${escapeAttr(visual.label)}"></i></span><span class="node-option-copy"><strong>${escapeHtml(node.name)}</strong><small>${escapeHtml(node.line)} · ${escapeHtml(node.region)} · ${escapeHtml(node.size)}</small></span><span class="node-option-meta">${node.usage === 'short' ? '短时' : '持续'}</span>`;
        option.addEventListener('click', () => { selectNode(node.id); closeNodeMenu(); });
        list.append(option);
      });
    });
    const manage = document.createElement('button');
    manage.type = 'button';
    manage.className = 'node-menu-manage';
    manage.innerHTML = `<i class="ri-search-line" aria-hidden="true"></i> 搜索与管理 ${allNodes().length} 个节点`;
    manage.addEventListener('click', () => { closeNodeMenu(); openDialog('nodesDialog'); });
    menu.append(list, manage);
  }

  function toggleNodeMenu(force) {
    const trigger = $('#nodeSelectButton');
    const menu = $('#nodeMenu');
    const open = typeof force === 'boolean' ? force : trigger.getAttribute('aria-expanded') !== 'true';
    trigger.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
    if (open) {
      renderNodeMenu();
      ensureAllNodeHealth();
    }
  }
  function closeNodeMenu() { toggleNodeMenu(false); }

  function updateSelectedNodeMeta() {
    const node = getNode();
    const health = healthFor(node.id);
    const region = node.id === 'smart-auto' ? `智能分流 · ${smartProfileLabel()}` : node.region;
    $('#nodeSelect').value = node.id;
    $('#nodeSelectLabel').textContent = node.name;
    $('#nodeSelectMeta').textContent = `${node.size} · ${region}${node.usage === 'short' ? ' · 短时测速' : ''}`;
    $('#selectedStatus').textContent = healthLabel(health.status);
    $('#selectedStatus').style.color = health.status === 'bad' ? 'var(--red)' : health.status === 'checking' ? 'var(--amber)' : health.status === 'good' ? 'var(--green)' : 'var(--muted)';
    $('#activeNodeText').textContent = `${node.name} · ${node.line}`;
  }

  function selectNode(id, options = {}) {
    if (!allNodes().some((node) => node.id === id)) return;
    const changed = id !== state.selectedId;
    cancelScheduledFallback();
    state.selectionGeneration += 1;
    state.selectedId = id;
    state.nodeStartedAt = Date.now();
    state.manualSelectionUntil = !options.silent && state.running ? Date.now() + 12000 : 0;
    state.failureCounts.set(id, 0);
    localStorage.setItem(STORAGE.selectedNode, id);
    updateSelectedNodeMeta();
    renderNodeMenu();
    renderDialogNodes($('#nodeSearch')?.value || '');
    if (changed && state.running) restartWorkers();
    if (!options.silent) toast(`已切换到 ${getNode(id).name}${getNode(id).usage === 'short' ? ' · 短时节点最多运行 2 分钟' : ''}`);
  }

  function renderDialogNodes(query = '') {
    const container = $('#dialogNodeList');
    if (!container) return;
    const keyword = query.trim().toLowerCase();
    const nodes = allNodes().filter((node) => `${node.name} ${node.line} ${node.region} ${node.group}`.toLowerCase().includes(keyword));
    $('#nodeLibraryMeta').textContent = `已收录 ${BUILTIN_NODES.length} 个浏览器可读节点；逐个低频检测，主测速运行时自动让路。`;
    container.replaceChildren();
    NODE_GROUPS.forEach((groupName) => {
      const groupNodes = nodes.filter((node) => node.group === groupName);
      if (!groupNodes.length) return;
      const heading = document.createElement('div');
      heading.className = 'dialog-node-group';
      heading.innerHTML = `<span><i class="${NODE_GROUP_ICONS[groupName] || 'ri-links-line'}" aria-hidden="true"></i>${escapeHtml(groupName)}</span><small>${groupNodes.length} 个节点</small>`;
      container.append(heading);
      groupNodes.forEach((node) => {
        const health = healthFor(node.id);
        const visual = healthVisual(health);
        const item = document.createElement('div');
        item.className = `dialog-node-item${node.id === state.selectedId ? ' is-selected' : ''}`;
        item.innerHTML = `<button type="button" class="node-name-cell" data-select-node="${escapeAttr(node.id)}"><span class="node-card-icon"><i class="${NODE_GROUP_ICONS[node.group] || 'ri-links-line'}" aria-hidden="true"></i><i class="health-dot ${visual.className}" data-health-node="${escapeAttr(node.id)}" title="${escapeAttr(visual.label)}" aria-label="${escapeAttr(visual.label)}"></i></span><span class="node-card-copy"><strong>${escapeHtml(node.name)}</strong><small>${escapeHtml(node.line)} · ${escapeHtml(node.region)}</small></span></button><div class="node-card-tags"><span class="node-usage ${node.usage === 'short' ? 'is-short' : 'is-long'}">${node.usage === 'short' ? '短时测速' : '持续可用'}</span><span>${escapeHtml(node.size)}</span></div>${node.group === '自定义节点' ? `<button type="button" class="delete-node" data-delete-node="${escapeAttr(node.id)}" aria-label="删除 ${escapeAttr(node.name)}"><i class="ri-delete-bin-6-line" aria-hidden="true"></i></button>` : '<span class="node-card-spacer" aria-hidden="true"></span>'}`;
        $('[data-select-node]', item).addEventListener('click', () => { selectNode(node.id); $('#nodesDialog').close(); });
        const deleteButton = $('[data-delete-node]', item);
        if (deleteButton) deleteButton.addEventListener('click', () => deleteCustomNode(node.id));
        container.append(item);
      });
    });
    if (!nodes.length) container.innerHTML = '<p class="history-empty">没有匹配的节点</p>';
  }

  function addCustomNode() {
    const nameInput = $('#customNodeName');
    const urlInput = $('#customNodeUrl');
    const name = nameInput.value.trim();
    const value = urlInput.value.trim();
    if (!name || !value) return toast('请填写节点名称和下载地址');
    let parsed;
    try { parsed = new URL(value); } catch { return toast('请输入有效的 HTTP 或 HTTPS 地址'); }
    if (!['http:', 'https:'].includes(parsed.protocol)) return toast('仅支持 HTTP 或 HTTPS 地址');
    const node = { id: `custom-${Date.now()}`, name: name.slice(0, 32), url: parsed.toString(), line: parsed.hostname, group: '自定义节点', region: '自定义', size: '未知', usage: 'long' };
    customNodes.push(node);
    localStorage.setItem(STORAGE.customNodes, JSON.stringify(customNodes));
    nameInput.value = '';
    urlInput.value = '';
    renderNodeMenu();
    renderDialogNodes();
    probeNode(node);
    toast('自定义节点已保存，正在检测可用性');
  }

  function deleteCustomNode(id) {
    const index = customNodes.findIndex((node) => node.id === id);
    if (index < 0) return;
    customNodes.splice(index, 1);
    localStorage.setItem(STORAGE.customNodes, JSON.stringify(customNodes));
    if (state.selectedId === id) selectNode('smart-auto', { silent: true });
    renderNodeMenu();
    renderDialogNodes();
    toast('自定义节点已删除');
  }

  async function probeNode(node) {
    setHealth(node.id, { status: 'checking', latency: null, error: '' });
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);
    const started = performance.now();
    try {
      const response = await fetch(cacheBust(getNodePrimaryUrl(node)), { method: 'GET', mode: 'cors', cache: 'no-store', referrerPolicy: 'no-referrer', signal: controller.signal });
      if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);
      const reader = response.body.getReader();
      const first = await reader.read();
      await reader.cancel();
      if (!first.value?.byteLength) throw new Error('节点未返回可读取数据');
      setHealth(node.id, { status: 'good', latency: Math.max(1, Math.round(performance.now() - started)), error: '' });
      state.failureCounts.set(node.id, 0);
    } catch (error) {
      setHealth(node.id, { status: 'bad', latency: null, error: error.name === 'AbortError' ? '连接超时' : error.message });
    } finally { clearTimeout(timeout); }
  }

  function nodeHealthSurfaceOpen() {
    return $('#nodeSelectButton').getAttribute('aria-expanded') === 'true' || Boolean($('#nodesDialog').open);
  }

  async function probeAllNodes(generation) {
    const ordered = [getNode(), ...allNodes().filter((node) => node.id !== state.selectedId)];
    for (const node of ordered) {
      if (generation !== state.healthProbeGeneration || !nodeHealthSurfaceOpen()) return;
      while (state.running && generation === state.healthProbeGeneration && nodeHealthSurfaceOpen()) await wait(1200);
      if (generation !== state.healthProbeGeneration || !nodeHealthSurfaceOpen()) return;
      await probeNode(node);
      await wait(350);
    }
  }

  function ensureAllNodeHealth(force = false) {
    if (state.fullHealthProbeStarted && !force) return;
    const generation = ++state.healthProbeGeneration;
    state.fullHealthProbeStarted = true;
    probeAllNodes(generation).catch(() => {}).finally(() => {
      if (generation === state.healthProbeGeneration) state.fullHealthProbeStarted = false;
    });
  }

  function setThreads(value) {
    state.threads = clamp(Math.round(Number(value) || 1), 1, 64);
    localStorage.setItem(STORAGE.threads, String(state.threads));
    $('#threadRange').value = String(state.threads);
    $('#threadOutput').textContent = String(state.threads);
    $('.range-control').style.setProperty('--thread-progress', `${((state.threads - 1) / 63) * 100}%`);
    $('#footerThreads').textContent = String(state.threads);
    if (state.running) restartWorkers();
  }

  function setSpeedLimit(value) {
    state.speedLimit = Math.max(0, Number(value) || 0);
    localStorage.setItem(STORAGE.speedLimit, String(state.speedLimit));
    $('#speedLimit').value = String(state.speedLimit);
    const label = state.speedLimit ? `${state.speedLimit} Mbps` : '不限速';
    $('#speedLimitLabel').textContent = label;
    $('#footerMode').textContent = label;
    renderSpeedLimitMenu();
    if (state.running) restartWorkers();
  }

  function renderSpeedLimitMenu() {
    const menu = $('#speedLimitMenu');
    if (!menu) return;
    menu.replaceChildren();
    SPEED_LIMITS.forEach((value) => {
      const option = document.createElement('button');
      option.type = 'button';
      option.className = `limit-option${value === state.speedLimit ? ' is-selected' : ''}`;
      option.role = 'option';
      option.setAttribute('aria-selected', String(value === state.speedLimit));
      option.textContent = value ? `${value} Mbps` : '不限速';
      option.addEventListener('click', () => { setSpeedLimit(value); closeSpeedLimitMenu(); });
      menu.append(option);
    });
  }

  function toggleSpeedLimitMenu(force) {
    const trigger = $('#speedLimitButton');
    const menu = $('#speedLimitMenu');
    const open = typeof force === 'boolean' ? force : trigger.getAttribute('aria-expanded') !== 'true';
    trigger.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
    if (open) renderSpeedLimitMenu();
  }

  function closeSpeedLimitMenu() { toggleSpeedLimitMenu(false); }

  function startOrStop() { if (state.running) stopConsumption('manual'); else startConsumption(); }

  function startConsumption() {
    if (state.running) return;
    if (!localStorage.getItem(STORAGE.firstSeen)) localStorage.setItem(STORAGE.firstSeen, new Date().toISOString());
    state.running = true;
    cancelScheduledFallback();
    state.selectionGeneration += 1;
    state.manualSelectionUntil = Date.now() + 12000;
    state.sessionStartedAt = Date.now();
    state.nodeStartedAt = Date.now();
    state.sessionStartBytes = state.totalBytes;
    state.lastTickAt = performance.now();
    state.lastTickBytes = state.totalBytes;
    state.lastDataAt = performance.now();
    state.currentMbps = 0;
    state.averageMBps = 0;
    state.peakMbps = 0;
    state.metricDisplayAverageMbps = 0;
    state.metricTargetAverageMbps = 0;
    state.metricDisplayBandwidthMbps = 0;
    state.metricTargetBandwidthMbps = 0;
    state.pausedBandwidthMbps = 0;
    state.lastBandwidthMbps = 0;
    state.speedHistory = [];
    state.gaugeStartedAt = performance.now();
    state.failureCounts.set(state.selectedId, 0);
    setRunUi(true);
    // 先记录本次运行前的累计值，确保游客第一次测速结束时只上报真实增量。
    reportStats(false);
    syncWorkers();
    clearInterval(state.tickTimer);
    state.tickTimer = setInterval(updateStats, 250);
    clearInterval(state.reportTimer);
    state.reportTimer = setInterval(() => reportStats(false), 30000);
    clearInterval(state.chartTimer);
    state.chartTimer = setInterval(() => { if ($('#speedChartPanel').classList.contains('is-open')) updateCharts(true); }, 750);
    if ($('#backgroundToggle').checked) enableBackgroundAudio();
    setGlobalStatus('running', '持续消耗中');
    updateStats();
    if ($('#speedChartPanel').classList.contains('is-open')) updateCharts(true);
  }

  function stopConsumption(reason = 'manual') {
    if (!state.running) return;
    const sessionBytes = state.totalBytes - state.sessionStartBytes;
    const duration = Date.now() - state.sessionStartedAt;
    state.pausedBandwidthMbps = Math.max(0, state.metricDisplayBandwidthMbps || state.lastBandwidthMbps || state.currentMbps);
    state.running = false;
    cancelScheduledFallback();
    state.selectionGeneration += 1;
    state.manualSelectionUntil = 0;
    terminateDownloadEngineWorkers();
    state.workers.forEach(({ controller }) => controller.abort());
    state.workers.clear();
    clearInterval(state.tickTimer);
    clearInterval(state.reportTimer);
    clearInterval(state.chartTimer);
    state.currentMbps = 0;
    $('#backgroundAudio').pause();
    setRunUi(false);
    if (sessionBytes > 0 && duration > 1000) saveHistory(sessionBytes, duration);
    reportStats(true);
    setGlobalStatus('', reason === 'fallback' ? '正在切换备用节点' : '已停止消耗');
    updateStats();
    savePausedSnapshot();
    if ($('#speedChartPanel').classList.contains('is-open')) updateCharts(true);
  }

  function setRunUi(running) {
    const button = $('#startButton');
    const panel = $('.panel-card');
    clearTimeout(setRunUi.timer);
    button.classList.remove('is-launching', 'is-stopping');
    button.classList.toggle('is-running', running);
    panel?.classList.toggle('is-running', running);
    $('.start-button-label', button).textContent = running ? '停止消耗' : '开始消耗流量';
    button.setAttribute('aria-label', running ? '停止消耗流量' : '开始消耗流量');
    void button.offsetWidth;
    button.classList.add(running ? 'is-launching' : 'is-stopping');
    setRunUi.timer = setTimeout(() => button.classList.remove('is-launching', 'is-stopping'), running ? 300 : 240);
    $('#tripState').textContent = running ? '持续消耗中' : '待启动';
    $('#tripState').classList.toggle('is-running', running);
  }

  function terminateDownloadEngineWorkers() {
    state.downloadEngineWorkers.forEach(({ worker }) => worker.terminate());
    state.downloadEngineWorkers.clear();
    state.activeDownloadProfile = '';
  }

  function downloadEnginePoolSize() {
    const availableCores = Math.max(1, (Number(navigator.hardwareConcurrency) || 4) - 1);
    return Math.max(1, Math.min(4, state.threads, Math.ceil(state.threads / 8), availableCores));
  }

  function startDownloadEngineWorkers() {
    if (state.downloadEngineFailed || !('Worker' in window)) return false;
    const node = getNode();
    const urls = getNodeUrls(node);
    const generation = state.selectionGeneration;
    const poolSize = downloadEnginePoolSize();
    let streamOffset = 0;
    try {
      for (let index = 0; index < poolSize; index += 1) {
        const streamCount = Math.floor(state.threads / poolSize) + (index < state.threads % poolSize ? 1 : 0);
        const worker = new Worker('download-engine-worker.js?v=20260910-1');
        worker.addEventListener('message', (event) => {
          const message = event.data || {};
          if (!state.running || message.generation !== state.selectionGeneration || message.nodeId !== state.selectedId) return;
          if (message.type === 'bytes') {
            const bytes = Math.max(0, Number(message.bytes) || 0);
            state.totalBytes += bytes;
            if (bytes > 0) state.lastDataAt = performance.now();
          } else if (message.type === 'firstByte') {
            setHealth(message.nodeId, { status: 'good', latency: Math.max(1, Math.round(Number(message.latency) || 1)), error: '' });
            state.failureCounts.set(message.nodeId, 0);
          } else if (message.type === 'failure') {
            handleNodeFailure(message.nodeId, new Error(String(message.error || '下载失败')));
          }
        });
        worker.addEventListener('error', (event) => {
          event.preventDefault();
          activateLegacyDownloadEngine();
        });
        state.downloadEngineWorkers.set(index, { worker, generation });
        worker.postMessage({
          type: 'start', generation, nodeId: node.id, urls, streamCount, streamOffset,
          totalThreads: state.threads, speedLimit: state.speedLimit, autoRetry: state.autoRetry
        });
        streamOffset += streamCount;
      }
      state.activeDownloadProfile = smartProfileKey();
      return true;
    } catch {
      terminateDownloadEngineWorkers();
      state.downloadEngineFailed = true;
      return false;
    }
  }

  function activateLegacyDownloadEngine() {
    if (state.downloadEngineFailed) return;
    state.downloadEngineFailed = true;
    terminateDownloadEngineWorkers();
    if (!state.downloadEngineFallbackNotified) {
      state.downloadEngineFallbackNotified = true;
      toast('高性能引擎不可用，已切换兼容模式');
    }
    if (state.running) syncLegacyWorkers();
  }

  function syncLegacyWorkers() {
    if (!state.running) return;
    while (state.workers.size < state.threads) {
      const id = ++state.workerSequence;
      const controller = new AbortController();
      state.workers.set(id, { controller });
      downloadWorker(id, controller.signal).finally(() => {
        state.workers.delete(id);
        if (state.running && state.workers.size < state.threads) syncWorkers();
      });
    }
    const extra = state.workers.size - state.threads;
    if (extra > 0) [...state.workers.entries()].slice(-extra).forEach(([, worker]) => worker.controller.abort());
  }

  function syncWorkers() {
    if (!state.running || state.downloadEngineWorkers.size > 0) return;
    if (!startDownloadEngineWorkers()) syncLegacyWorkers();
  }

  function restartWorkers() {
    if (!state.running) return;
    terminateDownloadEngineWorkers();
    state.workers.forEach(({ controller }) => controller.abort());
    state.workers.clear();
    state.lastTickBytes = state.totalBytes;
    state.lastTickAt = performance.now();
    state.failureCounts.set(state.selectedId, 0);
    syncWorkers();
  }

  async function downloadWorker(workerId, signal) {
    let retry = 0;
    let requestCycle = 0;
    await wait((workerId % 16) * 18);
    while (state.running && !signal.aborted) {
      const nodeId = state.selectedId;
      const node = getNode(nodeId);
      const urls = getNodeUrls(node);
      const url = urls[(workerId + requestCycle) % urls.length];
      requestCycle += 1;
      try {
        const responseStarted = performance.now();
        const response = await fetch(cacheBust(url), { method: 'GET', mode: 'cors', cache: 'no-store', redirect: 'follow', referrerPolicy: 'no-referrer', signal });
        if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);
        const reader = response.body.getReader();
        let firstChunk = true;
        let received = 0;
        const throttleStarted = performance.now();
        while (state.running && !signal.aborted && nodeId === state.selectedId) {
          const { done, value } = await reader.read();
          if (done) break;
          if (firstChunk) {
            firstChunk = false;
            setHealth(nodeId, { status: 'good', latency: Math.max(1, Math.round(performance.now() - responseStarted)), error: '' });
            state.failureCounts.set(nodeId, 0);
          }
          if (value?.byteLength) {
            state.totalBytes += value.byteLength;
            received += value.byteLength;
            state.lastDataAt = performance.now();
            if (state.speedLimit > 0) {
              const workerBytesPerSecond = (state.speedLimit * 1e6 / 8) / Math.max(1, state.threads);
              const expectedMs = received / workerBytesPerSecond * 1000;
              const actualMs = performance.now() - throttleStarted;
              if (expectedMs > actualMs + 10) await wait(Math.min(250, expectedMs - actualMs));
            }
          }
        }
        await reader.cancel().catch(() => {});
        retry = 0;
        await wait((workerId * 13 + requestCycle * 17) % 37);
      } catch (error) {
        if (signal.aborted || !state.running) return;
        retry += 1;
        handleNodeFailure(nodeId, error);
        if (!state.autoRetry && retry >= 3) return;
        await wait(Math.min(4000, 450 * (2 ** Math.min(retry, 3))));
      }
    }
  }

  function handleNodeFailure(nodeId, error) {
    state.pendingDownloadFailures = Math.min(1000000, state.pendingDownloadFailures + 1);
    const failures = (state.failureCounts.get(nodeId) || 0) + 1;
    state.failureCounts.set(nodeId, failures);
    if (failures >= Math.min(Math.max(3, state.threads), 12)) {
      setHealth(nodeId, { status: 'bad', latency: null, error: error?.message || '下载失败' });
      scheduleFallback(nodeId);
    }
  }

  function scheduleFallback(failedId) {
    if (!state.autoFallback || state.fallbackScheduled || !state.running || failedId !== state.selectedId) return;
    if (Date.now() < state.manualSelectionUntil) return;
    const generation = state.selectionGeneration;
    state.fallbackScheduled = true;
    state.fallbackTimer = setTimeout(() => {
      state.fallbackScheduled = false;
      state.fallbackTimer = null;
      if (!state.running || state.selectedId !== failedId || state.selectionGeneration !== generation) return;
      const nodes = allNodes();
      const currentIndex = nodes.findIndex((node) => node.id === failedId);
      const ordered = [...nodes.slice(currentIndex + 1), ...nodes.slice(0, currentIndex)]
        .filter((node) => node.usage !== 'short');
      const fallback = ordered.find((node) => healthFor(node.id).status === 'good') || ordered[0];
      if (!fallback) return;
      toast(`${getNode(failedId).name} 连续失败，已切换到 ${fallback.name}`);
      selectNode(fallback.id, { silent: true });
    }, 1100);
  }

  function cancelScheduledFallback() {
    if (state.fallbackTimer !== null) clearTimeout(state.fallbackTimer);
    state.fallbackTimer = null;
    state.fallbackScheduled = false;
  }

  function recordLedger(bytes) {
    if (bytes <= 0) return;
    const dayKey = localDateKey();
    const hourKey = localHourKey();
    state.dailyLedger[dayKey] = (Number(state.dailyLedger[dayKey]) || 0) + bytes;
    state.hourlyLedger[hourKey] = (Number(state.hourlyLedger[hourKey]) || 0) + bytes;
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 45);
    Object.keys(state.dailyLedger).forEach((key) => { if (key < localDateKey(cutoff)) delete state.dailyLedger[key]; });
    const hourCutoff = new Date(Date.now() - 8 * 86400000);
    Object.keys(state.hourlyLedger).forEach((key) => { if (key < localHourKey(hourCutoff)) delete state.hourlyLedger[key]; });
    localStorage.setItem(STORAGE.dailyLedger, JSON.stringify(state.dailyLedger));
    localStorage.setItem(STORAGE.hourlyLedger, JSON.stringify(state.hourlyLedger));
  }

  function updateStats() {
    const now = performance.now();
    const seconds = Math.max(.1, (now - state.lastTickAt) / 1000);
    const byteDelta = Math.max(0, state.totalBytes - state.lastTickBytes);
    const fresh = state.running && now - state.lastDataAt < 1800;
    state.currentMbps = fresh ? (byteDelta * 8) / (seconds * 1e6) : 0;
    if (!Number.isFinite(state.currentMbps)) state.currentMbps = 0;
    if (state.currentMbps > 0) state.lastBandwidthMbps = state.currentMbps;
    state.peakMbps = Math.max(state.peakMbps, state.currentMbps);
    state.lastTickAt = now;
    state.lastTickBytes = state.totalBytes;
    if (byteDelta > 0) state.pendingLedgerBytes += byteDelta;

    if (state.running) {
      const activeNode = getNode();
      if (activeNode.usage === 'short' && Date.now() - state.nodeStartedAt >= 120000) {
        const fallback = allNodes().find((node) => node.usage !== 'short' && healthFor(node.id).status === 'good')
          || allNodes().find((node) => node.usage !== 'short');
        if (fallback && fallback.id !== activeNode.id) {
          toast(`${activeNode.name} 已完成 2 分钟短测，自动切换到 ${fallback.name}`);
          selectNode(fallback.id, { silent: true });
        }
      }
      state.totalOnlineSeconds += seconds;
      const elapsedSeconds = Math.max(1, (Date.now() - state.sessionStartedAt) / 1000);
      state.averageMBps = ((state.totalBytes - state.sessionStartBytes) / elapsedSeconds) / (1024 ** 2);
      state.speedHistory.push(state.currentMbps);
      if (state.speedHistory.length > 240) state.speedHistory.shift();
    }
    if (!state.running || now - state.lastPersistenceAt >= 1000) flushStatsPersistence(now);
    renderMetrics();
  }

  function flushStatsPersistence(now = performance.now()) {
    if (state.pendingLedgerBytes > 0) {
      recordLedger(state.pendingLedgerBytes);
      state.pendingLedgerBytes = 0;
    }
    localStorage.setItem(STORAGE.total, String(Math.floor(state.totalBytes)));
    localStorage.setItem(STORAGE.onlineSeconds, String(Math.floor(state.totalOnlineSeconds)));
    state.lastPersistenceAt = now;
  }

  function paintVisibleMetrics() {
    const total = formatBytes(state.metricDisplayTotalBytes);
    const average = averageSpeedNumber(state.metricDisplayAverageMbps);
    const bandwidth = formatSpeed(state.metricDisplayBandwidthMbps);
    if ($('#totalValue').textContent !== total.value) $('#totalValue').textContent = total.value;
    if ($('#totalUnit').textContent !== total.unit) $('#totalUnit').textContent = total.unit;
    if ($('#averageValue').textContent !== average) $('#averageValue').textContent = average;
    if ($('#averageUnit').textContent !== SPEED_UNITS.MBps.label) $('#averageUnit').textContent = SPEED_UNITS.MBps.label;
    if ($('#peakValue').textContent !== bandwidth) $('#peakValue').textContent = bandwidth;
  }

  function setVisibleMetricTargets(totalBytes, averageMbps, bandwidthMbps, force = false) {
    state.metricTargetTotalBytes = Math.max(0, totalBytes);
    state.metricTargetAverageMbps = Math.max(0, averageMbps);
    state.metricTargetBandwidthMbps = Math.max(0, bandwidthMbps);
    if (!state.metricMotionReady || state.reducedMotion || force) {
      state.metricDisplayTotalBytes = state.metricTargetTotalBytes;
      state.metricDisplayAverageMbps = state.metricTargetAverageMbps;
      state.metricDisplayBandwidthMbps = state.metricTargetBandwidthMbps;
      state.metricMotionReady = true;
    }
    paintVisibleMetrics();
  }

  function approachMetric(current, target, elapsedMs, riseMs, fallMs) {
    if (!Number.isFinite(current)) return target;
    const responseMs = target >= current ? riseMs : fallMs;
    const next = current + (target - current) * (1 - Math.exp(-elapsedMs / responseMs));
    const snapDistance = Math.max(.0005, Math.abs(target) * 1e-10);
    return Math.abs(target - next) <= snapDistance ? target : next;
  }

  function animateVisibleMetrics(elapsedMs, timestamp) {
    if (!state.metricMotionReady) return;
    if (state.reducedMotion) {
      state.metricDisplayTotalBytes = state.metricTargetTotalBytes;
      state.metricDisplayAverageMbps = state.metricTargetAverageMbps;
      state.metricDisplayBandwidthMbps = state.metricTargetBandwidthMbps;
    } else {
      state.metricDisplayTotalBytes = approachMetric(state.metricDisplayTotalBytes, state.metricTargetTotalBytes, elapsedMs, 105, 90);
      state.metricDisplayAverageMbps = approachMetric(state.metricDisplayAverageMbps, state.metricTargetAverageMbps, elapsedMs, 125, 190);
      state.metricDisplayBandwidthMbps = approachMetric(state.metricDisplayBandwidthMbps, state.metricTargetBandwidthMbps, elapsedMs, 90, 165);
    }
    if (timestamp - state.lastMetricPaint >= 15) {
      state.lastMetricPaint = timestamp;
      paintVisibleMetrics();
    }
  }

  function renderMetrics(forceVisible = false) {
    const totalBytes = displayTotalBytes();
    const sessionBytes = demoSessionBytes();
    const month = monthBytes();
    const today = todayBytes();
    const duration = state.running ? Date.now() - state.sessionStartedAt : state.demo ? ((18 * 3600 + 42 * 60 + 16) * 1000) : 0;
    const goalBytes = state.goalTB * TB;
    const percent = clamp(totalBytes / goalBytes * 100, 0, 100);
    const remaining = Math.max(0, goalBytes - totalBytes);
    const bytesPerSecond = state.currentMbps * 1e6 / 8;
    const demoMbps = state.demo && !state.running ? 326.8 : state.currentMbps;
    const averageMbps = state.demo && !state.running ? 326.8 : state.averageMBps * 8 * (1024 ** 2) / 1e6;
    const bandwidthMbps = state.demo && !state.running ? 612.3 : state.running ? state.currentMbps : state.pausedBandwidthMbps;
    const etaSeconds = demoMbps > 0 ? remaining / (demoMbps * 1e6 / 8) : Infinity;

    setVisibleMetricTargets(totalBytes, averageMbps, bandwidthMbps, forceVisible);
    $('#todayValue').textContent = formatBytes(today).text;
    $('#monthValue').textContent = formatBytes(month).text;
    $('#sessionValue').textContent = formatBytes(sessionBytes).text;
    $('#tripSessionValue').textContent = formatBytes(sessionBytes).text;
    $('#tripMonthValue').textContent = formatBytes(month).text;
    $('#durationValue').textContent = formatDuration(duration);
    $('#goalLabel').textContent = `${state.goalTB} TB`;
    $('#goalRemaining').textContent = formatBytes(remaining).text;
    $('#goalPercent').textContent = `${percent.toFixed(percent >= 10 ? 1 : 2)}%`;
    $('#etaValue').textContent = formatEta(etaSeconds);
    $('#etaSub').textContent = Number.isFinite(etaSeconds) ? `按 ${formatSpeed(demoMbps)} 估算` : '等待实时速度';
    $('#bandwidthValue').textContent = formatSpeed(averageMbps);
    $('#minuteProjection').textContent = `每分钟 ${formatBytes(bytesPerSecond * 60, 1).text}`;
    $('#hourProjection').textContent = `每小时 ${formatBytes(bytesPerSecond * 3600, 1).text}`;
    $('#shareMonthValue').textContent = formatBytes(month).text;
    $('#shareTotalValue').textContent = formatBytes(totalBytes).text;
    $('#shareDurationValue').textContent = formatDuration(duration);
    $('#standbyTotal').textContent = formatBytes(totalBytes).text;
    $('#standbyAverage').textContent = formatSpeed(averageMbps);
    $('#standbyBandwidth').textContent = formatSpeed(bandwidthMbps);

    const firstSeen = localStorage.getItem(STORAGE.firstSeen);
    $('#totalSince').textContent = firstSeen ? `自 ${new Date(firstSeen).toLocaleDateString('zh-CN')} 开始累计` : '首次启动后开始累计真实流量';
    const monthStart = new Date();
    monthStart.setDate(1);
    $('#monthRange').textContent = `${monthStart.toLocaleDateString('zh-CN')} 至今`;
    $('#todayDate').textContent = new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' });

    const motionNow = performance.now();
    if (state.charts.goalChart && (forceVisible || motionNow - state.lastGoalChartUpdate >= 1000)) {
      state.lastGoalChartUpdate = motionNow;
      updateGoalChart(percent);
    }
  }

  function saveHistory(bytes, duration) {
    state.history.unshift({ id: Date.now(), node: getNode().name, bytes, duration, averageMBps: (bytes / Math.max(1, duration / 1000)) / (1024 ** 2), createdAt: new Date().toISOString() });
    state.history = state.history.slice(0, 20);
    localStorage.setItem(STORAGE.history, JSON.stringify(state.history));
    renderHistory();
  }

  function renderHistory() {
    const container = $('#historyList');
    container.replaceChildren();
    if (!state.history.length) { container.innerHTML = '<p class="history-empty">还没有消耗记录</p>'; return; }
    state.history.forEach((item) => {
      const row = document.createElement('div');
      row.className = 'history-item';
      row.innerHTML = `<div><strong>${escapeHtml(item.node)}</strong><span>${new Date(item.createdAt).toLocaleString('zh-CN', { hour12: false })}</span></div><div><strong>${formatBytes(item.bytes).text}</strong><span>${formatDuration(item.duration)}</span></div><div><strong>${Number(item.averageMBps).toFixed(2)} MB/s</strong><span>平均速度</span></div>`;
      container.append(row);
    });
  }

  function clearHistory() { state.history = []; localStorage.removeItem(STORAGE.history); renderHistory(); toast('消耗记录已清空'); }

  function savePausedSnapshot() {
    const snapshot = {
      savedAt: Date.now(),
      expiresAt: Date.now() + PAUSED_SNAPSHOT_TTL,
      totalBytes: Math.max(0, Math.floor(state.totalBytes)),
      onlineSeconds: Math.max(0, Math.floor(state.totalOnlineSeconds)),
      averageMBps: Math.max(0, Number(state.averageMBps) || 0),
      bandwidthMbps: Math.max(0, Number(state.pausedBandwidthMbps) || 0),
      nodeId: state.selectedId
    };
    localStorage.setItem(STORAGE.pausedSnapshot, JSON.stringify(snapshot));
    updatePausedSnapshotMeta(snapshot);
  }

  function updatePausedSnapshotMeta(snapshot = readPausedSnapshot()) {
    const meta = $('#pausedSnapshotMeta');
    if (!meta) return;
    if (!snapshot) {
      meta.textContent = '暂无暂停快照；暂停后自动保留 30 天';
      return;
    }
    const saved = new Date(Number(snapshot.savedAt));
    meta.textContent = `保存于 ${saved.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })} · 30 天后自动清除`;
  }

  function resetPausedSnapshot(showToast = true) {
    localStorage.removeItem(STORAGE.pausedSnapshot);
    state.pausedBandwidthMbps = 0;
    state.lastBandwidthMbps = 0;
    state.averageMBps = 0;
    updatePausedSnapshotMeta(null);
    renderMetrics(true);
    if (showToast) toast('上次暂停数据已重置');
  }

  function resetStats() {
    if (!confirm('确定重置累计流量、每日账本和趋势数据吗？此操作无法恢复。')) return;
    state.totalBytes = 0;
    state.totalOnlineSeconds = 0;
    state.sessionStartBytes = 0;
    state.lastTickBytes = 0;
    state.dailyLedger = {};
    state.hourlyLedger = {};
    state.averageMBps = 0;
    state.pausedBandwidthMbps = 0;
    state.lastBandwidthMbps = 0;
    state.pendingLedgerBytes = 0;
    [STORAGE.total, STORAGE.onlineSeconds, STORAGE.dailyLedger, STORAGE.hourlyLedger, STORAGE.firstSeen, STORAGE.pausedSnapshot].forEach((key) => localStorage.removeItem(key));
    updatePausedSnapshotMeta(null);
    renderMetrics(true);
    updateCharts();
    toast('累计流量与账本已重置');
  }

  function backgroundAudioShouldRun() {
    return state.running && $('#backgroundToggle').checked;
  }

  async function enableBackgroundAudio(options = {}) {
    const audio = $('#backgroundAudio');
    const notify = options.notify !== false;
    audio.loop = true;
    audio.muted = false;
    audio.volume = .05;
    if (audio.ended) audio.currentTime = 0;
    try {
      await audio.play();
      return true;
    } catch {
      if (notify) {
        $('#backgroundToggle').checked = false;
        localStorage.setItem(STORAGE.background, 'false');
        updateBackgroundBadge();
        toast('浏览器阻止后台音频，请再次手动开启');
      }
      return false;
    }
  }

  function scheduleBackgroundAudioResume(delay = 350) {
    clearTimeout(backgroundResumeTimer);
    if (!backgroundAudioShouldRun()) return;
    backgroundResumeTimer = setTimeout(() => {
      if (backgroundAudioShouldRun() && $('#backgroundAudio').paused) enableBackgroundAudio({ notify: false });
    }, delay);
  }

  function updateBackgroundBadge() {
    const enabled = $('#backgroundToggle').checked;
    $('#backgroundBadge').classList.toggle('is-off', !enabled);
    $('#backgroundBadge').innerHTML = enabled ? '<i class="ri-checkbox-circle-line" aria-hidden="true"></i>后台运行' : '<i class="ri-close-circle-line" aria-hidden="true"></i>后台关闭';
  }

  function renderScreenWakeStatus(mode, message) {
    const status = $('#standbyWakeStatus');
    if (!status) return;
    status.classList.toggle('is-active', mode === 'active');
    status.classList.toggle('is-limited', mode === 'limited');
    status.innerHTML = `<i class="${mode === 'active' ? 'ri-sun-line' : 'ri-error-warning-line'}" aria-hidden="true"></i><span>${escapeHtml(message)}</span>`;
  }

  async function enableScreenWake() {
    renderScreenWakeStatus('', '正在开启亮屏保持');
    if (!screenWakeController) {
      state.screenWakeActive = false;
      renderScreenWakeStatus('limited', '当前浏览器不支持亮屏保持');
      return false;
    }
    try {
      await screenWakeController.enable();
      state.screenWakeActive = true;
      renderScreenWakeStatus('active', '亮屏保持已开启');
      return true;
    } catch {
      state.screenWakeActive = false;
      renderScreenWakeStatus('limited', '系统未允许亮屏保持');
      return false;
    }
  }

  function disableScreenWake() {
    if (screenWakeController) {
      try { screenWakeController.disable(); } catch { /* 退出待机不应被亮屏接口阻断 */ }
    }
    state.screenWakeActive = false;
  }

  function applyTheme(theme) {
    state.theme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.theme = state.theme;
    localStorage.setItem(STORAGE.theme, state.theme);
    const favicon = $('#siteFavicon');
    if (favicon) favicon.href = '/favicon.ico?v=20260910-gray-cloud-2';
    document.querySelectorAll('[data-main-theme]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.mainTheme === state.theme));
    });
    $('#lightThemeToggle').checked = state.theme === 'light';
    const switchingToDark = state.theme === 'light';
    $('#themeButton').innerHTML = switchingToDark ? '<i class="ri-moon-line" aria-hidden="true"></i>' : '<i class="ri-sun-line" aria-hidden="true"></i>';
    $('#themeButton').setAttribute('aria-label', switchingToDark ? '切换到夜间模式' : '切换到白天模式');
    $('#themeButton').title = switchingToDark ? '夜间模式' : '白天模式';
    state.gaugeOptionKey = '';
    setTimeout(updateCharts, 20);
  }

  function applySpeedUnit(unit) {
    state.speedUnit = SPEED_UNITS[unit] ? unit : 'mbps';
    localStorage.setItem(STORAGE.speedUnit, state.speedUnit);
    $('#speedUnitSelect').value = state.speedUnit;
    $('#gaugeUnit').textContent = speedUnitConfig().label;
    $('#averageUnit').textContent = SPEED_UNITS.MBps.label;
    $('#gaugeValue').textContent = speedNumber(state.displayMbps, 'gauge');
    state.gaugeOptionKey = '';
    renderMetrics();
  }

  function openDialog(id) { const dialog = document.getElementById(id); if (dialog && !dialog.open) dialog.showModal(); }

  async function copyCurrentNodeUrl() {
    const url = getNodePrimaryUrl();
    try {
      await navigator.clipboard.writeText(url);
      toast('当前节点地址已复制');
    } catch {
      toast(url);
    }
  }

  function toggleProjection(force) {
    const popover = $('#projectionPopover');
    const open = typeof force === 'boolean' ? force : popover.hidden;
    popover.hidden = !open;
    $('#projectionButton').setAttribute('aria-expanded', String(open));
  }

  function toggleChartPanel(force) {
    const panel = $('#speedChartPanel');
    const open = typeof force === 'boolean' ? force : !panel.classList.contains('is-open');
    panel.classList.toggle('is-open', open);
    panel.setAttribute('aria-hidden', String(!open));
    $('#chartToggleButton').setAttribute('aria-expanded', String(open));
    $('#chartToggleButton').setAttribute('aria-label', open ? '隐藏速度图表' : '显示速度图表');
    if (open) setTimeout(() => { state.charts.hourChart?.resize(); updateCharts(); }, 30);
  }

  async function toggleStandby(force) {
    const overlay = $('#standbyOverlay');
    const installHint = $('#standbyInstallHint');
    const open = typeof force === 'boolean' ? force : overlay.hidden;
    if (open) {
      overlay.hidden = false;
      installHint.hidden = true;
      document.body.style.overflow = 'hidden';
      const wakePromise = enableScreenWake();
      const currentFullscreen = document.fullscreenElement || document.webkitFullscreenElement;
      if (currentFullscreen) {
        await wakePromise;
        return;
      }
      const requestFullscreen = overlay.requestFullscreen || overlay.webkitRequestFullscreen;
      const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
      if (!requestFullscreen) {
        installHint.hidden = standalone;
        toast(standalone ? '已进入全屏待机' : '从主屏幕打开可隐藏浏览器底栏');
        await wakePromise;
        return;
      }
      try {
        await requestFullscreen.call(overlay, { navigationUI: 'hide' });
      } catch {
        installHint.hidden = standalone;
        toast(standalone ? '已进入全屏待机' : '浏览器未开放真全屏，请按底部提示操作');
      }
      await wakePromise;
      return;
    }

    const currentFullscreen = document.fullscreenElement || document.webkitFullscreenElement;
    const exitFullscreen = document.exitFullscreen || document.webkitExitFullscreen;
    if (currentFullscreen && exitFullscreen) {
      try { await exitFullscreen.call(document); } catch { /* 全屏状态变化时统一收尾 */ }
    }
    overlay.hidden = true;
    installHint.hidden = true;
    document.body.style.overflow = '';
    disableScreenWake();
  }

  function syncStandbyFullscreen() {
    const overlay = $('#standbyOverlay');
    const currentFullscreen = document.fullscreenElement || document.webkitFullscreenElement;
    if (!currentFullscreen && !overlay.hidden) {
      overlay.hidden = true;
      document.body.style.overflow = '';
      disableScreenWake();
    }
  }

  function downloadSpeedChart() {
    const chart = state.charts.hourChart;
    if (!chart) return;
    const anchor = document.createElement('a');
    anchor.href = chart.getDataURL({ type: 'png', pixelRatio: 2, backgroundColor: chartColors().surface });
    anchor.download = `network-panel-speed-${localDateKey()}.png`;
    anchor.click();
  }

  async function measureNetworkLatency(sampleCount = 1) {
    const samples = [];
    for (let index = 0; index < sampleCount; index += 1) {
      const started = performance.now();
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      try {
        const isMainland = state.visitorCountryCode === 'CN';
        const response = await fetch(isMainland
          ? 'https://connectivitycheck.platform.hicloud.com/generate_204'
          : 'https://cp.cloudflare.com/cdn-cgi/trace', {
          method: isMainland ? 'HEAD' : 'GET',
          cache: 'no-store',
          mode: isMainland ? 'no-cors' : 'cors',
          referrerPolicy: 'no-referrer',
          signal: controller.signal
        });
        if (!isMainland) await response.text();
        samples.push(Math.max(1, Math.round(performance.now() - started)));
      } catch { /* 单次失败继续采样 */ }
      finally { clearTimeout(timeout); }
      if (index < sampleCount - 1) await wait(60);
    }
    if (!samples.length) return null;
    samples.sort((a, b) => a - b);
    return samples[Math.floor(samples.length / 2)];
  }

  function renderVisitorLatency(latency, stale = false, measuredAt = Date.now()) {
    const badge = $('.visitor-latency');
    if (latency === null) {
      const bucket = state.latencyChannels[selectedVisitorLatencyChannel()];
      if (!bucket.history.length) $('#visitorLatency').textContent = '超时';
      badge.title = stale ? '刷新失败，显示上次测量结果' : '网络延迟测量超时';
      return;
    }
    $('#visitorLatency').textContent = `${latency}ms`;
    badge.dataset.sampledAt = String(measuredAt);
    badge.title = stale ? '实时刷新失败，显示最近一次结果' : `网络实时延迟 · 独立持续测量 · ${new Date(measuredAt).toLocaleTimeString('zh-CN', { hour12: false })}`;
  }

  function selectedVisitorLatencyChannel() {
    return state.visitorCountryCode === 'CN' ? 'mainland' : 'cloudflare';
  }

  function renderSelectedVisitorLatency(stale = false) {
    const bucket = state.latencyChannels[selectedVisitorLatencyChannel()];
    const sorted = [...bucket.history].sort((a, b) => a - b);
    const latency = sorted.length ? sorted[Math.floor(sorted.length / 2)] : null;
    renderVisitorLatency(latency, stale || !bucket.latestAt, bucket.latestAt || Date.now());
  }

  function applyVisitorLatencySample(measured, measuredAt = Date.now(), sequence = 0, channel = selectedVisitorLatencyChannel()) {
    if (!Number.isFinite(measured) || measured < 0) return null;
    const bucket = state.latencyChannels[channel];
    if (!bucket) return null;
    if (sequence && sequence <= bucket.sequence) return null;
    if (measuredAt && Date.now() - measuredAt > 2500) return null;
    if (sequence) bucket.sequence = sequence;
    bucket.latestAt = measuredAt;
    bucket.history.push(measured);
    if (bucket.history.length > 5) bucket.history.shift();
    const sorted = [...bucket.history].sort((a, b) => a - b);
    const latency = sorted[Math.floor(sorted.length / 2)];
    if (channel !== selectedVisitorLatencyChannel()) return latency;
    renderVisitorLatency(latency, false, measuredAt);
    return latency;
  }

  async function refreshVisitorLatency(sampleCount = 1) {
    if (state.latencyMeasuring || document.visibilityState === 'hidden') return null;
    state.latencyMeasuring = true;
    try {
      const measured = await measureNetworkLatency(sampleCount);
      if (measured === null) {
        renderSelectedVisitorLatency(true);
        return null;
      }
      return applyVisitorLatencySample(measured);
    } finally {
      state.latencyMeasuring = false;
    }
  }

  function startVisitorLatencyFallback() {
    clearInterval(state.latencyTimer);
    refreshVisitorLatency();
    state.latencyTimer = setInterval(refreshVisitorLatency, 1000);
    clearInterval(state.visitorIdentityTimer);
    pollVisitorAccessIp();
    state.visitorIdentityTimer = setInterval(pollVisitorAccessIp, 5000);
  }

  function requestVisitorLatencySample() {
    if (state.latencyWorker) state.latencyWorker.postMessage({ type: 'probe' });
    else refreshVisitorLatency();
  }

  function startVisitorLatencyPolling() {
    clearInterval(state.latencyTimer);
    state.latencyTimer = null;
    if (!state.latencyWorker && !state.latencyWorkerFailed && 'Worker' in window) {
      try {
        const worker = new Worker('latency-worker.js?v=20260825-2');
        worker.addEventListener('message', (event) => {
          const sample = event.data || {};
          if (sample.type === 'sample') {
            applyVisitorLatencySample(sample.latency, sample.measuredAt, sample.sequence, sample.channel);
            if (sample.ip) observeVisitorIp(sample.ip, 'cloudflare');
          } else if (sample.type === 'identity') {
            observeVisitorIp(sample.ip, 'access');
          } else if (sample.type === 'failure') {
            const bucket = state.latencyChannels[sample.channel];
            if (sample.channel === selectedVisitorLatencyChannel() && bucket && Date.now() - bucket.latestAt > 4000) {
              renderSelectedVisitorLatency(true);
            }
          }
        });
        worker.addEventListener('error', (event) => {
          event.preventDefault();
          worker.terminate();
          if (state.latencyWorker === worker) state.latencyWorker = null;
          state.latencyWorkerFailed = true;
          startVisitorLatencyFallback();
        });
        state.latencyWorker = worker;
        clearInterval(state.visitorIdentityTimer);
        state.visitorIdentityTimer = null;
      } catch {
        state.latencyWorkerFailed = true;
      }
    }
    if (state.latencyWorker) {
      state.latencyWorker.postMessage({ type: 'start' });
    } else {
      startVisitorLatencyFallback();
    }
  }

  const VISITOR_GEO_PROVIDERS = [
    { id: 'geocn', label: 'GeoCN', url: (ip) => `https://ip.netart.cn/${ip ? `?ip=${encodeURIComponent(ip)}` : ''}` },
    { id: 'ipwhois', label: 'IPWhois', url: (ip) => `https://ipwho.is/${ip ? encodeURIComponent(ip) : ''}` },
    { id: 'geojs', label: 'GeoJS', url: (ip) => ip ? `https://get.geojs.io/v1/ip/geo/${encodeURIComponent(ip)}.json` : 'https://get.geojs.io/v1/ip/geo.json' },
    { id: 'ipapi-is', label: 'ipapi.is', url: (ip) => `https://api.ipapi.is/${ip ? `?q=${encodeURIComponent(ip)}` : ''}` }
  ];

  function localizedCountry(code, fallback = '') {
    const countryCode = String(code || '').trim().toUpperCase();
    if (!countryCode) return String(fallback || '').trim();
    try { return new Intl.DisplayNames(['zh-CN'], { type: 'region' }).of(countryCode) || fallback || countryCode; }
    catch { return String(fallback || countryCode).trim(); }
  }

  function normalizeAsn(value) {
    const asn = String(value || '').trim();
    if (!asn) return '';
    return /^AS/i.test(asn) ? asn.toUpperCase() : `AS${asn}`;
  }

  function normalizeVisitorGeo(providerId, data = {}) {
    let record;
    if (providerId === 'geocn') {
      record = {
        ip: data.ip,
        countryCode: data.country?.code || data.registered_country?.code,
        country: data.country?.name || data.registered_country?.name,
        region: data.subdivision,
        city: data.city,
        area: data.area,
        asn: data.as?.number,
        organization: data.as?.name || data.as?.info
      };
    } else if (providerId === 'ipwhois') {
      if (data.success === false) throw new Error(data.message || 'IPWhois 查询失败');
      record = {
        ip: data.ip,
        countryCode: data.country_code,
        country: localizedCountry(data.country_code, data.country),
        region: data.region,
        city: data.city,
        asn: data.connection?.asn,
        organization: data.connection?.isp || data.connection?.org
      };
    } else if (providerId === 'geojs') {
      record = {
        ip: data.ip,
        countryCode: data.country_code,
        country: localizedCountry(data.country_code, data.country),
        region: data.region,
        city: data.city,
        asn: data.asn,
        organization: data.organization_name || data.organization
      };
    } else {
      if (data.is_bogon) throw new Error('无效公网地址');
      record = {
        ip: data.ip,
        countryCode: data.cc,
        country: localizedCountry(data.cc, data.country),
        region: data.region,
        city: data.city,
        asn: data.asn_num,
        organization: data.asn_org || data.company_name
      };
    }

    const ip = String(record.ip || '').trim();
    if (!ip || ip === 'undefined' || ip === 'null') throw new Error('数据源未返回公网 IP');
    const places = [record.country, record.region, record.city, record.area]
      .map((value) => String(value || '').trim())
      .filter(Boolean);
    const locationParts = [...new Set(places)];
    return {
      ip,
      countryCode: String(record.countryCode || '').trim().toUpperCase(),
      location: locationParts.join(' ') || '位置未知',
      locationParts,
      asn: normalizeAsn(record.asn),
      organization: String(record.organization || '').trim() || '运营商未知'
    };
  }

  function visitorGeoDetailScore(result) {
    return Array.isArray(result?.locationParts) ? result.locationParts.length : 0;
  }

  function retainBestVisitorGeo(result) {
    const cached = state.visitorBestGeo?.ip === result.ip ? state.visitorBestGeo : null;
    const best = cached && visitorGeoDetailScore(cached) > visitorGeoDetailScore(result) ? cached : result;
    state.visitorBestGeo = best;
    return best;
  }

  async function fetchVisitorGeo(ip = '') {
    let bestResult = null;
    for (const provider of VISITOR_GEO_PROVIDERS) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 2600);
      try {
        const response = await fetch(provider.url(ip), {
          cache: 'no-store',
          headers: { Accept: 'application/json' },
          referrerPolicy: 'no-referrer',
          signal: controller.signal
        });
        if (!response.ok) throw new Error(`${provider.label} HTTP ${response.status}`);
        const data = await response.json();
        const result = { ...normalizeVisitorGeo(provider.id, data), source: provider.label };
        if (!bestResult || visitorGeoDetailScore(result) > visitorGeoDetailScore(bestResult)) bestResult = result;
        if (visitorGeoDetailScore(result) >= 2) return bestResult;
      } catch { /* 仅在当前数据源失败或超时后尝试下一家 */ }
      finally { clearTimeout(timeout); }
    }
    if (bestResult) return bestResult;
    throw new Error('所有网络位置数据源均不可用');
  }

  function normalizeObservedIp(value) {
    const ip = String(value || '').trim();
    return ip.length <= 64 && /^[0-9a-f:.]+$/i.test(ip) ? ip : '';
  }

  async function fetchVisitorAccessIp() {
    const response = await fetch(`visitor-network.php?t=${Date.now()}`, {
      cache: 'no-store',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
      referrerPolicy: 'no-referrer'
    });
    if (!response.ok) throw new Error(`IP HTTP ${response.status}`);
    const data = await response.json();
    const ip = normalizeObservedIp(data?.ip);
    if (!data?.ok || !ip) throw new Error('未返回有效公网 IP');
    return ip;
  }

  async function pollVisitorAccessIp() {
    if (document.visibilityState === 'hidden') return;
    try { observeVisitorIp(await fetchVisitorAccessIp(), 'access'); }
    catch { /* Cloudflare trace and manual refresh remain available. */ }
  }

  function observeVisitorIp(value, source = 'fallback') {
    const ip = normalizeObservedIp(value);
    if (!ip) return;
    if (source === 'access') state.visitorAccessIpLatestAt = Date.now();
    else if (Date.now() - state.visitorAccessIpLatestAt < 6000) return;
    if (ip === state.visitorDetectedIp) return;
    state.visitorDetectedIp = ip;
    if (ip === state.visitorResolvedIp) {
      state.visitorPendingIp = '';
      return;
    }
    state.visitorPendingIp = ip;
    processPendingVisitorIp();
  }

  async function processPendingVisitorIp() {
    if (state.visitorLoading || !state.visitorPendingIp) return;
    const ip = state.visitorPendingIp;
    state.visitorPendingIp = '';
    const succeeded = await loadVisitorInfo({ ip, silent: Boolean($('#visitorIp').dataset.ip) });
    if (!succeeded && state.visitorDetectedIp === ip && state.visitorResolvedIp !== ip) {
      clearTimeout(state.visitorGeoRetryTimer);
      state.visitorGeoRetryTimer = setTimeout(() => {
        state.visitorPendingIp = ip;
        processPendingVisitorIp();
      }, 3000);
    }
  }

  async function refreshVisitorNetworkNow() {
    requestVisitorLatencySample();
    try { return loadVisitorInfo({ ip: await fetchVisitorAccessIp() }); }
    catch { return loadVisitorInfo(); }
  }

  async function loadVisitorInfo(options = {}) {
    const requestedIp = normalizeObservedIp(options?.ip);
    const silent = Boolean(options?.silent);
    if (state.visitorLoading) {
      if (requestedIp) state.visitorPendingIp = requestedIp;
      return false;
    }
    state.visitorLoading = true;
    const refreshButton = $('#visitorRefreshButton');
    if (!silent) {
      refreshButton.disabled = true;
      refreshButton.classList.add('is-loading');
      refreshButton.setAttribute('aria-busy', 'true');
    }
    if (!silent && !$('#visitorIp').dataset.ip) {
      $('#visitorLocation').textContent = '正在查询网络位置';
      $('#visitorAsn').textContent = '多源网络信息';
    }
    if (!silent) $('#visitorSource').textContent = '正在选择可用数据源';
    requestVisitorLatencySample();

    try {
      const result = retainBestVisitorGeo(await fetchVisitorGeo(requestedIp));
      $('#visitorIpValue').textContent = result.ip;
      $('#visitorIp').disabled = false;
      $('#visitorIp').title = `点击复制 ${result.ip}`;
      $('#visitorLocation').textContent = result.location;
      $('#visitorAsn').textContent = [result.asn, result.organization].filter(Boolean).join(' · ');
      $('#visitorAsn').title = [result.asn, result.organization].filter(Boolean).join(' · ');
      $('#visitorSource').textContent = result.source;
      $('#visitorIp').dataset.ip = result.ip;
      state.visitorLocation = result.location === '位置未知' ? '' : result.location;
      state.visitorOperator = result.organization === '运营商未知' ? '' : result.organization;
      const countryChanged = state.visitorCountryCode !== result.countryCode;
      state.visitorCountryCode = result.countryCode;
      state.visitorResolvedIp = result.ip;
      if (!state.visitorDetectedIp) state.visitorDetectedIp = result.ip;
      if (state.visitorPendingIp === result.ip) state.visitorPendingIp = '';
      if (countryChanged) {
        renderSelectedVisitorLatency();
        updateSelectedNodeMeta();
        if (state.running && state.selectedId === 'smart-auto' && state.activeDownloadProfile !== smartProfileKey()) restartWorkers();
      }
      return true;
    } catch {
      if (!silent) {
        state.visitorLocation = '';
        state.visitorOperator = '';
        delete $('#visitorIp').dataset.ip;
        $('#visitorIp').disabled = true;
        $('#visitorIp').title = '当前 IP 暂不可用';
        $('#visitorIpValue').textContent = '查询暂不可用';
        $('#visitorLocation').textContent = '网络位置暂不可用';
        $('#visitorAsn').textContent = `已尝试 ${VISITOR_GEO_PROVIDERS.length} 个数据源`;
        $('#visitorSource').textContent = '点击刷新重试';
      }
      return false;
    } finally {
      state.visitorLoading = false;
      if (!silent) {
        refreshButton.disabled = false;
        refreshButton.classList.remove('is-loading');
        refreshButton.removeAttribute('aria-busy');
      }
      if (state.visitorPendingIp && state.visitorPendingIp !== state.visitorResolvedIp) {
        queueMicrotask(processPendingVisitorIp);
      }
    }
  }

  async function copyVisitorIp() {
    const ip = $('#visitorIp').dataset.ip;
    if (!ip) return;
    const button = $('#visitorIp');
    const hint = button.querySelector('.visitor-ip-tip small');
    button.classList.add('is-open');
    try {
      await navigator.clipboard.writeText(ip);
      hint.textContent = '已复制';
      toast(`IP ${ip} 已复制`);
    } catch {
      hint.textContent = '当前 IP';
      toast(`当前 IP：${ip}`);
    }
    clearTimeout(button.hideTimer);
    button.hideTimer = setTimeout(() => {
      button.classList.remove('is-open');
      hint.textContent = '点击复制';
    }, 2200);
  }

  function chartColors() {
    const styles = getComputedStyle(document.documentElement);
    const get = (name) => styles.getPropertyValue(name).trim();
    return { text: get('--text'), muted: get('--muted'), muted2: get('--muted-2'), border: get('--border'), borderStrong: get('--border-strong'), surface: get('--surface'), blue: get('--blue'), green: get('--green') };
  }

  function initCharts() {
    requestAnimationFrame(animateGauge);
    if (!window.echarts) { setGlobalStatus('error', '图表组件加载失败'); return; }
    ['speedGauge', 'goalChart', 'hourChart', 'todayChart', 'weekChart'].forEach((id) => { state.charts[id] = echarts.init(document.getElementById(id), null, { renderer: 'canvas' }); });
    updateCharts();
  }

  function gaugeOption(value) {
    const c = chartColors();
    return {
      animation: false,
      series: [{
        type: 'gauge', startAngle: 205, endAngle: -25, min: 0, max: state.gaugeScale, splitNumber: 5, center: ['50%', '76%'], radius: '124%',
        axisLine: { lineStyle: { width: 13, color: [[1, c.border]] } },
        progress: { show: true, roundCap: true, width: 13, itemStyle: { color: c.blue, shadowBlur: state.running ? 10 : 0, shadowColor: c.blue } },
        pointer: { show: false },
        anchor: { show: false },
        axisTick: { distance: -22, length: 5, lineStyle: { color: c.muted2, width: 1 } },
        splitLine: { distance: -25, length: 11, lineStyle: { color: c.muted, width: 2 } },
        axisLabel: { distance: -47, color: c.muted, fontSize: 10, formatter: (v) => formatGaugeAxis(v) },
        title: { show: false }, detail: { show: false }, data: [{ value }]
      }]
    };
  }

  function animateGauge(timestamp) {
    const elapsedMs = state.lastGaugeFrame ? Math.min(50, Math.max(8, timestamp - state.lastGaugeFrame)) : 16.67;
    state.lastGaugeFrame = timestamp;
    const actual = state.demo && !state.running ? 326.8 : state.currentMbps;
    const scales = [1000, 2000, 5000, 10000];
    const wantedScale = scales.find((scale) => scale >= Math.max(1000, actual * 1.18)) || 10000;
    if (wantedScale > state.gaugeScale) state.gaugeScale = wantedScale;
    let target = actual;
    if (state.running && state.gaugeStartedAt && !state.reducedMotion) {
      const age = timestamp - state.gaugeStartedAt;
      const sweepPeak = state.gaugeScale * .72;
      if (age < 820) {
        const progress = clamp(age / 820, 0, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        target = Math.max(actual, sweepPeak * eased);
      } else if (age < 1480) {
        const progress = clamp((age - 820) / 660, 0, 1);
        const eased = progress * progress * (3 - 2 * progress);
        target = sweepPeak + (actual - sweepPeak) * eased;
      }
    }
    if (state.reducedMotion) state.displayMbps = target;
    else {
      const responseMs = state.running ? 240 : 190;
      const alpha = 1 - Math.exp(-elapsedMs / responseMs);
      state.displayMbps = Math.max(0, state.displayMbps + (target - state.displayMbps) * alpha);
      if (!state.running && target === 0 && state.displayMbps < .03) state.displayMbps = 0;
    }
    animateVisibleMetrics(elapsedMs, timestamp);
    const displayText = speedNumber(state.displayMbps, 'gauge');
    if ($('#gaugeValue').textContent !== displayText) $('#gaugeValue').textContent = displayText;
    if (timestamp - state.lastGaugeRender > 250 && state.charts.speedGauge) {
      state.lastGaugeRender = timestamp;
      const optionKey = `${state.theme}-${state.speedUnit}-${state.gaugeScale}-${state.running}`;
      if (optionKey !== state.gaugeOptionKey) {
        state.gaugeOptionKey = optionKey;
        state.charts.speedGauge.setOption(gaugeOption(state.displayMbps), true);
      } else {
        state.charts.speedGauge.setOption({ series: [{ data: [{ value: state.displayMbps }] }] }, { lazyUpdate: true, silent: true });
      }
    }
    requestAnimationFrame(animateGauge);
  }

  function updateGoalChart(percent) {
    const chart = state.charts.goalChart;
    if (!chart) return;
    const c = chartColors();
    chart.setOption({ animationDuration: state.reducedMotion ? 0 : 700, series: [{ type: 'gauge', startAngle: 90, endAngle: -270, radius: '93%', pointer: { show: false }, progress: { show: true, roundCap: true, width: 10, itemStyle: { color: c.green } }, axisLine: { lineStyle: { width: 10, color: [[1, c.border]] } }, axisTick: { show: false }, splitLine: { show: false }, axisLabel: { show: false }, detail: { show: false }, data: [{ value: percent }] }] }, true);
  }

  function lastDays(count) {
    return Array.from({ length: count }, (_, index) => { const date = new Date(); date.setDate(date.getDate() - (count - 1 - index)); return date; });
  }
  function lastHours(count) {
    return Array.from({ length: count }, (_, index) => { const date = new Date(Date.now() - (count - 1 - index) * 3600000); return date; });
  }
  function demoWeekValues() { return [2.68, 2.91, 3.12, 2.74, 3.05, 3.34, 3.18].map((v) => v * TB); }

  function updateCharts(liveOnly = false) {
    if (!state.charts.hourChart) return;
    const c = chartColors();
    const base = {
      animationDuration: state.reducedMotion ? 0 : 650,
      grid: { left: 32, right: 7, top: 10, bottom: 24 },
      textStyle: { fontFamily: 'Inter, PingFang SC, Microsoft YaHei, sans-serif' },
      tooltip: { trigger: 'axis', backgroundColor: c.surface, borderColor: c.borderStrong, textStyle: { color: c.text, fontSize: 11 } },
      xAxis: { type: 'category', axisLine: { lineStyle: { color: c.border } }, axisTick: { show: false }, axisLabel: { color: c.muted2, fontSize: 9 } },
      yAxis: { type: 'value', splitNumber: 3, axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: c.muted2, fontSize: 9 }, splitLine: { lineStyle: { color: c.border } } }
    };
    const sampledSpeeds = state.demo && !state.running
      ? Array.from({ length: 60 }, (_, index) => Math.max(0, 326.8 + Math.sin(index / 4) * 34 + Math.sin(index / 9) * 21))
      : state.speedHistory.slice(-60);
    const speedSeries = sampledSpeeds.length
      ? [...Array(Math.max(0, 60 - sampledSpeeds.length)).fill(null), ...sampledSpeeds]
      : Array(60).fill(0);
    state.charts.hourChart.setOption({
      ...base,
      grid: { left: 46, right: 8, top: 12, bottom: 16 },
      xAxis: { ...base.xAxis, data: Array.from({ length: 60 }, () => ''), axisLabel: { show: false } },
      yAxis: {
        ...base.yAxis,
        splitNumber: 5,
        min: 0,
        max: (range) => Math.max(1, Math.ceil(range.max * 1.1)),
        axisLabel: { ...base.yAxis.axisLabel, formatter: (value) => `${formatGaugeAxis(value)} ${speedUnitConfig().label}` },
      },
      series: [{ type: 'line', data: speedSeries, connectNulls: true, showSymbol: false, smooth: .2, lineStyle: { color: c.blue, width: 2 }, areaStyle: { color: 'rgba(64,158,255,.08)' } }]
    }, true);

    if (liveOnly) return;

    const todayHours = Array.from({ length: 24 }, (_, index) => index);
    let cumulative = 0;
    const todayData = todayHours.map((hour) => {
      if (state.demo && !state.running) return +(286.4 * Math.min(1, (hour + 1) / 22) / 1).toFixed(2);
      cumulative += Number(state.hourlyLedger[`${localDateKey()}T${String(hour).padStart(2, '0')}`]) || 0;
      return +(cumulative / 1024 ** 3).toFixed(2);
    });
    state.charts.todayChart.setOption({ ...base, xAxis: { ...base.xAxis, data: todayHours.map((hour) => String(hour).padStart(2, '0')), axisLabel: { ...base.xAxis.axisLabel, interval: 5 } }, series: [{ type: 'line', data: todayData, showSymbol: false, smooth: .25, lineStyle: { color: c.blue, width: 2 }, areaStyle: { color: 'rgba(22,135,255,.10)' } }] }, true);

    const days = lastDays(7);
    const weekBytes = state.demo && !state.running ? demoWeekValues() : days.map((date) => Number(state.dailyLedger[localDateKey(date)]) || 0);
    state.charts.weekChart.setOption({ ...base, xAxis: { ...base.xAxis, data: days.map((date) => `${date.getMonth() + 1}/${date.getDate()}`) }, series: [{ type: 'bar', data: weekBytes.map((value) => +(value / TB).toFixed(2)), barMaxWidth: 18, itemStyle: { color: (params) => params.dataIndex === 6 ? c.blue : c.border, borderRadius: [2, 2, 0, 0] } }] }, true);

    const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayBytes = state.demo && !state.running ? 342.1 * 1024 ** 3 : Number(state.dailyLedger[localDateKey(yesterday)]) || 0;
    const weekTotal = weekBytes.reduce((sum, value) => sum + value, 0);
    const elapsedHours = Math.max(1, new Date().getHours() + new Date().getMinutes() / 60);
    $('#todayProjection').textContent = formatBytes(todayBytes() / elapsedHours * 24).text;
    $('#yesterdayValue').textContent = formatBytes(yesterdayBytes).text;
    $('#weekTotal').textContent = formatBytes(weekTotal).text;
    $('#weekAverage').textContent = formatBytes(weekTotal / 7).text;
  }

  async function shareAchievement() {
    const text = `白云流量消耗面板｜本月 ${formatBytes(monthBytes()).text}｜累计 ${formatBytes(displayTotalBytes()).text}｜目标 ${state.goalTB} TB`;
    if (navigator.share) {
      try { await navigator.share({ title: '白云流量消耗面板', text }); return; } catch (error) { if (error.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(text); toast('流量摘要已复制'); } catch { toast(text); }
  }

  async function reportStats(keepalive) {
    if (state.qa) return;
    const sentFailures = Math.max(0, Math.floor(state.pendingDownloadFailures));
    const nodeId = state.selectedId.startsWith('custom-') ? 'custom' : state.selectedId;
    const payload = {
      clientId: state.clientId,
      totalBytes: Math.floor(state.totalBytes),
      onlineSeconds: Math.floor(state.totalOnlineSeconds),
      bandwidth: Number(state.currentMbps.toFixed(3)),
      avgSpeed: Number(state.averageMBps.toFixed(3)),
      avgSpeedMbps: Number((state.averageMBps * 8 * (1024 ** 2) / 1e6).toFixed(3)),
      operator: state.visitorOperator,
      location: state.visitorLocation,
      countryCode: state.visitorCountryCode,
      nodeId,
      threads: state.threads,
      speedLimit: state.speedLimit,
      downloadFailures: sentFailures
    };
    try {
      const response = await fetch('index.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        credentials: 'same-origin',
        keepalive: Boolean(keepalive)
      });
      if (response.ok && sentFailures > 0) state.pendingDownloadFailures = Math.max(0, state.pendingDownloadFailures - sentFailures);
    } catch { /* 上报失败不打断下载 */ }
  }

  async function responseJson(response) {
    let data = null;
    try { data = await response.json(); } catch { /* 统一转为可读错误 */ }
    if (!response.ok || !data || data.success === false) throw new Error(data?.message || `HTTP ${response.status}`);
    return data;
  }

  function operatorMeta(value) {
    const source = String(value || '').trim();
    const lower = source.toLowerCase();
    if (/移动|china mobile|cmi/.test(lower)) return { label: '移动', className: 'mobile' };
    if (/联通|unicom/.test(lower)) return { label: '联通', className: 'unicom' };
    if (/电信|telecom|chinanet/.test(lower)) return { label: '电信', className: 'telecom' };
    if (/广电|broadcast/.test(lower)) return { label: '广电', className: 'broadcast' };
    return { label: source || '未知', className: '' };
  }

  function rankingValue(row, metric) {
    if (metric === 'average') return `${Number(row.averageMbps || 0).toFixed(2)} Mbps`;
    if (metric === 'online') return formatDuration(Number(row.onlineSeconds || 0) * 1000);
    return formatBytes(Number(row.totalBytes || 0), 0).text.replace(' ', '');
  }

  function shanghaiTodayKey() {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(new Date()).reduce((result, part) => {
      if (part.type !== 'literal') result[part.type] = part.value;
      return result;
    }, {});
    return `${parts.year}-${parts.month}-${parts.day}`;
  }

  function calendarDateKey(date) {
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
  }

  function calendarDate(dateKey) {
    const [year, month, day] = String(dateKey).split('-').map(Number);
    return new Date(Date.UTC(year, month - 1, day || 1));
  }

  function rankingDateText(start, end = '') {
    if (!start) return '选择单日或日期区间';
    const format = (value) => {
      const [year, month, day] = value.split('-').map(Number);
      return `${year}年${month}月${day}日`;
    };
    return !end || end === start ? format(start) : `${format(start)} 至 ${format(end)}`;
  }

  function setRankingCalendarOpen(open) {
    const calendar = $('#rankingCalendar');
    const trigger = $('#rankingDateTrigger');
    calendar.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
    if (!open) return;
    state.rankingDraftStart = state.rankingCustomStart;
    state.rankingDraftEnd = state.rankingCustomEnd && state.rankingCustomEnd !== state.rankingCustomStart
      ? state.rankingCustomEnd
      : '';
    state.rankingCalendarMonth = (state.rankingDraftStart || state.rankingAvailableEnd || shanghaiTodayKey()).slice(0, 7);
    renderRankingCalendar();
  }

  function renderRankingDateTrigger() {
    const active = Boolean(state.rankingCustomStart);
    $('#rankingDateTrigger').classList.toggle('is-active', active);
    $('#rankingDateLabel').textContent = active
      ? rankingDateText(state.rankingCustomStart, state.rankingCustomEnd)
      : '选择单日或日期区间';
  }

  function renderRankingCalendar() {
    const today = shanghaiTodayKey();
    const availableStart = state.rankingAvailableStart;
    const availableEnd = state.rankingAvailableEnd || today;
    const monthKey = state.rankingCalendarMonth || today.slice(0, 7);
    const [year, month] = monthKey.split('-').map(Number);
    const monthStart = new Date(Date.UTC(year, month - 1, 1));
    const leading = (monthStart.getUTCDay() + 6) % 7;
    const gridStart = new Date(monthStart.getTime() - leading * 86400000);
    $('#rankingCalendarTitle').textContent = `${year}年${month}月`;
    const grid = $('#rankingCalendarGrid');
    grid.replaceChildren();
    for (let index = 0; index < 42; index += 1) {
      const date = new Date(gridStart.getTime() + index * 86400000);
      const dateKey = calendarDateKey(date);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'ranking-calendar-day';
      button.textContent = String(date.getUTCDate());
      button.dataset.date = dateKey;
      button.setAttribute('role', 'gridcell');
      button.setAttribute('aria-label', rankingDateText(dateKey));
      if (date.getUTCMonth() !== month - 1) button.classList.add('is-outside');
      if (availableStart && dateKey < availableStart) button.disabled = true;
      if (dateKey > availableEnd || dateKey > today) button.disabled = true;
      const rangeEnd = state.rankingDraftEnd || state.rankingDraftStart;
      if (state.rankingDraftStart && dateKey >= state.rankingDraftStart && dateKey <= rangeEnd) button.classList.add('is-in-range');
      if (dateKey === state.rankingDraftStart) button.classList.add('is-start');
      if (dateKey === rangeEnd && state.rankingDraftEnd) button.classList.add('is-end');
      if (dateKey === today) button.setAttribute('aria-current', 'date');
      button.addEventListener('click', () => selectRankingCalendarDate(dateKey));
      grid.append(button);
    }
    const selectionEnd = state.rankingDraftEnd || state.rankingDraftStart;
    $('#rankingCalendarSelection').textContent = state.rankingDraftStart
      ? rankingDateText(state.rankingDraftStart, selectionEnd)
      : '请选择日期';
    $('#rankingDateApply').disabled = !state.rankingDraftStart;
    const previousMonth = calendarDate(`${year}-${String(month - 1 || 12).padStart(2, '0')}-01`);
    if (month === 1) previousMonth.setUTCFullYear(year - 1, 11, 1);
    const nextMonth = new Date(Date.UTC(year, month, 1));
    $('#rankingCalendarPrevious').disabled = Boolean(availableStart && calendarDateKey(new Date(Date.UTC(previousMonth.getUTCFullYear(), previousMonth.getUTCMonth() + 1, 0))) < availableStart);
    $('#rankingCalendarNext').disabled = calendarDateKey(nextMonth).slice(0, 7) > availableEnd.slice(0, 7);
  }

  function selectRankingCalendarDate(dateKey) {
    if (!state.rankingDraftStart || state.rankingDraftEnd) {
      state.rankingDraftStart = dateKey;
      state.rankingDraftEnd = '';
    } else if (dateKey < state.rankingDraftStart) {
      state.rankingDraftEnd = state.rankingDraftStart;
      state.rankingDraftStart = dateKey;
    } else if (dateKey === state.rankingDraftStart) {
      state.rankingDraftEnd = '';
    } else {
      state.rankingDraftEnd = dateKey;
    }
    renderRankingCalendar();
  }

  function changeRankingCalendarMonth(delta) {
    const current = calendarDate(`${state.rankingCalendarMonth || shanghaiTodayKey().slice(0, 7)}-01`);
    current.setUTCMonth(current.getUTCMonth() + delta, 1);
    state.rankingCalendarMonth = calendarDateKey(current).slice(0, 7);
    renderRankingCalendar();
  }

  function applyRankingCustomDates() {
    if (!state.rankingDraftStart) return;
    state.rankingCustomStart = state.rankingDraftStart;
    state.rankingCustomEnd = state.rankingDraftEnd || state.rankingDraftStart;
    $$('input[name="rankingPeriod"]').forEach((input) => { input.checked = false; });
    $('#rankingPrevious').checked = false;
    $('#rankingPrevious').disabled = true;
    state.rankingPage = 1;
    renderRankingDateTrigger();
    setRankingCalendarOpen(false);
    loadLeaderboard();
  }

  function clearRankingCustomDates(load = true) {
    state.rankingCustomStart = '';
    state.rankingCustomEnd = '';
    state.rankingDraftStart = '';
    state.rankingDraftEnd = '';
    $('#rankingPrevious').disabled = false;
    const day = $('input[name="rankingPeriod"][value="day"]');
    if (day) day.checked = true;
    state.rankingPage = 1;
    renderRankingDateTrigger();
    setRankingCalendarOpen(false);
    if (load) loadLeaderboard();
  }

  function leaderboardPageTokens(page, pageCount) {
    if (pageCount <= 7) return Array.from({ length: pageCount }, (_, index) => index + 1);
    const visible = [...new Set([1, pageCount, page - 1, page, page + 1].filter((value) => value >= 1 && value <= pageCount))]
      .sort((a, b) => a - b);
    const tokens = [];
    visible.forEach((value, index) => {
      if (index && value - visible[index - 1] > 1) tokens.push('ellipsis');
      tokens.push(value);
    });
    return tokens;
  }

  function renderLeaderboardPagination(loading = false) {
    const page = clamp(state.rankingPage, 1, Math.max(1, state.rankingPageCount));
    const pageCount = Math.max(1, state.rankingPageCount);
    const select = $('#rankingPageSize');
    const previous = $('#rankingPrevPage');
    const next = $('#rankingNextPage');
    const numbers = $('#rankingPageNumbers');
    if (!select || !previous || !next || !numbers) return;
    select.value = String(state.rankingPageSize);
    select.disabled = loading;
    $('#rankingPageSummary').textContent = `第 ${page} / ${pageCount} 页 · 共 ${state.rankingTotal} 条`;
    previous.disabled = loading || page <= 1;
    next.disabled = loading || page >= pageCount;
    numbers.replaceChildren();
    leaderboardPageTokens(page, pageCount).forEach((token) => {
      if (token === 'ellipsis') {
        const ellipsis = document.createElement('span');
        ellipsis.className = 'leaderboard-page-ellipsis';
        ellipsis.textContent = '…';
        numbers.append(ellipsis);
        return;
      }
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `leaderboard-page-number${token === page ? ' is-current' : ''}`;
      button.textContent = String(token);
      button.disabled = loading;
      button.setAttribute('aria-label', `第 ${token} 页`);
      if (token === page) button.setAttribute('aria-current', 'page');
      button.addEventListener('click', () => {
        if (token === state.rankingPage) return;
        state.rankingPage = token;
        loadLeaderboard();
      });
      numbers.append(button);
    });
  }

  function renderLeaderboard(rows, metric) {
    const list = $('#leaderboardList');
    const status = $('#leaderboardStatus');
    list.replaceChildren();
    $('#rankingValueHeader').textContent = ({ total: '总流量', average: '平均速度', online: '在线时长' })[metric] || '总流量';
    rows.forEach((row) => {
      const element = document.createElement('div');
      element.className = `leaderboard-row${row.isMe ? ' is-me' : ''}${row.isGuest ? ' is-guest' : ''}`;
      element.setAttribute('role', 'row');

      const rank = document.createElement('span');
      rank.className = 'leaderboard-rank';
      rank.setAttribute('role', 'cell');
      rank.textContent = String(row.rank || '');

      const user = document.createElement('div');
      user.className = 'leaderboard-user';
      user.setAttribute('role', 'cell');
      const avatar = document.createElement('img');
      avatar.className = 'leaderboard-avatar';
      avatar.alt = '';
      avatar.loading = 'lazy';
      avatar.referrerPolicy = 'no-referrer';
      avatar.src = row.avatar || 'assets/network-panel-icon.png';
      avatar.addEventListener('error', () => { avatar.src = 'assets/network-panel-icon.png'; }, { once: true });
      const userText = document.createElement('div');
      const name = document.createElement('strong');
      name.textContent = row.isMe ? `${row.name}（我）` : row.name;
      const mobileMeta = document.createElement('small');
      mobileMeta.textContent = [operatorMeta(row.operator).label, row.location || '属地未知'].join(' · ');
      userText.append(name, mobileMeta);
      user.append(avatar, userText);

      const value = document.createElement('span');
      value.className = 'leaderboard-value';
      value.setAttribute('role', 'cell');
      value.textContent = rankingValue(row, metric);

      const operator = operatorMeta(row.operator);
      const operatorBadge = document.createElement('span');
      operatorBadge.className = `operator-badge${operator.className ? ` ${operator.className}` : ''}`;
      operatorBadge.setAttribute('role', 'cell');
      operatorBadge.title = String(row.operator || '运营商未知');
      operatorBadge.textContent = operator.label;

      const location = document.createElement('span');
      location.className = 'leaderboard-location';
      location.setAttribute('role', 'cell');
      location.title = String(row.location || '属地未知');
      location.textContent = row.location || '属地未知';

      element.append(rank, user, value, operatorBadge, location);
      list.append(element);
    });
    status.hidden = rows.length > 0;
    status.textContent = rows.length ? '' : '本统计周期暂无流量记录；游客与登录用户产生流量后都会上榜';
  }

  async function loadLeaderboard() {
    const requestId = ++state.rankingRequest;
    const metric = $('input[name="rankingMetric"]:checked')?.value || 'total';
    const customDates = Boolean(state.rankingCustomStart);
    const period = customDates ? 'custom' : ($('input[name="rankingPeriod"]:checked')?.value || 'day');
    const previous = !customDates && $('#rankingPrevious').checked;
    const list = $('#leaderboardList');
    const status = $('#leaderboardStatus');
    list.replaceChildren();
    status.hidden = false;
    status.textContent = '正在加载排行榜';
    renderLeaderboardPagination(true);
    $('.leaderboard-table-shell').setAttribute('aria-busy', 'true');
    try {
      const params = new URLSearchParams({
        metric,
        period,
        page: String(state.rankingPage),
        pageSize: String(state.rankingPageSize)
      });
      if (previous) params.set('previous', '1');
      if (customDates) {
        params.set('startDate', state.rankingCustomStart);
        params.set('endDate', state.rankingCustomEnd || state.rankingCustomStart);
      }
      const response = await fetch(`ranking.php?${params}`, { cache: 'no-store', credentials: 'same-origin' });
      const data = await responseJson(response);
      if (requestId !== state.rankingRequest) return;
      state.rankingAvailableStart = String(data.availableStartDate || '');
      state.rankingAvailableEnd = String(data.availableEndDate || shanghaiTodayKey());
      state.rankingPageSize = RANKING_PAGE_SIZES.includes(Number(data.pageSize)) ? Number(data.pageSize) : state.rankingPageSize;
      state.rankingTotal = Math.max(0, Number(data.total) || 0);
      state.rankingPageCount = Math.max(1, Number(data.pageCount) || 1);
      state.rankingPage = clamp(Number(data.page) || 1, 1, state.rankingPageCount);
      if (!$('#rankingCalendar').hidden) renderRankingCalendar();
      renderLeaderboard(Array.isArray(data.rows) ? data.rows : [], data.metric || metric);
    } catch {
      if (requestId !== state.rankingRequest) return;
      status.hidden = false;
      status.textContent = '排行榜暂不可用，请稍后重试';
    } finally {
      if (requestId === state.rankingRequest) {
        $('.leaderboard-table-shell').removeAttribute('aria-busy');
        renderLeaderboardPagination(false);
      }
    }
  }

  function openLeaderboard() {
    state.rankingPage = 1;
    renderRankingDateTrigger();
    openDialog('leaderboardDialog');
    loadLeaderboard();
  }

  function accountDate(timestamp, withTime = false) {
    const value = Number(timestamp || 0) * 1000;
    if (!value) return '—';
    return new Date(value).toLocaleString('zh-CN', withTime
      ? { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }
      : { year: 'numeric', month: '2-digit', day: '2-digit' });
  }

  function relativeAccountTime(timestamp) {
    const seconds = Math.max(0, Math.floor(Date.now() / 1000 - Number(timestamp || 0)));
    if (!timestamp) return '尚未同步';
    if (seconds < 60) return '刚刚';
    if (seconds < 3600) return `${Math.floor(seconds / 60)} 分钟前`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} 小时前`;
    return accountDate(timestamp, false);
  }

  function renderUserCenter() {
    const authenticated = Boolean(state.auth.authenticated && state.auth.user);
    $('#userCenterLoading').hidden = true;
    $('#userGuestView').hidden = authenticated;
    $('#userSignedView').hidden = !authenticated;
    const accountButton = $('#accountFooterButton');
    const accountLabel = $('#headerAccountLabel');
    const headerAvatar = $('#headerUserAvatar');
    accountLabel.textContent = authenticated ? state.auth.user.displayName || state.auth.user.nickname || '用户中心' : 'QQ登录';
    accountButton.classList.toggle('has-avatar', Boolean(authenticated && state.auth.user.avatar));
    if (authenticated && state.auth.user.avatar) {
      headerAvatar.src = state.auth.user.avatar;
      headerAvatar.hidden = false;
      headerAvatar.onerror = () => { headerAvatar.hidden = true; accountButton.classList.remove('has-avatar'); };
    } else {
      headerAvatar.hidden = true;
      headerAvatar.removeAttribute('src');
    }
    if (!authenticated) return;
    const user = state.auth.user;
    const summary = state.auth.summary || {};
    $('#userNickname').textContent = user.nickname || 'QQ用户';
    $('#userProviderMeta').textContent = user.providerLocation
      ? `QQ 安全登录 · ${user.providerLocation}`
      : `QQ 安全登录 · 最近登录 ${relativeAccountTime(user.lastLoginAt)}`;
    const avatar = $('#userAvatar');
    avatar.src = user.avatar || 'assets/network-panel-icon.png';
    avatar.onerror = () => { avatar.onerror = null; avatar.src = 'assets/network-panel-icon.png'; };
    $('#userTotalValue').textContent = formatBytes(Number(summary.totalBytes || 0)).text;
    $('#userAverageValue').textContent = `${Number(summary.averageMbps || 0).toFixed(2)} Mbps`;
    $('#userOnlineValue').textContent = formatDuration(Number(summary.onlineSeconds || 0) * 1000);
    $('#userTodayValue').textContent = formatBytes(Number(summary.todayBytes || 0)).text;
    $('#userMonthValue').textContent = formatBytes(Number(summary.monthBytes || 0)).text;
    $('#userDeviceValue').textContent = `${Number(summary.deviceCount || 0)} 台`;
    $('#userSyncValue').textContent = relativeAccountTime(summary.lastSyncAt);
    $('#userJoinedValue').textContent = accountDate(user.joinedAt, false);
    $('#userRankValue').textContent = user.rankEnabled === false ? '未启用' : '已启用';
  }

  async function loadAuthStatus(showLoading = false) {
    if (showLoading) {
      $('#userCenterLoading').hidden = false;
      $('#userGuestView').hidden = true;
      $('#userSignedView').hidden = true;
    }
    try {
      const response = await fetch('auth.php?action=status', { cache: 'no-store', credentials: 'same-origin' });
      const data = await responseJson(response);
      state.auth = {
        authenticated: Boolean(data.authenticated),
        csrfToken: data.csrfToken || '',
        user: data.user || null,
        summary: data.summary || null
      };
    } catch {
      state.auth = { authenticated: false, csrfToken: '', user: null, summary: null };
      if (showLoading) toast('暂时无法读取登录状态');
    }
    renderUserCenter();
    return state.auth;
  }

  function openUserCenter() {
    openDialog('userCenterDialog');
    loadAuthStatus(true);
  }

  function openUserCenterFromLeaderboard() {
    const leaderboard = $('#leaderboardDialog');
    if (leaderboard.open) leaderboard.close();
    requestAnimationFrame(openUserCenter);
  }

  function startQQLogin() {
    location.assign('auth.php?action=login');
  }

  async function logoutAccount() {
    if (!state.auth.authenticated || !state.auth.csrfToken) return;
    const button = $('#logoutButton');
    button.disabled = true;
    try {
      const response = await fetch('auth.php?action=logout', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'X-CSRF-Token': state.auth.csrfToken }
      });
      await responseJson(response);
      state.auth = { authenticated: false, csrfToken: '', user: null, summary: null };
      renderUserCenter();
      if ($('#userCenterDialog').open) {
        await loadAuthStatus(false);
      }
      loadLeaderboard();
      toast('已退出 QQ 登录');
    } catch {
      toast('退出失败，请刷新后重试');
    } finally {
      button.disabled = false;
    }
  }

  function bindEvents() {
    $('#startButton').addEventListener('click', startOrStop);
    $('#nodeSelectButton').addEventListener('click', () => toggleNodeMenu());
    $('#speedLimitButton').addEventListener('click', () => toggleSpeedLimitMenu());
    document.addEventListener('click', (event) => {
      if (!event.target.closest('.node-picker')) closeNodeMenu();
      if (!event.target.closest('.limit-field')) closeSpeedLimitMenu();
      if (!event.target.closest('.metric-speed')) toggleProjection(false);
      if (!event.target.closest('#rankingDateFilter')) setRankingCalendarOpen(false);
    });
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape') { closeNodeMenu(); closeSpeedLimitMenu(); toggleProjection(false); setRankingCalendarOpen(false); toggleStandby(false); } });
    $('#threadMinus').addEventListener('click', () => setThreads(state.threads - 1));
    $('#threadPlus').addEventListener('click', () => setThreads(state.threads + 1));
    $('#threadRange').addEventListener('input', (event) => setThreads(event.target.value));
    $('#backgroundToggle').addEventListener('change', (event) => {
      localStorage.setItem(STORAGE.background, String(event.target.checked));
      if (state.running && event.target.checked) enableBackgroundAudio();
      if (!event.target.checked) {
        clearTimeout(backgroundResumeTimer);
        $('#backgroundAudio').pause();
      }
      updateBackgroundBadge();
    });
    const backgroundAudio = $('#backgroundAudio');
    ['pause', 'ended', 'stalled', 'emptied'].forEach((eventName) => {
      backgroundAudio.addEventListener(eventName, () => scheduleBackgroundAudioResume(eventName === 'pause' ? 500 : 150));
    });
    $('#autoRunToggle').addEventListener('change', (event) => { state.autoRun = event.target.checked; localStorage.setItem(STORAGE.autoRun, String(state.autoRun)); });
    $('#retryToggle').addEventListener('change', (event) => { state.autoRetry = event.target.checked; localStorage.setItem(STORAGE.autoRetry, String(state.autoRetry)); });
    $('#themeButton').addEventListener('click', () => applyTheme(state.theme === 'dark' ? 'light' : 'dark'));
    document.querySelectorAll('[data-main-theme]').forEach((button) => {
      button.addEventListener('click', () => applyTheme(button.dataset.mainTheme));
    });
    $('#lightThemeToggle').addEventListener('change', (event) => applyTheme(event.target.checked ? 'light' : 'dark'));
    $('#speedUnitSelect').addEventListener('change', (event) => applySpeedUnit(event.target.value));
    $('#fallbackToggle').addEventListener('change', (event) => { state.autoFallback = event.target.checked; localStorage.setItem(STORAGE.autoFallback, String(state.autoFallback)); });
    $('#goalSelect').addEventListener('change', (event) => { state.goalTB = Number(event.target.value); localStorage.setItem(STORAGE.goalTB, String(state.goalTB)); renderMetrics(); });
    $('#nodeSearch').addEventListener('input', (event) => renderDialogNodes(event.target.value));
    $('#addNodeButton').addEventListener('click', addCustomNode);
    $('#recheckNodesButton').addEventListener('click', () => { ensureAllNodeHealth(true); toast('已加入低频检测队列'); });
    $('#historyButton').addEventListener('click', openLeaderboard);
    $('#clearHistoryButton').addEventListener('click', clearHistory);
    $('#resetStatsButton').addEventListener('click', resetStats);
    $('#resetPausedSnapshotButton').addEventListener('click', () => resetPausedSnapshot(true));
    $('#shareButton')?.addEventListener('click', shareAchievement);
    $('#visitorIp').addEventListener('click', copyVisitorIp);
    $('#visitorRefreshButton').addEventListener('click', refreshVisitorNetworkNow);
    $('#accountFooterButton').addEventListener('click', openUserCenter);
    $('#leaderboardUserCenterButton').addEventListener('click', openUserCenterFromLeaderboard);
    $('#qqLoginButton').addEventListener('click', startQQLogin);
    $('#logoutButton').addEventListener('click', logoutAccount);
    $('#myRankingButton').addEventListener('click', () => {
      if ($('#userCenterDialog').open) $('#userCenterDialog').close();
      openLeaderboard();
    });
    $('#localHistoryButton').addEventListener('click', () => {
      if ($('#userCenterDialog').open) $('#userCenterDialog').close();
      if ($('#leaderboardDialog').open) $('#leaderboardDialog').close();
      renderHistory();
      openDialog('historyDialog');
    });
    $$('input[name="rankingMetric"], #rankingPrevious').forEach((input) => input.addEventListener('change', () => {
      state.rankingPage = 1;
      loadLeaderboard();
    }));
    $$('input[name="rankingPeriod"]').forEach((input) => input.addEventListener('change', () => {
      state.rankingCustomStart = '';
      state.rankingCustomEnd = '';
      $('#rankingPrevious').disabled = false;
      state.rankingPage = 1;
      renderRankingDateTrigger();
      setRankingCalendarOpen(false);
      loadLeaderboard();
    }));
    $('#rankingDateTrigger').addEventListener('click', (event) => {
      event.stopPropagation();
      setRankingCalendarOpen($('#rankingCalendar').hidden);
    });
    $('#rankingCalendar').addEventListener('click', (event) => event.stopPropagation());
    $('#rankingCalendarPrevious').addEventListener('click', () => changeRankingCalendarMonth(-1));
    $('#rankingCalendarNext').addEventListener('click', () => changeRankingCalendarMonth(1));
    $('#rankingDateApply').addEventListener('click', applyRankingCustomDates);
    $('#rankingDateClear').addEventListener('click', () => clearRankingCustomDates(true));
    $('#rankingPageSize').addEventListener('change', (event) => {
      const pageSize = Number(event.target.value);
      state.rankingPageSize = RANKING_PAGE_SIZES.includes(pageSize) ? pageSize : 10;
      state.rankingPage = 1;
      loadLeaderboard();
    });
    $('#rankingPrevPage').addEventListener('click', () => {
      if (state.rankingPage <= 1) return;
      state.rankingPage -= 1;
      loadLeaderboard();
    });
    $('#rankingNextPage').addEventListener('click', () => {
      if (state.rankingPage >= state.rankingPageCount) return;
      state.rankingPage += 1;
      loadLeaderboard();
    });
    $('#aboutButton').addEventListener('click', () => openDialog('aboutDialog'));
    $('#copyNodeButton').addEventListener('click', copyCurrentNodeUrl);
    $('#nodeManagementButton').addEventListener('click', () => { openDialog('nodesDialog'); ensureAllNodeHealth(); });
    $('#projectionButton').addEventListener('click', (event) => { event.stopPropagation(); toggleProjection(); });
    $('#chartToggleButton').addEventListener('click', () => toggleChartPanel());
    $('#chartHideButton').addEventListener('click', () => toggleChartPanel(false));
    $('#chartDownloadButton').addEventListener('click', downloadSpeedChart);
    $('#fullscreenButton').addEventListener('click', () => toggleStandby(true));
    $('#standbyCloseButton').addEventListener('click', () => toggleStandby(false));
    document.addEventListener('fullscreenchange', syncStandbyFullscreen);
    document.addEventListener('webkitfullscreenchange', syncStandbyFullscreen);
    $$('[data-action="open-settings"]').forEach((button) => button.addEventListener('click', () => openDialog('settingsDialog')));
    $$('.app-dialog').forEach((dialog) => dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); }));
    window.addEventListener('resize', () => Object.values(state.charts).forEach((chart) => chart?.resize()));
    const refreshVisibleNetwork = () => {
      if (document.visibilityState !== 'visible') return;
      requestVisitorLatencySample();
      pollVisitorAccessIp();
      scheduleBackgroundAudioResume(100);
    };
    document.addEventListener('visibilitychange', refreshVisibleNetwork);
    window.addEventListener('online', refreshVisibleNetwork);
    navigator.connection?.addEventListener?.('change', refreshVisibleNetwork);
    window.addEventListener('pagehide', () => {
      clearInterval(state.latencyTimer);
      clearInterval(state.visitorIdentityTimer);
      clearTimeout(state.visitorGeoRetryTimer);
      state.latencyWorker?.postMessage({ type: 'stop' });
      state.latencyWorker?.terminate();
      state.latencyWorker = null;
      terminateDownloadEngineWorkers();
      state.workers.forEach(({ controller }) => controller.abort());
      state.workers.clear();
      if (state.running) updateStats();
      else flushStatsPersistence();
      if (state.sessionStartedAt > 0) reportStats(true);
    });
    window.addEventListener('pageshow', (event) => {
      if (event.persisted) {
        startVisitorLatencyPolling();
        if (state.running) syncWorkers();
      }
      scheduleBackgroundAudioResume(100);
    });
  }

  function updateClock() {
    const now = new Date();
    $('#currentTime').textContent = now.toLocaleString('zh-CN', { hour12: false });
    $('#standbyTime').textContent = now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
    $('#standbyDate').textContent = now.toLocaleDateString('zh-CN', { year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short' });
  }

  function init() {
    applyTheme(state.theme);
    applySpeedUnit(state.speedUnit);
    if (!allNodes().some((node) => node.id === state.selectedId)) state.selectedId = 'smart-auto';
    setThreads(state.threads);
    setSpeedLimit(state.speedLimit);
    $('#backgroundToggle').checked = localStorage.getItem(STORAGE.background) === 'true';
    $('#autoRunToggle').checked = state.autoRun;
    $('#retryToggle').checked = state.autoRetry;
    $('#fallbackToggle').checked = state.autoFallback;
    $('#goalSelect').value = String(state.goalTB);
    updatePausedSnapshotMeta(pausedSnapshot);
    updateBackgroundBadge();
    updateSelectedNodeMeta();
    renderNodeMenu();
    renderDialogNodes();
    renderHistory();
    bindEvents();
    const loginResult = query.get('login');
    if (loginResult) {
      toast(loginResult === 'success' ? 'QQ 登录成功' : 'QQ 登录未完成，请重试');
      const cleanUrl = new URL(location.href);
      cleanUrl.searchParams.delete('login');
      history.replaceState(null, '', cleanUrl);
    }
    loadAuthStatus(false).then((auth) => { if (auth.authenticated) reportStats(false); });
    initCharts();
    renderMetrics();
    updateClock();
    setInterval(updateClock, 1000);
    setInterval(() => { if (!state.running) renderMetrics(); }, 1000);
    probeNode(getNode());
    startVisitorLatencyPolling();
    loadVisitorInfo();
    if (state.autoRun && !state.qa) setTimeout(() => { if (!state.running) startConsumption(); }, 350);
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw-cache-control.js?v=12').catch(() => {});
  }

  init();
})();
