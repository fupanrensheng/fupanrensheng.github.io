'use strict';
/*
 * 全站共用的設定：網址、語言、價格、購買連結、信箱都只寫在這裡。
 * 改完之後要重新產生網站（見 src/README.md），網頁才會跟著變。
 *
 * Site-wide facts in ONE place. The templates in src/templates/ read prices and links from here.
 * Note: some sentences in src/data/i18n.js and src/content/ also mention prices and the e-mail address as plain text.
 */
module.exports = {
  // 網站正式網址（結尾不要加斜線）。之後做 canonical 網址會用到。
  SITE_URL: 'https://fupanrensheng.github.io',

  // 左上角和頁尾的品牌字樣（每個語言都顯示同一個，跟原本一樣）。
  BRAND: '復盤人生',

  // 語言表。key＝資料檔裡的語言代碼，也是 <html lang>；dir＝這個語言的資料夾（預設語言放在最外層）。
  // name＝語言選單上的字；short＝安裝手冊右上角的語言連結；timeZones＝第一次來的訪客，時區在這裡就給這個語言。
  // （依瀏覽器語言判斷的規則寫在 src/templates/lang-script.js，新增語言時那裡也要加。）
  LANGS: [
    { key: 'zh-Hant', dir: '',         name: '繁體中文', short: '繁中',   timeZones: ['Asia/Taipei', 'Asia/Hong_Kong', 'Asia/Macau'] },
    { key: 'zh-Hans', dir: 'zh-hans/', name: '简体中文', short: '简中',   timeZones: ['Asia/Shanghai', 'Asia/Chongqing', 'Asia/Urumqi', 'Asia/Singapore', 'Asia/Kuala_Lumpur'] },
    { key: 'en',      dir: 'en/',      name: 'English',  short: 'EN',     timeZones: [] },
    { key: 'ko',      dir: 'ko/',      name: '한국어',   short: '한국어', timeZones: ['Asia/Seoul'] },
    { key: 'ja',      dir: 'ja/',      name: '日本語',   short: '日本語', timeZones: ['Asia/Tokyo'] },
  ],
  // 預設語言（放在網站最外層的那一個）。
  DEFAULT_LANG: 'zh-Hant',
  // 時區和瀏覽器語言都判斷不出來時用的語言。
  FALLBACK_LANG: 'en',

  // 策略分類的順序（策略庫的篩選鈕、列表、分類包清單都照這個順序）。
  GROUPS: ['GOLD', 'BRK', 'TRD', 'SMC', 'CPA', 'REV', 'SCP'],

  // 月費（美元）。single＝單一策略、pack＝分類包、all＝全部策略。
  CURRENCY: 'US$',
  PRICES: { single: 49, pack: 99, all: 199 },

  // Gumroad 結帳連結。
  GUMROAD: {
    single: 'https://fupanren.gumroad.com/l/single',
    pack: 'https://fupanren.gumroad.com/l/pack',
    all: 'https://fupanren.gumroad.com/l/full',
  },

  // 客服信箱。
  CONTACT_EMAIL: 'fupanrensheng@gmail.com',

  // Google Fonts 字型樣式表。
  FONT_CSS_URL: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Noto+Sans+TC:wght@400;500;700&family=Noto+Sans+SC:wght@400;500;700&family=Noto+Sans+KR:wght@400;500;700&family=Noto+Sans+JP:wght@400;500;700&display=swap',
};
