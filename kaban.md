# AtlasLogo — Kanban Board (`kaban.md`)

> Bảng theo dõi toàn bộ đầu việc **đã hoàn thành** và **dự toán công việc sắp tới** cho **AtlasLogo (`atlaslogo.com`)**.  
> Quy ước ước lượng: `XS` (< 1h) · `S` (1–3h) · `M` (0.5–1 ngày) · `L` (2–3 ngày) · `XL` (1 tuần+)

---

## ✅ Done — Đã hoàn thành

### 1. Kiến trúc lõi, Dữ liệu & SDK đa nền tảng
- [x] Khởi tạo kiến trúc **Single Source of Truth** (`data/` + `logos/`) với **0 runtime dependencies**.
- [x] Xây dựng **27 Country Packs** hoàn chỉnh (`ae`, `au`, `br`, `ca`, `ch`, `cn`, `de`, `es`, `fr`, `gb`, `hk`, `id`, `in`, `it`, `jp`, `kr`, `mx`, `nl`, `pl`, `sa`, `se`, `sg`, `th`, `tr`, `tw`, `us`, `vn`) + `global`: **214 ngân hàng**, **1.030 thương hiệu** (phủ dày toàn diện đủ 16 ngành hàng: Finance 35, Housing 19, Education 31, Transfers 19, Health 29, Coffee 21, Dining 55, Utilities 64, Entertainment 74, Streaming 41, Cloud 76, Travel 83, Groceries 87, Software 121, Transport 123, Shopping 152), **18 mạng thẻ & ví**, **1.103 mẫu sao kê** (`data/fixtures/statements.json`, phủ mọi thương hiệu), **1.283 shadcn registry items**.
- [x] Viết engine làm giàu sao kê thẻ offline (`matchMerchant` / `match_merchant`) với tách tiền tố aggregator, chuẩn hoá token, khớp alias, gắn mã ISO 18245 MCC & parity 100% giữa **JS (ESM/CJS)** và **Python SDK**.
- [x] Xây dựng wrapper cho **React**, **Vue 3**, **Svelte 5** và công cụ CLI `npx atlaslogo` hỗ trợ `--json` cho AI Agents.
- [x] Tự động sinh **shadcn/ui Registry** (`registry.json` + component JSON trong `registry/`).
- [x] Đóng gói bộ **AI Agent Skill** (`AGENTS.md`, `CLAUDE.md`, `skills/atlaslogo/SKILL.md`, `.claude-plugin/plugin.json`).

### 2. Kho tài sản SVG & Đồ hoạ MIT gốc
- [x] Đồng bộ & làm sạch XML **1.189 SVG màu chính thức** (đạt **94.2%** trên tổng 1.262 thương hiệu/ngân hàng/mạng thẻ, chỉ còn 73 placeholder) từ Wikimedia Commons, VectorLogoZone, svgl.app, Simple Icons và website chính chủ, kèm nhật ký nguồn `extra/sources.json` (mọi SVG hợp lệ XML, qua kiểm duyệt bảo mật SVG). Bản mono của ngân hàng không có trên Simple Icons được in một màu từ logo màu chính chủ (`scripts/derive-mono.mjs`: 169 bản mono).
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
| ~~`L-02`~~ | ~~GitHub Secrets (Cloudflare, Docker) + branch protection cho `main`~~ ✅ auto-deploy + Docker Cloud Sandbox đã chạy thật | | | |
| `L-03` | Tạo trang **Polar.sh** (`polar.sh/atlaslogo`) + sản phẩm *Any amount* & gắn `VITE_POLAR_DONATE_URL`, `VITE_WAITLIST_URL` | `P0` | `S` (1h) | Gắn `POLAR_WEBHOOK_SECRET` trên Cloudflare Worker để nhận webhook |
| ~~`L-04`~~ | ~~Publish bản đầu lên **npm** & **PyPI**~~ ✅ npm `0.1.0`, trusted publisher trên npm + PyPI; `v0.1.1`–`v0.1.4` phát hành qua workflow | | | |
| `L-05` | Thay nốt **73 logo màu placeholder** còn lại sau đợt mở rộng 27 quốc gia (đã thay 38 logo chính thức trên PR #18) | `P2` | `M` (0.5 ngày) | ✅ `lieferando`, `techcombank`, `kotak`, `emirates-nbd`, `bp`, `accor`, `wechat-pay` và 31 logo khác đã xong. Còn lại 73 thương hiệu (đa phần bị chặn Cloudflare hoặc chưa có SVG trên Commons) |
| ~~`L-06`~~ | ~~Ảnh Open Graph & meta `og:*`/`twitter:*`~~ ✅ `web/public/og.png` | | | |

---

## 📋 Up Next — Backlog ngắn hạn (Ưu tiên P1 · Dự toán: 2–3 tuần)

| ID | Đầu việc | Ưu tiên | Dự toán | Giá trị mang lại |
| :--- | :--- | :---: | :---: | :--- |
| ~~`B-01`–`B-04`~~ | ~~Country Pack Wave 2 (`kr`, `sg`, `ca`, `au`) + Wave 3 (`vn`, `in`, `br`, `nl`, `ch`, ...)~~ ✅ Đã ship **27 Country Packs** ở `v0.1.4` (riêng bộ City Atlas Seals mới vẽ sau) | | | |
| `B-01b` | Vẽ thêm bộ **City Atlas Seals** gốc (MIT) cho đợt thành phố mới (Seoul, Singapore, Toronto, Sydney, Ho Chi Minh City...) | `P2` | `L` (2–3 ngày) | Mở rộng bộ 5 thành phố hiện tại (`new-york`, `london`, `paris`, `berlin`, `tokyo`) |
| `B-05` | ✅ Đã lên 579 mẫu sao kê (mỗi thương hiệu ≥1 dòng). Còn lại: thu thập dòng sao kê **thật** từ người dùng & fuzzy confidence tuning | `P1` | `M` (0.5 ngày) | Tăng độ chính xác thực chiến khi gặp chuỗi viết tắt lạ từ thẻ Visa/Mastercard |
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
