復古彈珠台（網頁版）— 上線步驟

一、先放上網（不設定排行榜也能玩）
1. 開 https://app.netlify.com/drop ，登入（免費帳號）。
2. 解壓縮這個 zip，把 pinball-web 整個資料夾拖進網頁。
3. 得到一個 https 網址，用手機打開。

二、啟用全球排行榜（Firebase）
1. 開 https://console.firebase.google.com ，建立專案（不需要 Google Analytics）。
2. 左側 Build > Firestore Database > 建立資料庫，選 production mode，地區選新加坡 asia-southeast1。
3. Build > Authentication > Get started > Sign-in method，啟用 Anonymous（匿名）。（必做）
   再到 Firestore 的 Rules 分頁，貼上 firestore.rules 的全部內容，按 Publish。
4. 專案設定 > 一般 > 新增應用程式 > Web，畫面上會顯示 projectId 和 apiKey。
5. 用記事本打開 config.js，把兩個值貼進引號內，存檔。
6. 回 Netlify 的網站頁面，在 Deploys 分頁重新拖入整個資料夾。
網頁版的 apiKey 本來就是公開的；真正的保護是 Rules。不要把密碼或 service account 金鑰放進任何檔案。

三、安裝到手機（不需要 APK）
Android (Chrome)：打開網址，按遊戲內「安裝到手機」，或瀏覽器選單 > 安裝應用程式 / 加到主畫面。
iPhone (Safari)：分享按鈕 > 加入主畫面。

四、之後要做 APK / 上架 Google Play
開 https://www.pwabuilder.com ，輸入你的網址，選 Android 打包。
請妥善保存它產生的簽署金鑰 (keystore) 和密碼，之後更新 App 一定要用同一把。
上架前還需要：Google Play 開發者帳號、私隱政策網頁、12 位測試者連續測試 14 天（新個人帳號）。

五、防作弊
已做：匿名登入；開局時間由伺服器記錄；每局只能上傳一次；分數不可超過按遊戲時間計算的上限；
同一玩家兩次上傳相隔至少 30 秒；上傳後不能修改或刪除。
限制：遊戲在玩家手機上運行，懂技術的人仍可在上限內偽造分數。可疑紀錄請在 Firebase 主控台刪除
（scores 和 boards 兩處都要刪）。想再加強可啟用 Firebase App Check。

上線後請自己玩一局並上傳，確認排行榜出現你的成績。若顯示「上傳被拒絕」，
請檢查匿名登入已啟用、firestore.rules 已按 Publish。
