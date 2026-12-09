# Chrome Web Store listing — Quartile

## Name
Quartile

## Summary (max 132 characters)

- **English:** Show citation counts, journal metrics and JCR, CAS, CCF and warning-list labels beside papers on researchmap.
- **日本語:** researchmap の論文一覧に被引用数・雑誌指標と、JCR・中国科学院分区・CCF・警告リストのラベルを表示します。
- **中文:** 在 researchmap 论文列表旁显示被引用数、期刊指标，以及 JCR、中科院分区、CCF、预警名单等标签。

## Detailed description (English)

Quartile adds journal and citation information next to each paper on researchmap researcher pages.

- Citation counts from OpenAlex, matched by DOI. Papers without a DOI can be matched by title, using the author names you enter.
- OpenAlex 2-year mean citedness and h-index for each journal.
- Optional journal tables, chosen in the options page: JCR Impact Factor and Quartile (2024, 2025), CAS journal partitions (2021–2023, 2025), XR ranking (2026), CCF recommended list (2026), CCF T-grade (2025), and international warning lists (2020–2025).
- Interface in English, 日本語 and 中文.

Tables are downloaded from the public ShowJCR repository on GitHub the first time they are enabled, and cached for 30 days. Quartile does not bundle any ranking data.

Quartile is an unofficial tool. It is not affiliated with researchmap, JST, Clarivate, OpenAlex, the CAS, or the CCF.

## Single purpose

Display journal and citation metrics for papers listed on researchmap.

## Permission justifications

| Permission / host | Why it is needed |
|---|---|
| `storage` | Save the language, enabled tables, author names and cached results on the device. |
| `unlimitedStorage` | The cached journal tables are several megabytes when many are enabled. |
| `https://researchmap.jp/*` | Read the paper list on researcher pages and show labels beside each paper. |
| `https://api.openalex.org/*` | Look up citation counts and journal metrics for each paper. |
| `https://raw.githubusercontent.com/*` | Download the public CSV journal tables from the ShowJCR repository. |

## Data handling (for the developer declarations)

- Collects no personal data. Author names are stored only on the device and are never sent anywhere.
- Sends only paper DOIs or titles, publication years and journal ISSNs to OpenAlex.
- Does not sell data, does not use it for advertising or creditworthiness, and does not transfer it to third parties beyond the requests above.
- Does not execute remote code. Downloaded files are data (CSV), parsed locally.

## Privacy policy URL

Host `PRIVACY.md` from the GitHub repository and paste its URL here: `https://github.com/mingchao-sun/quartile/blob/main/PRIVACY.md`

## Store graphics

- Icon 128×128: `icons/icon128.png` (provided)
- Small promo tile 440×280: `store/promo-440x280.png` (provided)
- Screenshots 1280×800 (1–5 required): **must be taken from the real extension in Chrome**. Suggested set:
  1. A researcher page with citation and JCR labels beside papers.
  2. Options page: table selection.
  3. Options page in 日本語.
  4. Options page in English, showing author names.
  5. A paper with CCF or warning-list labels.
- Optional marquee 1400×560: not yet created.

## Release notes — v1.1.0

- **English:**
  - Fix a bug where papers without a DOI were cached as "not indexed" for 30 days if visited before setting author names.
  - Fix HTTP error handling for OpenAlex title search, OpenAlex journal lookup, and researchmap paper detail fetches so transient rate limits (429/502) are not cached.
  - Add an optional OpenAlex API key setting in Options to avoid shared-IP daily limits on title search.
  - Index Chinese journal titles (`中文刊名`) in CCF-T 2025 (and XR 2026) so all 68 CCF-T 2025 journals are matched.
  - Support dynamically loaded paper lists on researchmap, open Options when clicking the toolbar icon, and let "Clear cache" clear both table and paper caches.
- **日本語:**
  - 著者名設定前に閲覧したDOIなし論文が30日間「未収録」としてキャッシュされる不具合を修正。
  - OpenAlex検索・雑誌情報取得およびresearchmap詳細ページ取得のHTTPエラー処理を追加し、一時的な制限（429/502）が誤ってキャッシュされないよう改善。
  - オプション画面に任意のOpenAlex APIキー設定を追加（題名検索のIP共有上限を回避）。
  - CCF-T 2025等の中国語誌名（`中文刊名`）インデックスに対応（全68誌を網羅）。
  - 動的に追加読み込みされる論文リストへの自動表示、ツールバーアイコンクリックでのオプション画面起動、キャッシュ全消去に対応。
- **中文:**
  - 修复在未填写作者名前访问页面时，无 DOI 论文会被错误缓存为空结果 30 天导致后续填写作者名仍不生效的 Bug。
  - 补齐 OpenAlex 标题检索、期刊查询及 researchmap 详情页请求的 HTTP 状态码校验，避免限流（429/502）时误判或缓存空结果。
  - 选项页新增可选的 OpenAlex API Key 配置，避免共享 IP 下的标题检索每日限额。
  - 修复 CCF-T 2025 中文刊名未索引问题，完整覆盖全部 68 本期刊。
  - 支持 researchmap 动态加载论文自动补标；点击工具栏图标可直接打开选项页；「清除缓存」同时清理数据表与论文指标缓存。

## Before submitting

1. Fill in the copyright holder in `LICENSE`.
2. Confirm the name "Quartile" is free in the Chrome Web Store, and check for trademark conflicts.
3. Test every language and at least one table of each type on a real researcher page.
4. Publish the GitHub repository and use its `PRIVACY.md` URL.
5. Pay the one-time developer registration fee and upload the ZIP of the extension folder (without `tests/`, `store/`, `.gitignore`, `README.md`).
