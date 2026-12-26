# LOL KillFeed Maker

英雄聯盟擊殺通知產生器：選擊殺者、助攻、被擊殺的英雄，排好順序，匯出圖片或動畫，拿去剪片、做縮圖或直播疊加。

## 功能

- 多行擊殺通知，可上下移動、複製；擊殺者可選英雄、防禦塔、小兵（近戰／遠程／攻城砲車／超級士兵）、野怪（巴龍‧納什、各種飛龍、預示者、虛空幼蟲、野區野怪），用的是遊戲內各單位的頭像與台服官方譯名；野怪擊殺可選藍底或紅底
- 外觀照遊戲內的擊殺通知：隊伍色漸層底、深色頭像框、助攻在擊殺者左邊
- 友方（藍）／敵方（紅）、最多 4 名助攻；擊殺圖示可選普通擊殺、連殺、終結（賞金），用的是遊戲內的原圖
- 動畫：一行一行滑入、停留、淡出，可調間隔、停留時間、影格率
- 背景：透明、綠幕、藍幕、洋紅、黑色、自訂顏色
- 匯出（大小對應遊戲 1080p／1440p／4K 畫面）：
  - PNG 圖片（整個列表）
  - WebM 影片（VP9，保留透明）
  - MP4 影片（H.264，透明背景會改用綠幕）
  - GIF 動畫
  - PNG 序列 ZIP（每幀一張透明 PNG）
- 擊殺公告（畫面中央那種）：擊殺、首殺、雙殺到五連殺、終止擊殺、消滅敵隊、史詩級野怪（巴龍‧納什、各種飛龍、預示者、虛空幼蟲），文字是台服／英文版的遊戲原文，也可以自己改；匯出透明 PNG
- 介面與英雄名稱可切換繁體中文／英文
- 設定自動存在瀏覽器（localStorage）

英雄清單與頭像來自 Riot 的 [Data Dragon](https://developer.riotgames.com/docs/lol#data-dragon)，會自動抓最新版本。擊殺圖示、底色貼圖來自遊戲檔案 `killcalloutatlas.png`（由 [CommunityDragon](https://raw.communitydragon.org/) 解包），放在 `public/killfeed/`；防禦塔、小兵、野怪頭像是遊戲檔案裡各單位的 HUD 頭像（`public/killfeed/units/`）；元件大小取自遊戲的介面設定檔 `killcallouts/uibase`，間距與顏色依遊戲截圖校正。擊殺公告的圖集 `announcementicons.png`、野怪圓形圖示放在 `public/announce/`，位置取自 `announcementbanners/classicbase`；遊戲的公告字型是 Riot 自己的，改用 Google Fonts 的 Cinzel（英文）與 Noto Sans TC（中文）代替。影片用瀏覽器的 WebCodecs 編碼，建議使用最新版 Chrome 或 Edge。

## 開發

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # 輸出到 dist/
```

技術：Vite + React + TypeScript；影片 [mediabunny](https://github.com/Vanilagy/mediabunny)、GIF [gifenc](https://github.com/mattdesl/gifenc)、ZIP [fflate](https://github.com/101arrowz/fflate)。部署在 Vercel（自動偵測 Vite，不需要額外設定）。

---

LOL KillFeed Maker isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.
