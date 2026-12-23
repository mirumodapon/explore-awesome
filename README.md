# Explore

記錄有趣資源的索引網站，使用 Astro、React 與 TypeScript。

## 指令

```sh
pnpm install
pnpm dev                    # 開發模式，沒有搜尋
pnpm build && pnpm preview  # 完整網站，包含搜尋
pnpm check                  # 格式、lint、型別與測試
```

## 新增資源

在 `apps/web/src/content/resources/` 新增檔案，檔名就是網址：

- `ripgrep.md`：英文
- `ripgrep.zh-hant.md`：繁體中文

至少要有其中一個，缺少的語言會顯示另一種語言的內容。

```yaml
---
title: ripgrep
subtitle: Fast recursive text search
catalog: cli
tags: [search, rust]
date: 2026-12-23
sources:
  - https://raw.githubusercontent.com/BurntSushi/ripgrep/master/README.md
  - https://raw.githubusercontent.com/BurntSushi/ripgrep/master/GUIDE.md
url: https://github.com/BurntSushi/ripgrep
---
自己的心得寫在這裡，會顯示在 sources 前面。
```

| 欄位       | 必填 | 說明                                                                |
| ---------- | ---- | ------------------------------------------------------------------- |
| `title`    | 是   | 標題，每個語言的檔案都要寫                                          |
| `subtitle` | 否   | 一句說明                                                            |
| `catalog`  | 否   | 側邊欄分類，可用的值在 `site.config.ts`；沒設定的放在最後的「其他」 |
| `date`     | 是   | 加入日期                                                            |
| `order`    | 否   | 排序數字，小的在前；沒設定的排在後面，依標題字母排序                |
| `tags`     | 否   | 小寫英數字，可用連字號                                              |
| `sources`  | 否   | GitHub raw 網址，一個網址或一份清單，依序顯示，在 build 時抓取      |
| `url`      | 否   | 官網或 repo                                                         |

`catalog`、`date`、`order`、`tags`、`sources`、`url` 兩種語言共用，寫在其中一個檔案就好。

`url` 或 `sources` 指向 GitHub repo 時，頁面上方會顯示小卡：星號數、授權、程式語言、最後更新與是否封存。資料在 build 時取得，GitHub 未登入每小時只允許 60 次請求，資源變多時請設定環境變數 `GITHUB_TOKEN`。

## 使用者推薦

在 `apps/web/src/content/users/` 新增 `<username>.yaml`，內容會顯示在 `/users/<username>/`：

```yaml
name: Miru # 選填，預設用檔名
url: https://example.com # 選填
recommends:
  - resource: ripgrep
    note: 推薦的理由，選填
  - fzf
```

## 網站設定

功能都在 `packages/resource-index`，`apps/web` 只有設定與內容：

- `site.config.ts`：站名、介紹、分類與正式網址
- `src/content/`：資源與使用者推薦
- `public/`：favicon 等靜態檔案

在 `site.config.ts` 設定 `url` 後才會輸出 canonical 與 hreflang。

抓取失敗時，依序使用上次 build 留在 `dist/sources/` 的版本，以及 `url` 網站上的版本。

## 授權

程式碼採用 [MIT](LICENSE)。從 GitHub 載入的文件仍屬原作者，依各專案的授權。
