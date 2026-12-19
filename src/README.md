# 網站怎麼更新（給營運者）

這個網站的每一頁都是由「產生器」`src/build.js` 從 `src/` 裡的資料自動做出來的。
**不要直接改最外層的 .html 檔**（例如 `index.html`、`en/s/g1.html`），下次產生時會被蓋掉。

## 要改什麼，改哪裡

| 想改的東西 | 檔案 |
|---|---|
| 價格、年繳價格、Gumroad 連結、開幕優惠碼、客服信箱 | `src/config.js` |
| 哪些回測數字可以公布（尚未回測、自己測試不好、核對中的名單） | `src/config.js` 的 `PERF_RULES` |
| 回測數字本身 | `src/data/perf.js` |
| 網站上的文字（五種語言） | `src/data/ui-site.js`（新版版面用的文字）、`src/data/i18n.js`（策略說明和其他文字） |
| 機器人的設定表 | `src/data/params.js`；翻譯在 `src/data/params-i18n.js` |
| 每支策略適合哪些商品 | `src/data/markets.js` |
| 安裝手冊、使用條款的內文 | `src/content/guide.<語言>.html`、`src/content/terms.<語言>.html` |
| 版面樣式 | `assets/site.css` |

## 改完之後

1. 在這個資料夾打開終端機，執行：

   ```
   node src/build.js
   ```

   （這台電腦沒有裝 node 時，可以用 VS Code 內建的：`ELECTRON_RUN_AS_NODE=1 "<VS Code 的 Code.exe>" src/build.js`）

2. 產生器會先檢查資料。資料有問題（例如某個語言少了一支策略），它會列出問題、什麼都不寫，改好再執行一次就好。
3. 想確認網頁是不是最新的：`node src/build.js --check`。
4. 確認沒問題後，用 git 提交並推送（`git add -A`、`git commit -m "說明"`、`git push`），GitHub Pages 幾分鐘內就會更新。

## 網址

- 繁體中文是預設語言，放在最外層：首頁 `/`，策略頁 `/s/g1.html`，手冊 `/guide.html`，條款 `/terms.html`
- 其他語言各有自己的資料夾：`/zh-hans/`、`/en/`、`/ko/`、`/ja/`（例如 `/en/s/g1.html`）
- 舊網址（`strategy.html?c=G1`、`guide-en.html`、`?lang=en`）會自動轉到新網址
- `sitemap.xml`、`robots.txt`、`404.html` 也是產生器做的
