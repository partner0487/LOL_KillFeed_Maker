# LOL KillFeed Maker

英雄聯盟擊殺通知・擊殺公告產生器：選擊殺者、助攻、被擊殺的英雄，排好順序，匯出圖片或動畫，拿去剪片、做縮圖或直播疊加。

**線上使用：<https://lolkillfeedmaker.vercel.app>**（免安裝、免登入，全部在瀏覽器裡完成）

![LOL KillFeed Maker 產生的五連殺公告與擊殺通知](public/og-image.png)

## 怎麼用

1. **擊殺通知**分頁：按「新增一行」，點頭像選擊殺者（英雄、防禦塔、小兵、野怪）、助攻和被擊殺的英雄，選友方或敵方、擊殺圖示（不懂圖示意思可以點「?」）
2. 右邊預覽可以播放動畫；在設定裡選背景（透明、綠幕……）和畫面大小（1080p／1440p／4K）
3. 按匯出的格式下載：疊到影片上建議用透明 WebM 或 PNG 序列，做縮圖用 PNG
4. **擊殺公告**分頁：選公告種類（擊殺、首殺、雙殺到五連殺、終止擊殺、消滅敵隊、史詩級野怪）和英雄，匯出透明 PNG 或動畫（WebM、MP4、GIF、PNG 序列）

## 功能

- 多行擊殺通知，可上下移動、複製；擊殺者可選英雄、防禦塔、小兵（近戰／遠程／攻城砲車／超級士兵）、野怪（巴龍‧納什、各種飛龍、預示者、虛空幼蟲、野區野怪），用的是遊戲內各單位的頭像與台服官方譯名；野怪擊殺可選藍底或紅底
- 外觀照遊戲內的擊殺通知：隊伍色漸層底、深色頭像框、助攻在擊殺者左邊
- 友方（藍）／敵方（紅）、最多 4 名助攻；擊殺圖示可選普通擊殺、連殺、終結（賞金），用的是遊戲內的原圖
- 動畫：一行一行滑入、停留、淡出，可調間隔、停留時間、影格率
- 背景：透明、綠幕、藍幕、洋紅、黑色、自訂顏色
- 音效（選擇性，預設關閉）：遊戲的基本音效（每次擊殺的背景音）與第一殺到五殺的連殺音樂，每一行可以選；「自動」依擊殺圖示判斷第幾殺。預覽、WebM、MP4 會有聲音，也可以另外下載音軌 WAV 搭配 PNG 序列使用
- 匯出（大小對應遊戲 1080p／1440p／4K 畫面）：
  - PNG 圖片（整個列表）
  - WebM 影片（VP9，保留透明）
  - MP4 影片（H.264，透明背景會改用綠幕）
  - GIF 動畫
  - PNG 序列 ZIP（每幀一張透明 PNG）
  - 音軌 WAV（開啟音效時）
- 擊殺公告（畫面中央那種）：擊殺、首殺、雙殺到五連殺、終止擊殺、消滅敵隊、史詩級野怪（巴龍‧納什、各種飛龍、預示者、虛空幼蟲），文字是台服／英文版的遊戲原文，也可以自己改；首殺、五連殺、消滅敵隊只顯示擊殺者頭像，放在文字上方正中間（跟遊戲一樣）；匯出透明 PNG，或進場（底線從中間展開、文字閃一下、頭像滑入）→ 停留約 3 秒 → 淡出的動畫。動畫的時間點是推估的，還沒對照遊戲錄影
- 擊殺公告語音（選擇性，預設關閉）：遊戲台服的女聲播報員，同一種公告有好幾句時可以選；播放動畫時一起播，WebM、MP4 會帶語音，也可以匯出跟動畫一樣長的語音 WAV。巨龍和巴龍的語音是依地圖說「藍方／紅方」擊殺，跟我方、敵方分開選，預示者和虛空幼蟲沒有語音
- 介面與英雄名稱可切換繁體中文／英文
- 設定自動存在瀏覽器（localStorage）

英雄清單與頭像來自 Riot 的 [Data Dragon](https://developer.riotgames.com/docs/lol#data-dragon)，會自動抓最新版本。擊殺圖示、底色貼圖來自遊戲檔案 `killcalloutatlas.png`（由 [CommunityDragon](https://raw.communitydragon.org/) 解包），放在 `public/killfeed/`；防禦塔、小兵、野怪頭像是遊戲檔案裡各單位的 HUD 頭像（`public/killfeed/units/`）；元件大小取自遊戲的介面設定檔 `killcallouts/uibase`，間距與顏色依遊戲截圖校正。擊殺公告的圖集 `announcementicons.png`、野怪圓形圖示放在 `public/announce/`，位置取自 `announcementbanners/classicbase`；遊戲的公告字型是 Riot 自己的，改用 Google Fonts 的 Cinzel（英文）與 Noto Sans TC（中文）代替。音效是遊戲的系統音效檔（[英雄聯盟 Wiki 的 System SFX](https://wiki.leagueoflegends.com/en-us/Category:System_SFX)），放在 `public/sfx/`：`foley` 基本音效、`melody1`～`melody5` 與 `point1`～`point5` 第一殺到五殺的慶祝音（兩層一起播）、`assist` 助攻；新的慶祝音會蓋掉前一個，跟遊戲一樣。公告語音是遊戲台服女聲播報員的原音（`Play_vo_Announcer_Female1_*` 事件），從遊戲安裝檔的 `Map11.zh_TW.wad.client` 解出，轉成 Ogg Opus 放在 `public/vo/zh/`，檔名是 `<事件>_<第幾句>.ogg`。影片用瀏覽器的 WebCodecs 編碼，建議使用最新版 Chrome 或 Edge。

## 開發

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # 輸出到 dist/
```

技術：Vite + React + TypeScript；影片 [mediabunny](https://github.com/Vanilagy/mediabunny)、GIF [gifenc](https://github.com/mattdesl/gifenc)、ZIP [fflate](https://github.com/101arrowz/fflate)。部署在 Vercel（自動偵測 Vite，不需要額外設定），push 到 main 就會自動更新網站。

`public/` 裡和網站本身無關、但要放在根目錄的檔案：

- `robots.txt`、`sitemap.xml`：給搜尋引擎（網址或頁面有變時要一起改）
- `og-image.png`：貼連結到 Discord、Facebook、X 時顯示的預覽圖（1200×630），`index.html` 裡有對應的 Open Graph／Twitter 標籤和結構化資料
- `googlee304293fac8af2fb.html`：Google Search Console 的網站驗證檔，**不要刪**

---

LOL KillFeed Maker isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.
