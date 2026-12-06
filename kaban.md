# AtlasLogo — Kanban Board (`kaban.md`)

> Bảng theo dõi toàn bộ đầu việc **đã hoàn thành** và **dự toán công việc sắp tới** cho **AtlasLogo (`atlaslogo.com`)**.  
> Quy ước ước lượng: `XS` (< 1h) · `S` (1–3h) · `M` (0.5–1 ngày) · `L` (2–3 ngày) · `XL` (1 tuần+)

---

## ✅ Done — Đã hoàn thành

### 1. Kiến trúc lõi, Dữ liệu & SDK đa nền tảng
- [x] Khởi tạo kiến trúc **Single Source of Truth** (`data/` + `logos/`) với **0 runtime dependencies**.
- [x] Xây dựng **5 Country Packs** hoàn chỉnh (`us`, `gb`, `fr`, `de`, `jp`) + `global`: **50 ngân hàng**, **167 thương hiệu**, **10 mạng thẻ & ví**, **169 mẫu sao kê** (`data/fixtures/statements.json`, phủ mọi thương hiệu).
- [x] Viết engine làm giàu sao kê thẻ offline (`matchMerchant` / `match_merchant`) với tách tiền tố aggregator, chuẩn hoá token, khớp alias, gắn mã ISO 18245 MCC & parity 100% giữa **JS (ESM/CJS)** và **Python SDK**.
- [x] Xây dựng wrapper cho **React**, **Vue 3**, **Svelte 5** và công cụ CLI `npx atlaslogo` hỗ trợ `--json` cho AI Agents.
- [x] Tự động sinh **shadcn/ui Registry** (`registry.json` + component JSON trong `registry/`).
- [x] Đóng gói bộ **AI Agent Skill** (`AGENTS.md`, `CLAUDE.md`, `skills/atlaslogo/SKILL.md`, `.claude-plugin/plugin.json`).

### 2. Kho tài sản SVG & Đồ hoạ MIT gốc
- [x] Đồng bộ & làm sạch XML **258 SVG chính thức** từ Wikimedia Commons, VectorLogoZone, svgl.app, Simple Icons và website chính chủ của thương hiệu, kèm nhật ký nguồn `extra/sources.json` (mọi SVG hợp lệ XML, qua kiểm duyệt bảo mật SVG). Bản mono của ngân hàng không có trên Simple Icons được tô lại từ logo màu chính chủ (`scripts/derive-mono.mjs`).
- [x] Sửa độ tương phản logo `sweetgreen.svg` và giữ nguyên `fill` gốc của `stripe.svg`.
- [x] Thiết kế **16 Fintech Category Icons** gốc (MIT) tại `logos/categories/`.
- [x] Vẽ tay **15 tác phẩm City Atlas** gốc (MIT) cho 5 thành phố (`new-york`, `london`, `paris`, `berlin`, `tokyo` — mỗi thành phố 3 bản `line`, `duotone`, `seal`).
- [x] Thiết kế **Logo thương hiệu AtlasLogo** (`logos/brand/atlaslogo-mark.svg`, `web/public/favicon.svg`, `BrandLogo.tsx`).

### 3. Giao diện Storefront (`web/`), Docs & Creative Sponsor
- [x] Xây dựng website bằng **Vite + React 19 + Tailwind v4** hỗ trợ **Dual Theme** (**Dark Obsidian `#111215`** + **Light Pure White `#ffffff`** không flash).
- [x] Trang chủ `/` gồm 3D Fibonacci Sphere → Logo Wall, Stats, Country Index, City Artwork viewer, Statement Matcher tương tác 5 bước, Use Cases.
- [x] Trang `/logos`: lưới thẻ logo **vuông bo tròn (`rounded-2xl`)**, sidebar lọc theo quốc gia dùng **cờ SVG (`CountryFlag`)** + phân loại **ngành nghề (`lucide-react`)**, chế độ nhóm `By country | By industry`, mở **popup modal (`LogoDialog`)** giữa màn hình tải SVG/PNG.
- [x] Trang `/docs`: tài liệu đầy đủ 13 phần, TOC dính, component `CodeBlock.tsx` highlight cú pháp tương phản cao cho cả Dark & Light mode.
- [x] Trang **Sponsor** (`/#sponsor` & `/sponsor`): thẻ thanh toán *Any amount* qua Polar, cách giúp không tốn tiền, quốc gia đề xuất tiếp theo. Ô tài trợ và gói Pro đã thiết kế sẵn nhưng ẩn cho tới khi `status` trong `extra/sponsor/tiers.json` chuyển sang `live`.
- [x] Trang **/pricing** (gói Pro icon & Match API) đã dựng, ẩn khỏi menu cho tới khi `extra/pricing.json` có `status: "live"`.
- [x] **Trang 404** ("Card declined") cho đường dẫn lạ.
- [x] Nút **Copy SVG** và đoạn code React/Vue/Svelte/shadcn/Python/HTML trong popup `LogoDialog` (B-06 cũ).

