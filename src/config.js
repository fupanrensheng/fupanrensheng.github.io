'use strict';
/*
 * 全站共用的設定：網址、語言、價格、購買連結、優惠碼、信箱、績效公布規則都只寫在這裡。
 * 改完之後要重新產生網站（見 src/README.md），網頁才會跟著變。
 *
 * Site-wide facts in ONE place. The templates read prices, links, the launch code and the e-mail from here.
 */
module.exports = {
  // 網站正式網址（結尾不要加斜線）。canonical 網址、sitemap、分享預覽會用到。
  SITE_URL: 'https://fupanrensheng.github.io',

  // 品牌字樣。mark = 左上角的中文字；latin = 英文名（英、韓、日文頁會在中文字旁邊小字顯示）。
  BRAND: {
    'zh-Hant': { mark: '復盤人生', latin: '' },
    'zh-Hans': { mark: '复盘人生', latin: '' },
    en: { mark: '復盤人生', latin: 'FuPan Life' },
    ko: { mark: '復盤人生', latin: 'FuPan Life' },
    ja: { mark: '復盤人生', latin: 'FuPan Life' },
  },

  // 語言表。key＝資料檔裡的語言代碼，也是 <html lang>；dir＝這個語言的資料夾（預設語言放在最外層）。
  // name＝語言選單上的字；hreflang＝給搜尋引擎的語言代碼；og＝分享預覽的地區代碼；
  // font＝這個語言要載入的 Google 字型；timeZones＝第一次來的訪客，瀏覽器語言判斷不出來時，時區在這裡就給這個語言。
  LANGS: [
    { key: 'zh-Hant', dir: '',         name: '繁體中文', hreflang: 'zh-Hant', og: 'zh_TW', font: 'Noto+Sans+TC', timeZones: ['Asia/Taipei', 'Asia/Hong_Kong', 'Asia/Macau'] },
    { key: 'zh-Hans', dir: 'zh-hans/', name: '简体中文', hreflang: 'zh-Hans', og: 'zh_CN', font: 'Noto+Sans+SC', timeZones: ['Asia/Shanghai', 'Asia/Chongqing', 'Asia/Urumqi', 'Asia/Singapore', 'Asia/Kuala_Lumpur'] },
    { key: 'en',      dir: 'en/',      name: 'English',  hreflang: 'en',      og: 'en_US', font: '',             timeZones: [] },
    { key: 'ko',      dir: 'ko/',      name: '한국어',   hreflang: 'ko',      og: 'ko_KR', font: 'Noto+Sans+KR', timeZones: ['Asia/Seoul'] },
    { key: 'ja',      dir: 'ja/',      name: '日本語',   hreflang: 'ja',      og: 'ja_JP', font: 'Noto+Sans+JP', timeZones: ['Asia/Tokyo'] },
  ],
  // 預設語言（放在網站最外層的那一個）。
  DEFAULT_LANG: 'zh-Hant',
  // 瀏覽器語言和時區都判斷不出來時用的語言。
  FALLBACK_LANG: 'en',

  // 策略分類的順序（策略庫、篩選鈕、分類包清單都照這個順序）。
  GROUPS: ['GOLD', 'BRK', 'TRD', 'SMC', 'CPA', 'REV', 'SCP'],

  // 價格（美元）。single＝單一策略、pack＝分類包、all＝全部策略。年繳＝10 個月的價錢（要和 Gumroad 上的設定一致）。
  CURRENCY: 'US$',
  PRICES: { single: 49, pack: 99, all: 199 },
  PRICES_YEARLY: { single: 490, pack: 990, all: 1990 },

  // 開幕優惠碼。從本站「月繳」按鈕前往 Gumroad 時自動套用（網址 /l/<商品>/<優惠碼>）。改成 '' 就是關掉優惠。
  LAUNCH_CODE: 'LAUNCH50',

  // Gumroad 結帳連結，和每個選項在 Gumroad 上的編號（網址加 ?option=編號 就會幫客人選好那一個）。
  GUMROAD: {
    single: 'https://fupanren.gumroad.com/l/single',
    pack: 'https://fupanren.gumroad.com/l/pack',
    all: 'https://fupanren.gumroad.com/l/full',
  },
  GUMROAD_OPTIONS: {
    single: {
      G1: 'ScaVMjtswG6hnMKHe25NsA==', G2: 'pbC6QUczmOBtHHQiQb-I8A==', G3: '8houyfvop4Jn7vtnrOoudA==', G4: '2IPWkFWIxaHgztWntvNz3w==',
      E1: 'fCNcboYkh0Iz7gjRCeZR0A==', E2: 'Este7hzXVAHhyF3eaQTV2w==', E3: 'FdfAzqkW_FXbUccXm4QaPw==', E7: 'iAVMKKp4ahd3DHT3X2Eatw==',
      E11: 'uqcXdXyCJ1UhqGWx9Ebjtg==', E13: 'nIeHPpKyJLXyGAUffmc9lA==', E14: 'qkJjJCNeIZjdRonDGTowwg==', E4: 'YOQiWRbuR_Yq6DThRISWBQ==',
      E6: 'GgcXggj81JNkGxHwklSPhA==', E15: 'h5YYoVQE1vo9Y1zzUOc22w==', C8: 't7f35-XlrQGEoiBvIncrew==', A5: '7dOwiq-utulNgHGm-GYNOA==',
      PB1: 'ukDWZMXgOHXIH0JgCBay9w==', PB2: 'KDQ5C7qyOwx_16n_9h36bQ==', A1: 'HkIoq9m8aRzo21x-J1N9Qg==', A2: 'PfegL7B6-ZJCFbFhoSlX4A==',
      A3: 'sOW1tJi-OyHJi8b4SClxqA==', A4: '3DQvtivI8gJ-91vxk9Thkg==', A6: 'yPbeuS2tFsxpgGxOzhNNSw==', B1: 'sYJ5OLjERR1_yYUAhRwXaw==',
      B2: '7gvs5ajWs9HZISdEOpagMw==', B3: 'hYpGWdSf218lgwwn5O9xaw==', C1: '2ON7kXfbNKfCDHdPlMBWNQ==', CH1: 'csTntO1L9oUP80UDnsYTvQ==',
      CH2: '9iq1FLnyMeeeOrZp_wx5DQ==', PA1: 'OLBO4e-SB1mmpm_1hHZo4w==', PA2: 'A6KAPBV07MHXSFOxxz2f9Q==', PA3: 'LhiGyQkjcOKBwvh8OPnVfw==',
      PA4: '_mqWHhPVvFi86D6qbRDb5w==', E5: 'WeQQTwn1Hl3XRIzwAaJZdw==', E8: 'UnzgxU6EruBFFklW79hW6w==', E9: 'hdClP8xYNF8qB3TE4rt7Uw==',
      E10: 'kAL6mHpr55pD3HI_4Dq02Q==', E12: 'xC0bHDq-zQSJtj1aRaKLyA==', X1: 'J5UScp2N5m-P_gWtU-VdaA==', X2: 'cnMND14tp32Ca42ebytKSg==',
      X3: 'CLc9l7Mct9hSFMqwwaJfGg==', X4: 'QtQX_AdkyQrSiazv2m0NTQ==', X5: 'WJsFjiAj5N9FAH3f09yHWw==', Y1: 'fYpVGzPKj0WURAlqYBlGEA==',
      Y2: 'RljuQBTrm4l7M1t2AUEISQ==', Y3: 'dzNpbqNTFeS3wwlox-a0Ag==', Y4: 'jp3m8cnAm4eOL1J_NwL_Ng==', Y5: 'yLvG0JB9_k8OVxXu99qigw==',
      M1: 'LW44Ey1Id2pRIdI85nvrDA==', M2: 'ojv12v3xD3tPKViddZ1DmQ==', M3: 'oirViQ_HTYibvppSOZ949w==', M4: 'Kj_hkluIKXVzX6-0oDW9yA==',
      M5: 'qIncRtTu6ZKXF-PSaly5jg==', M6: 'ZRlR5akH1vMFDZBuRLt0lw==',
    },
    pack: {
      GOLD: 'T9cFir4HZT8jfZikiOkgaA==', BRK: 'TRP4SOG4A51pYD6tVRtbwA==', TRD: 'rpTXU8rdSr_fuOORBa5VZA==', SMC: 'QLugKouyMwKkBY60v6LgQw==',
      CPA: 'HtDMhZvM3CxyhV6MheMW7Q==', REV: '4hZKqMxSakG9Erb2riSL6w==', SCP: 'Qpd0xJLHlc8sim867SgPYQ==',
    },
    all: { ALL: 'C-NiBt0ZHz5b6YX7JIa0GQ==' },
  },

  // 客服信箱。
  CONTACT_EMAIL: 'fupanrensheng@gmail.com',

  /*
   * 績效數字的公布規則。src/data/perf.js 裡的回測數字，只有「和網站上其他說明不衝突」的才會出現在網頁上：
   *   - UNTESTED：策略說明裡寫「還沒回測」的，整張表不公布，標示「尚未回測」。
   *   - WEAK：策略說明裡寫「我們自己測試是虧的／沒過標準」的，不公布，標示「自己的測試結果不好」。
   *   - CHECKING：數字和網站其他地方的說明對不上（交易頻率、使用條款裡的回撤例子），不公布，標示「回測數字核對中」。
   *   - TRADE_CAPS：策略規則寫明「一天／一週最多幾筆」的，交易筆數超過規則上限的那一列不公布。
   *   - 測試商品不在這支策略「適合的商品」（src/data/markets.js）裡的那一列，也不公布。
   * 某支策略的列全部被拿掉時，也標示「回測數字核對中」。把某支策略從清單拿掉、或把列改對，重新產生網站就會出現。
   * SHOW_PERF 改成 false：全部不公布。
   */
  SHOW_PERF: true,
  PERF_RULES: {
    UNTESTED: ['A6', 'CH1', 'X1', 'X2', 'X3', 'X4', 'X5', 'Y3'],
    WEAK: ['Y1', 'Y2', 'Y4', 'Y5', 'M1', 'M3', 'M4', 'M5', 'M6'],
    // G1, G2, B3, C8, CH2: 交易筆數和策略說明裡的「交易頻率」差很多；G3、G4：和使用條款裡的回撤例子對不上。
    CHECKING: ['G1', 'G2', 'G3', 'G4', 'B3', 'C8', 'CH2'],
    TRADE_CAPS: { E1: ['day', 1], A1: ['day', 1], A3: ['day', 1], A4: ['day', 1], C1: ['day', 1], E12: ['day', 1], X5: ['day', 1], Y2: ['day', 1], Y3: ['day', 1], Y4: ['day', 1], M6: ['week', 1] },
  },

  // Google 字型：拉丁字母和數字用 Inter，中日韓文字用各語言自己的 Noto Sans（每頁只載入那一頁的語言）。
  FONT_BASE: 'https://fonts.googleapis.com/css2?family=Inter:wght@400..600',
};
