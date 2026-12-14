# 論文陪讀・本地版（paper-companion-local）

Mac 上的 PDF 論文閱讀器：直接打開電腦裡的 PDF，選一段文字就能請 Claude 用**整篇論文**當背景，以繁體中文解釋。畫的螢光筆、筆記會**直接寫回原本的 PDF**，成為標準 PDF 註解，用 Adobe Acrobat 打開也看得到、可以繼續改。

這是一個 [Claude artifact](https://support.claude.com/en/articles/18516354-install-an-artifact-as-an-app)，要在 Claude 桌面版裡「安裝為 App」才能讀寫電腦上的檔案。呼叫 Claude 用的是你自己帳號的額度。

想在 iPad、iPhone 上也能讀、筆記跨裝置同步，請看姊妹專案 [paper-companion-cloud（雲端版）](https://github.com/s90311a2001/paper-companion-cloud)。

[English below](#english)

| 首頁 | 閱讀與問 Claude |
|---|---|
| ![首頁](docs/home.png) | ![閱讀](docs/reader.png) |

## 本地版和雲端版怎麼選

| | 本地版（這個） | 雲端版 |
|---|---|---|
| 裝置 | 只有 Mac（安裝成 App） | iPad、iPhone、Mac、瀏覽器 |
| PDF 放在哪 | 你電腦裡原本的位置 | 上傳到你的 Claude 帳號（每份 ≤ 32 MB，共 1 GB） |
| 筆記存在哪 | 直接寫進原本的 PDF | 雲端，各裝置即時同步；Mac 可另外放一份給 Adobe 用 |
| 和 Adobe 一起用 | 同一個檔案，兩邊都能改 | 透過 Mac 上的同步資料夾 |
| Claude 對話、導讀卡 | 存在 Claude 帳號 | 存在 Claude 帳號 |

## 功能

- **開啟論文**：瀏覽資料夾、用檔名搜尋（Spotlight）、最近使用的 PDF，或直接把 PDF 拖進視窗。檔案改名或搬位置，對話紀錄也會自動接上。
- **問 Claude**：解釋這段、翻譯成中文、拆解長句、名詞解釋、這段在全文的角色、前後呼應、批判性閱讀、框選圖表提問、考考我。回答裡的〔p.12〕可以點，直接跳到那一頁。
- **中文論文也適用**：短詞會變成「查詞」，段落會變成「白話改寫」和中文版的「拆解長句」。
- **導讀卡**：第一次打開時整理研究問題、方法、章節地圖、關鍵術語。
- **長文件模式**：整本書或博論會先做每頁重點，之後提問時送重點加上最相關的幾頁全文。
- **筆記**：螢光筆、底線、畫筆、文字框、便利貼、橡皮擦、復原／重做，1～2 秒內自動存回 PDF。
- **閱讀輔助**：目錄、縮圖、全文搜尋、輸入頁碼跳頁、快捷鍵。

## 安裝（每個人裝自己的一份）

每個人都要從這個 repo 發布**自己的** artifact。這樣資料、空間、額度都在自己帳號，作者之後更新也不會影響你。

### 最簡單：把連結丟給你的 Claude

在Mac 的 Claude 桌面版開一個新對話，貼上：

> 幫我安裝這個：https://github.com/s90311a2001/paper-companion-local

Claude 會照著下面「給 Claude 的安裝步驟」把它發布成你自己的一份，完成後給你連結。之後：在 Claude 桌面版打開這個 artifact →「安裝為 App」，從「應用程式」打開，按「允許」讓它讀寫檔案。

### 如果你的 Claude 打不開 GitHub

有些帳號或設定下，Claude 沒辦法直接下載 GitHub 上的檔案。這時候：

1. 在這個頁面按綠色的「Code」→「Download ZIP」，解壓縮。
2. 在新對話裡把 `app/` 資料夾裡的 **7 個檔案**全部附上（`cmaps.json` 約 1.5 MB，是顯示中日韓文 PDF 用的，也要附），再貼上：「請照 https://github.com/s90311a2001/paper-companion-local 的 README 裡『給 Claude 的安裝步驟』，用我附上的檔案幫我安裝。」

### 給 Claude 的安裝步驟（For Claude: how to install）

使用者請你安裝這個專案時，請照這些步驟做：

1. 取得 `app/` 資料夾的 7 個檔案：`index.html`、`app.js`、`pdfann.js`、`pdf.min.js`、`pdf.worker.min.js`、`pdf-lib.min.js`、`cmaps.json`。可以 `git clone --depth 1 https://github.com/s90311a2001/paper-companion-local`，或用使用者附上的檔案。
2. 把這 7 個檔案**原封不動**發布成一個**新的** artifact：標題「論文陪讀」，`index.html` 是首頁，其他檔案用原本的檔名放在同一層。不要修改、壓縮或重寫任何檔案。
3. 發布之後宣告這些 capabilities：`{"desktop": {}, "db": {}, "user": {}, "sample": {"images": true}, "ui": {"claims": "all"}}`
4. 把 artifact 的連結給使用者。

Steps for Claude: get the 7 files in `app/` (clone the repo or use the files the user attached), publish them unchanged as a new multi-file artifact titled "論文陪讀" with `index.html` as the entry page, then declare the capabilities above, and give the user the link. If you cannot reach GitHub, ask the user to download the ZIP and attach the 7 files.

### 更新到新版

到這個 repo 下載新版，在**同一個 artifact 的對話**裡附上新檔案，請 Claude「用這些檔案發布成這個 artifact 的新版本，capabilities 不變」。更新後第一次打開時，App 會再詢問一次檔案權限。

## 注意事項

- **只支援 macOS**（搜尋、最近使用的檔案、在 Finder 中顯示都用到 macOS 的功能）。
- **原始備份**：第一次存筆記前，會在同一個資料夾留一份「檔名（原始備份）.pdf」，確認筆記都正常後可以自己刪掉。
- **不要兩邊同時改**：畫筆記時，先把 Adobe 裡同一份檔案關掉，兩邊同時存檔可能互相蓋掉。App 會偵測外部修改並合併，但盡量避免同時開著改。
- **有數位簽章的 PDF**：為了不破壞簽章，筆記會另存成「檔名（筆記）.pdf」。
- **有加密保護的 PDF**：筆記無法寫進檔案，會改存在 Claude 帳號裡。在論文陪讀裡看得到，用 Adobe 打開看不到。有開啟密碼的 PDF 不能開。
- **掃描版 PDF**：抽不出文字，Claude 讀不到全文；可以用「框選」把某一塊拍給 Claude 看。
- **用量**：每次提問都會把整篇論文送給 Claude（中文大約四、五十頁），會用到帳號額度；Opus 用得最多。

## 程式結構

| 檔案 | 內容 |
|---|---|
| `app/index.html` | 介面與樣式；`claude-artifacts-manifest` 宣告需要 `full-access` 權限 |
| `app/app.js` | 主程式：檔案瀏覽、閱讀器、筆記工具、存檔與外部修改合併、Claude 功能 |
| `app/pdfann.js` | 用 pdf-lib 讀寫標準 PDF 註解（Highlight、Underline、Ink、FreeText、Text） |

- **存檔**：讀檔 → 套用筆記 → 用 pdf.js 和 pdf-lib 重新解析檢查 → 寫到暫存檔再改名取代原檔。檢查沒通過時原檔不會被修改。
- **論文識別**：PDF 的 Info 字典裡記一個 `PaperReaderID`，另外用前三頁文字的 SHA-256 當指紋，所以改名或搬位置仍能接上對話。
- **雲端資料**：對話、導讀卡、長文件的每頁重點，存在 artifact 資料庫中每位使用者私有的 `data/users/<uid>/`。

## 授權

本專案自己的程式碼採用 [MIT License](LICENSE)。內附的 PDF.js、Adobe CMap、pdf-lib 等第三方檔案依各自授權發布，見 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

本專案不是 Anthropic 的官方產品。

---

<a id="english"></a>
## English

**paper-companion-local** is a Mac PDF reader for academic papers that runs as an installed Claude artifact. Open any PDF on your Mac, select a passage, and Claude explains it in Traditional Chinese with the whole paper as context. Highlights and notes are written straight back into the original PDF as standard annotations, so Adobe Acrobat can show and edit them (a one-time backup copy is kept beside the file). For iPad/iPhone support and cross-device sync, see the sister project [paper-companion-cloud](https://github.com/s90311a2001/paper-companion-cloud).

**Install your own copy:** paste this repo's link into a new chat in the Claude desktop app on your Mac and say "install this for me" (Claude follows the steps in the section "給 Claude 的安裝步驟"). If your Claude cannot reach GitHub, download the ZIP, attach the 7 files in `app/`, and ask Claude to publish them unchanged as a new artifact with `index.html` as the entry page, then declare the capabilities `{"desktop": {}, "db": {}, "user": {}, "sample": {"images": true}, "ui": {"claims": "all"}}`. Then choose "Install as app" and allow file access when asked. macOS only.

The project's own code is MIT-licensed; bundled third-party files keep their licenses (see `THIRD_PARTY_NOTICES.md`). Not an official Anthropic product.