### 4. DevOps, Edge API, Rebrand & Bàn giao
- [x] Cấu hình **Cloudflare Worker** (`worker/index.js`, `wrangler.jsonc`) phục vụ SPA + `/api/health`, `/api/match`, `/api/webhooks/polar`.
- [x] Cấu hình **Docker Cloud Sandbox** (`Dockerfile` 3-stage, `docker-compose.yml`, `.devcontainer/`) và **GitHub Actions CI/CD** (`ci.yml`, `deploy.yml`, `release.yml`).
- [x] **CI/CD chuẩn open source**: `ci.yml` (actionlint, Node 20/22/24, Python 3.10–3.13, web, Docker build + smoke test, job gom `CI passed`), `codeql.yml`, `sandbox.yml` (kiểm tra từ đầu trong Docker Cloud Sandbox), `deploy.yml` (chỉ deploy sau khi CI xanh), `release.yml` (trusted publishing npm/PyPI), Dependabot, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `CODEOWNERS`.
- [x] Chuyển đổi toàn diện thương hiệu từ `MarkAtlas` sang **AtlasLogo (`atlaslogo.com`)**, dọn file thừa, viết `handoff.md` và `kaban.md`.
- [x] Kiểm thử toàn hệ thống (`npm run verify` pass 100%) và đẩy mã nguồn lên GitHub (`steveanh2203/atlaslogo`).

---

## 🚀 Ready to Launch — Sẵn sàng Go-Live (Ưu tiên P0 · Dự toán: ~4–6 giờ)

| ID | Đầu việc | Ưu tiên | Dự toán | Ghi chú triển khai |
| :--- | :--- | :---: | :---: | :--- |
| ~~`L-01`~~ | ~~Mua tên miền & trỏ DNS~~ ✅ `atlaslogo.com` (Spaceship → Cloudflare), custom domain trong `wrangler.jsonc` | | | |
| `L-02` | Thêm GitHub Secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `DOCKER_USERNAME`, `DOCKER_PAT`; bật branch protection cho `main` (check bắt buộc: `CI passed`) | `P0` | `XS` (15m) | Auto-deploy sau khi CI xanh + kiểm tra Docker Cloud Sandbox mỗi đêm (xem `handoff.md` mục 5) |
| `L-03` | Tạo trang **Polar.sh** (`polar.sh/atlaslogo`) + sản phẩm *Any amount* & gắn `VITE_POLAR_DONATE_URL`, `VITE_WAITLIST_URL` | `P0` | `S` (1h) | Gắn `POLAR_WEBHOOK_SECRET` trên Cloudflare Worker để nhận webhook |
| `L-04` | Publish bản đầu tiên **`v0.1.0`** lên **npm** & **PyPI** | `P0` | `S` (1h) | Thêm `NPM_TOKEN`, `PYPI_API_TOKEN` rồi chạy `git tag v0.1.0 && git push --tags` |
| `L-05` | Thay 3 logo màu còn là placeholder (`blue-bottle`, `lieferando`, `greggs`; website chặn tải tự động) và 16 bản mono ngân hàng có khối màu/chữ sáng | `P1` | `S` (1–2h) | Tải tay từ press kit, thêm vào `OFFICIAL_SITE` trong `scripts/sync-logos.mjs` hoặc vẽ bản một màu từ nguồn chính chủ |
| ~~`L-06`~~ | ~~Ảnh Open Graph & meta `og:*`/`twitter:*`~~ ✅ `web/public/og.png` | | | |

