# 拾签 · Shiqian

[简体中文](#简体中文) · [English](#english) · [下载项目 / Download ZIP](https://github.com/free2way/bookmark/archive/refs/heads/main.zip)

在本机为浏览器书签自动分类、检查重复网址，并导出为按分类整理的 HTML 文件。

Organize browser bookmarks locally, review duplicate URLs, and export an HTML file with a folder for each category.

## 简体中文

拾签支持**简体中文、English、日本語**，无需账号或 API 密钥。第一次打开时，应用会根据浏览器语言选择界面，其他语言默认显示简体中文。点击侧栏底部的地球图标旁的语言菜单即可切换，手机上先点左上角菜单。浏览器会记住你的选择。

![拾签中文界面，显示示例书签、自动分类、星标和原文件夹](docs/screenshots/zh.png)

### 直接写入浏览器（扩展版）

1. 下载并解压项目，保留其中的 `extension` 文件夹。打开 Chrome 的 `chrome://extensions/`，开启「开发者模式」，点击「加载已解压的扩展程序」，选择包含 `manifest.json` 的 `extension` 文件夹。安装时需要书签权限。
2. 点击浏览器工具栏里的拾签扩展图标，在新标签页选择「读取浏览器书签」，核对数量后导入。扩展使用当前浏览器配置，无需启动本机服务。**如果你已在文件版或本机版整理过**，先在原应用下载 HTML，再将文件拖入扩展版。三种模式的存储空间彼此独立。
3. 整理后点击「导出 → 写入浏览器」，选择「书签栏」或「其他书签」等可用位置，填写新文件夹名称，点击「核对写入」。检查位置和数量，再点「确认写入」。也可选择「下载 HTML」。
4. 写入会在新文件夹中添加整个书签库的 HTTP(S) 链接，保留重复项。原有书签保持不变。同一位置已有同名文件夹时需要改名。开启浏览器同步后，新增内容可能同步到其他设备。写入期间请保持标签页打开，中断时先检查已创建的内容再决定是否重试。

![写入浏览器前选择保存位置并检查分类和跳过的地址](docs/screenshots/write-zh.png)

### 快速开始

下载并解压项目，双击 `index.html` 即可离线试用。示例数据可用于试验搜索、分类和去重。首次导入会替换示例数据。

1. **获取书签。** 在 Chrome 打开 `chrome://bookmarks/`，从右上角的 ⋮ 菜单选择「导出书签」。保留原始 HTML 作为备份，把文件拖进拾签，或点击「导入 HTML」。
2. **检查分类。** 先查看「待确认」。悬停分类标签或打开「更多操作 → 编辑书签」查看分类依据。点击标签可调整分类，勾选多条可批量移动。按 `⌘ K` 或 `Ctrl K` 在当前视图中搜索标题、网址、原文件夹或分类。
3. **检查重复项。** 「重复书签」按完整网址分组，协议、查询参数或锚点不同的链接会分别保留。确认去重时，每组优先保留第一条星标书签，否则保留最早导入的一条。移动、移除和去重后可在提示条上撤销。
4. **导回浏览器。** 点击「导出 → 下载 HTML」，核对分类与数量，设置顶层文件夹名称并下载。在 Chrome 的同一菜单中选择「导入书签」。Chrome 会新增书签，先核对新目录，再决定如何处理旧书签。

### 直接读取本机浏览器

安装 Node.js 24 后，在项目目录运行 `npm start`，或在 macOS 上双击 `启动拾签.command`。打开[本机版拾签](http://127.0.0.1:4391/)，使用期间保持服务运行。随项目提供的 `index.html` 已打包，运行服务无需安装构建依赖。

点击「读取浏览器书签」，如有多个配置，选择目标配置，再核对来源、总数与重复组数。确认后才导入。拾签只在你操作时读取，原浏览器书签保持不变。

本机服务在 macOS、Windows 和 Linux 的 Chrome、Edge、Brave 和 Chromium 标准目录中查找 `Default` 和 `Profile N` 下的 `Bookmarks` 与 `AccountBookmarks`。账号书签单独列出。若配置目录自定义或没有读取权限，可改用 HTML 导入。独立文件版也可以手动选择无扩展名的 `Bookmarks` 文件。在 Mac 文件选择器中按 `⌘ ⇧ G` 可前往 `~/Library/Application Support/Google/Chrome/Default/Bookmarks`。

### 持续整理与备份

- **分类规则**　拾签按域名、标题、网址路径和原文件夹在本机分类，支持中英日关键词。点「书签分类」旁的加号新建「数据库」，再到「分类规则」添加关键词 `Oracle`，指定「数据库」，预览影响数量后应用。关键词按字面匹配标题或网址，忽略大小写。多条匹配时优先采用第一条，手动分类和从拾签导出文件恢复的分类优先保留。
- **增量导入**　下次在同一浏览器、同一地址打开，默认只追加新网址，保留现有分类、星标和规则。浏览器里的改名和删除不会自动同步。「替换整个书签库」会清除已有调整。
- **本地存储**　书签库保存在当前浏览器的 IndexedDB 中，语言偏好保存在 localStorage 中。独立文件版与本机服务版的存储空间分开。清理浏览器数据、移动文件或退出隐私窗口可能使本地数据不可用，请定期导出。分类过程不会上传书签、访问目标网站或请求外部图标。点击链接会打开对应网站。
- **导出范围**　导出包含整个书签库，按「顶层文件夹 → 分类 → 书签」组织。内置分类使用当前界面语言，自定义分类和书签标题保持原文。Netscape 书签 HTML 会保留网址、标题、可用的收藏日期及支持的内嵌图标。原文件夹层级、空文件夹、星标和规则不包含在内。Chrome 可能跳过特殊协议链接。导出文件可能包含私人网址，请妥善保管。

## English

Shiqian runs locally without an account or API key. The interface supports **Simplified Chinese, English and Japanese**. On first use, it follows your browser language and falls back to Simplified Chinese. Choose a language next to the globe at the bottom of the sidebar. On mobile, open the top-left menu first. Your browser remembers the choice.

![Shiqian in English showing sample bookmarks, suggested categories, stars and original folders](docs/screenshots/en.png)

### Save directly to your browser with the extension

1. Download and unzip the project. Keep the `extension` folder in place. Open `chrome://extensions/` in Chrome, enable **Developer mode**, click **Load unpacked** and select the `extension` folder containing `manifest.json`. The extension requests the bookmarks permission.
2. Open Shiqian from the browser toolbar. Choose **Read browser bookmarks** and check the count before importing. The extension uses the current browser profile without a local server. **Already organized a library?** Download HTML in the original app and drop it into the extension. The extension, standalone file and local service each have separate storage.
3. Choose **Export → Save to browser**, select a destination such as the bookmarks bar, name the new folder and click **Review**. Check the destination and count before clicking **Save bookmarks**. You can also choose **Download HTML**.
4. The extension adds all HTTP(S) links in the library, including duplicates, under a new folder. It leaves existing bookmarks in place and asks for a different name if that folder exists. Browser sync may copy additions to other devices. Keep the tab open during the operation. If interrupted, inspect the new folder before retrying.

![Review the destination, categories and skipped URLs before saving](docs/screenshots/write-en.png)

### Quick start

Download and unzip the project, then open `index.html` in your browser. Try searching, moving bookmarks and removing duplicates offline with the sample library. Your first import replaces the samples.

1. **Import a copy.** Open `chrome://bookmarks/` in Chrome and choose **Export bookmarks** from the top-right ⋮ menu. Keep the original HTML file as a backup. Drop it onto Shiqian or choose **Import HTML**.
2. **Check categories.** Start with **Needs review**. Hover over a category or open **More actions → Edit bookmark** to see why it was chosen. Click the category to change it, or select several bookmarks to move them together. Press `⌘ K` or `Ctrl K` to search the current view by title, URL, original folder or category.
3. **Review duplicates.** **Duplicates** groups matching URLs. Different protocols, query strings and fragments count as separate links. Once you confirm removal, each group keeps its first starred copy or, if none are starred, the first copy imported. Use **Undo** in the notification after moving or removing bookmarks.
4. **Return to Chrome.** Choose **Export → Download HTML**, check the category counts, name the parent folder and download the file. In Chrome, choose **Import bookmarks** from the same menu. Chrome adds new entries, so check the imported folders before changing the originals.

### Read local browser profiles

With Node.js 24 installed, run `npm start` in the project directory. On macOS you can also double-click `启动拾签.command`. Open [Shiqian on this device](http://127.0.0.1:4391/) and keep the service running while you work. The included `index.html` is ready to use, so the service needs no build dependencies.

Choose **Read browser bookmarks**, select a profile if prompted, and check the source, bookmark count and duplicate groups before confirming. Shiqian reads a copy on demand and leaves the browser’s bookmarks unchanged.

The service looks for `Bookmarks` and `AccountBookmarks` in standard `Default` and `Profile N` directories for Chrome, Edge, Brave and Chromium on macOS, Windows and Linux. Account bookmarks appear separately. For custom locations or restricted profiles, use HTML import. In standalone mode you can also choose a `Bookmarks` file manually. On macOS, press `⌘ ⇧ G` in the file picker and enter `~/Library/Application Support/Google/Chrome/Default/Bookmarks`.

### Rules, storage and backups

- **Category rules.** Local rules check domains, titles, URL paths and original folders using Chinese, English and Japanese keywords. For example, create a Databases category with the **+** beside **Categories**, then add `Oracle` under **Category rules** and preview the changes. Keywords match literal text in titles or URLs, ignoring case. The first match wins. Manual assignments and categories restored from a Shiqian export take priority.
- **Repeat imports.** Reopen the same file or address in the same browser. **Add new URLs only** skips existing URLs and keeps categories, rules and stars. Renames and deletions in the browser do not sync. **Replace library** clears previous edits.
- **Local storage.** The library lives in IndexedDB and the language preference in localStorage. Standalone and local service modes have separate storage. Export regularly, especially before moving the file, clearing site data or leaving private mode. Classification does not upload bookmarks, visit websites or fetch external icons. Opening a link visits that site.
- **Exports.** Each Netscape bookmark HTML file contains the entire library, organized by parent folder, category and bookmark. Built-in folder names follow the interface language. Custom categories and bookmark titles keep their original text. Exports retain URLs, titles, available dates and supported embedded icons. They omit the old folder hierarchy, empty folders, stars and rules. Chrome may skip non-web URLs. Keep exports private if they contain sensitive links.

## 开发与测试 / Development

使用 Node.js 24 在项目根目录运行以下命令。Run these commands from the project root with Node.js 24.

```sh
npm ci
npm test
npm run build
npm start
```

| 文件 / File | 用途 / Purpose |
| --- | --- |
| `src/core.js` | 分类、去重和 HTML 读写 / Classification, duplicate detection and HTML import/export |
| `src/main.js`, `src/page.html`, `src/style.css` | 界面与交互 / Interface and interactions |
| `src/i18n.js`, `src/translations.json` | 语言选择与翻译 / Language selection and translations |
| `browser-source.mjs`, `server.mjs` | 仅限本机的只读浏览器接口 / Read-only browser access on the loopback interface |
| `src/bookmarks.js`, `extension/` | 扩展版读写书签 / Extension bookmark access |
| `build.mjs` | 构建独立文件和扩展版 / Builds standalone and extension versions |

书签解析与图标 / Bookmark parsing and icons · [htmlparser2](https://github.com/fb55/htmlparser2) · [Lucide](https://lucide.dev/) · [Simple Icons](https://simpleicons.org/)
