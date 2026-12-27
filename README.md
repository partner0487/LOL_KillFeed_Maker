# LOL KillFeed Maker

英雄聯盟擊殺通知・擊殺公告產生器，做出跟遊戲一樣的畫面，拿去剪片、做縮圖或直播疊加。

**線上使用：<https://lolkillfeedmaker.vercel.app>**（免安裝、免登入）

![LOL KillFeed Maker 產生的五連殺公告與擊殺通知](public/og-image.png)

## 功能

- **擊殺通知**：多行排列；擊殺者可以是英雄、防禦塔、小兵或野怪；可加助攻、選擊殺圖示
- **擊殺公告**：擊殺、首殺、雙殺到五連殺、終止擊殺、消滅敵隊、史詩級野怪
- **聲音**（選擇性）：擊殺通知有遊戲音效，擊殺公告有台服播報員語音
- **匯出**：PNG、WebM（透明）、MP4、GIF、PNG 序列、WAV；大小對應 1080p／1440p／4K
- 背景可選透明、綠幕等；介面可切換繁中／英文

## 素材來源

- 英雄頭像：Riot [Data Dragon](https://developer.riotgames.com/docs/lol#data-dragon)
- 圖示、版面：遊戲檔案（由 [CommunityDragon](https://raw.communitydragon.org/) 解包），放在 `public/killfeed/`、`public/announce/`
- 音效：[英雄聯盟 Wiki 的 System SFX](https://wiki.leagueoflegends.com/en-us/Category:System_SFX)，放在 `public/sfx/`
- 語音：從遊戲安裝檔解出的台服播報員原音，放在 `public/vo/zh/`

## 開發

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # 輸出到 dist/
```

Vite + React + TypeScript，部署在 Vercel，push 到 main 就會自動更新。`public/googlee304293fac8af2fb.html` 是 Google Search Console 驗證檔，**不要刪**。

---

LOL KillFeed Maker isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.