---

## 📋 Up Next — Backlog ngắn hạn (Ưu tiên P1 · Dự toán: 2–3 tuần)

| ID | Đầu việc | Ưu tiên | Dự toán | Giá trị mang lại |
| :--- | :--- | :---: | :---: | :--- |
| `B-01` | **Country Pack Wave 2 — South Korea (`kr`)** + Seoul Seal (Line/Duotone/Seal) | `P1` | `M` (1 ngày) | KakaoBank, Toss, KB, Shinhan, Coupang, Baemin, Naver Pay... |
| `B-02` | **Country Pack Wave 2 — Singapore (`sg`)** + Marina Bay Seal | `P1` | `M` (1 ngày) | DBS, OCBC, UOB, Grab, FairPrice, PayNow, ShopBack... |
| `B-03` | **Country Pack Wave 2 — Canada (`ca`)** + Toronto Seal | `P1` | `M` (1 ngày) | RBC, TD, Scotiabank, Wealthsimple, Tim Hortons, Loblaws... |
| `B-04` | **Country Pack Wave 2 — Australia (`au`)** + Sydney Seal | `P1` | `M` (1 ngày) | CommBank, ANZ, Westpac, Up, Woolworths, Coles, Afterpay... |
| `B-05` | ✅ Đã lên 169 mẫu (mỗi thương hiệu ít nhất 1 dòng). Còn lại: thu thập dòng sao kê **thật** từ người dùng & fuzzy confidence tuning | `P1` | `M` (0.5 ngày) | Tăng độ chính xác thực chiến khi gặp chuỗi viết tắt lạ từ thẻ Visa/Mastercard |
| `B-07` | Tích hợp dữ liệu sponsor thật từ **Polar API / Webhook** vào Founding Backers Wall | `P2` | `M` (0.5 ngày) | Tự động hiển thị logo/tên sponsor ngay khi họ thanh toán xong |
| `B-08` | **Hosted Match API trả phí**: API key, hạn mức theo gói, đếm lượt gọi trong `worker/`, bán qua Polar.sh | `P1` | `L` (chưa ước lượng) | Nguồn thu chính từ công ty fintech; bản tự host vẫn miễn phí |
| `B-09` | **Gói Pro icon đầu tiên**: bộ icon thanh toán vẽ theo phong cách riêng của AtlasLogo (SVG + Figma + React), giấy phép thương mại | `P2` | `XL` (chưa ước lượng) | Nguồn thu từ designer; không chứa logo thương hiệu hay bản vẽ lại của chúng |

---

## 🗺️ Future Roadmap — Trung & Dài hạn (Ưu tiên P2 · Dự toán: Q2–Q3)

| ID | Đầu việc | Ưu tiên | Dự toán | Mô tả |
| :--- | :--- | :---: | :---: | :--- |
| `R-01` | **Country Pack Wave 3**: Vietnam (`vn`), India (`in`), Brazil (`br`), Netherlands (`nl`), Switzerland (`ch`) | `P2` | `XL` (1–2 tuần) | Mở rộng độ phủ toàn cầu cho fintech đa thị trường |
| `R-02` | **Figma Plugin chính thức (`AtlasLogo for Figma`)** | `P2` | `L` (3 ngày) | Tìm kiếm & kéo thả SVG logo/city seals thẳng trong Figma không cần mở web |
| `R-03` | **CDN Assets (`cdn.atlaslogo.com`)** + Edge caching header chuẩn Immutable | `P2` | `S` (3h) | Cho phép nhúng thẳng `<img src="https://cdn.atlaslogo.com/banks/chase.svg" />` |
| `R-04` | **MCP Server (`@atlaslogo/mcp`)** cho Claude / Cursor / Antigravity | `P2` | `M` (1 ngày) | Agent gọi trực tiếp tool `search_logo`, `match_statement`, `get_country_pack` |
| `R-05` | **Chiến dịch Launch cộng đồng**: Product Hunt, Show HN, X/Twitter demo video, Reddit (`r/webdev`, `r/fintech`) | `P1` | `M` (2 ngày) | Thu hút 1,000+ GitHub Stars đầu tiên và Founding Company Backers |
