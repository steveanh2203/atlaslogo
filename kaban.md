# AtlasLogo — Kanban Board (`kaban.md`)

> Bảng theo dõi toàn bộ đầu việc **đã hoàn thành** và **dự toán công việc sắp tới** cho **AtlasLogo (`atlaslogo.com`)**.  
> Quy ước ước lượng: `XS` (< 1h) · `S` (1–3h) · `M` (0.5–1 ngày) · `L` (2–3 ngày) · `XL` (1 tuần+)

---

## ✅ Done — Đã hoàn thành

### 1. Kiến trúc lõi, Dữ liệu & SDK đa nền tảng
- [x] Khởi tạo kiến trúc **Single Source of Truth** (`data/` + `logos/`) với **0 runtime dependencies**.
- [x] Xây dựng **5 Country Packs** hoàn chỉnh (`us`, `gb`, `fr`, `de`, `jp`) + `global`: **29 ngân hàng**, **55 thương hiệu**, **10 mạng thẻ & ví**, **30 mẫu sao kê** (`data/fixtures/statements.json`).
- [x] Viết engine làm giàu sao kê thẻ offline (`matchMerchant` / `match_merchant`) với tách tiền tố aggregator, chuẩn hoá token, khớp alias, gắn mã ISO 18245 MCC & parity 100% giữa **JS (ESM/CJS)** và **Python SDK**.
- [x] Xây dựng wrapper cho **React**, **Vue 3**, **Svelte 5** và công cụ CLI `npx atlaslogo` hỗ trợ `--json` cho AI Agents.
- [x] Tự động sinh **shadcn/ui Registry** (`registry.json` + 115 component JSON trong `registry/`).
- [x] Đóng gói bộ **AI Agent Skill** (`AGENTS.md`, `CLAUDE.md`, `skills/atlaslogo/SKILL.md`, `.claude-plugin/plugin.json`).

### 2. Kho tài sản SVG & Đồ hoạ MIT gốc
- [x] Đồng bộ & làm sạch XML **106 SVG chính thức** từ Wikimedia Commons, VectorLogoZone, svgl.app, Simple Icons kèm nhật ký nguồn `extra/sources.json` (155/155 SVG hợp lệ XML, qua kiểm duyệt bảo mật SVG).
- [x] Sửa độ tương phản logo `sweetgreen.svg` và giữ nguyên `fill` gốc của `stripe.svg`.
- [x] Thiết kế **16 Fintech Category Icons** gốc (MIT) tại `logos/categories/`.
- [x] Vẽ tay **15 tác phẩm City Atlas** gốc (MIT) cho 5 thành phố (`new-york`, `london`, `paris`, `berlin`, `tokyo` — mỗi thành phố 3 bản `line`, `duotone`, `seal`).
- [x] Thiết kế **Logo thương hiệu AtlasLogo** (`logos/brand/atlaslogo-mark.svg`, `web/public/favicon.svg`, `BrandLogo.tsx`).

### 3. Giao diện Storefront (`web/`), Docs & Creative Sponsor
- [x] Xây dựng website bằng **Vite + React 19 + Tailwind v4** hỗ trợ **Dual Theme** (**Dark Obsidian `#111215`** + **Light Pure White `#ffffff`** không flash).
- [x] Trang chủ `/` gồm 3D Fibonacci Sphere → Logo Wall, Stats, Country Index, City Artwork viewer, Statement Matcher tương tác 5 bước, Use Cases.
- [x] Trang `/logos`: lưới thẻ logo **vuông bo tròn (`rounded-2xl`)**, sidebar lọc theo quốc gia dùng **cờ SVG (`CountryFlag`)** + phân loại **ngành nghề (`lucide-react`)**, chế độ nhóm `By country | By industry`, mở **popup modal (`LogoDialog`)** giữa màn hình tải SVG/PNG.
- [x] Trang `/docs`: tài liệu đầy đủ 13 phần, TOC dính, component `CodeBlock.tsx` highlight cú pháp tương phản cao cho cả Dark & Light mode.
- [x] Khu vực tài trợ **06 Sponsor** (`/#sponsor` & `/sponsor`): thiết kế sáng tạo **AtlasLogo Patron Pass** tương tác (đóng dấu vote quốc gia kế tiếp, chọn gói, live preview tên/công ty lên hộ chiếu & Founding Backers Wall, dải hỗ trợ 0 đồng).

### 4. DevOps, Edge API, Rebrand & Bàn giao
- [x] Cấu hình **Cloudflare Worker** (`worker/index.js`, `wrangler.jsonc`) phục vụ SPA + `/api/health`, `/api/match`, `/api/webhooks/polar`.
- [x] Cấu hình **Docker Cloud Sandbox** (`Dockerfile` 3-stage, `docker-compose.yml`, `.devcontainer/`) và **GitHub Actions CI/CD** (`ci.yml`, `deploy.yml`, `release.yml`).
- [x] Chuyển đổi toàn diện thương hiệu từ `MarkAtlas` sang **AtlasLogo (`atlaslogo.com`)**, dọn file thừa, viết `handoff.md` và `kaban.md`.
- [x] Kiểm thử toàn hệ thống (`npm run verify` pass 100%) và đẩy mã nguồn lên GitHub (`steveanh2203/atlaslogo`).

---

## 🚀 Ready to Launch — Sẵn sàng Go-Live (Ưu tiên P0 · Dự toán: ~4–6 giờ)

| ID | Đầu việc | Ưu tiên | Dự toán | Ghi chú triển khai |
| :--- | :--- | :---: | :---: | :--- |
| `L-01` | Mua tên miền `atlaslogo.com` & trỏ DNS vào Cloudflare Worker | `P0` | `XS` (30m) | Mua qua Cloudflare Registrar hoặc Porkbun; gắn custom domain trong `wrangler.jsonc` / Dashboard |
| `L-02` | Cấu hình GitHub Actions Secrets (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`) | `P0` | `XS` (15m) | Kích hoạt auto-deploy lên `atlaslogo.com` mỗi khi push `main` |
| `L-03` | Tạo trang **Polar.sh** (`polar.sh/atlaslogo`) + 3 gói tài trợ & gắn `VITE_POLAR_*_URL` | `P0` | `S` (1h) | Gắn `POLAR_WEBHOOK_SECRET` trên Cloudflare Worker để nhận webhook |
| `L-04` | Publish bản đầu tiên **`v0.1.0`** lên **npm** & **PyPI** | `P0` | `S` (1h) | Thêm `NPM_TOKEN`, `PYPI_API_TOKEN` rồi chạy `git tag v0.1.0 && git push --tags` |
| `L-05` | Thay thế 3 logo placeholder còn lại (`mercury`, `qonto`, `blue-bottle`) bằng SVG chính chủ | `P1` | `S` (1h) | Lấy từ press-kit chính thức, ghi URL nguồn vào `extra/sources.json` |
| `L-06` | Tạo ảnh social share **Open Graph (`web/public/og.png` 1200×630)** & meta tags `og:*`/`twitter:*` | `P1` | `S` (1–2h) | Hiển thị thẻ preview sắc nét khi chia sẻ `https://atlaslogo.com` |

---

## 📋 Up Next — Backlog ngắn hạn (Ưu tiên P1 · Dự toán: 2–3 tuần)

| ID | Đầu việc | Ưu tiên | Dự toán | Giá trị mang lại |
| :--- | :--- | :---: | :---: | :--- |
| `B-01` | **Country Pack Wave 2 — South Korea (`kr`)** + Seoul Seal (Line/Duotone/Seal) | `P1` | `M` (1 ngày) | KakaoBank, Toss, KB, Shinhan, Coupang, Baemin, Naver Pay... |
| `B-02` | **Country Pack Wave 2 — Singapore (`sg`)** + Marina Bay Seal | `P1` | `M` (1 ngày) | DBS, OCBC, UOB, Grab, FairPrice, PayNow, ShopBack... |
| `B-03` | **Country Pack Wave 2 — Canada (`ca`)** + Toronto Seal | `P1` | `M` (1 ngày) | RBC, TD, Scotiabank, Wealthsimple, Tim Hortons, Loblaws... |
| `B-04` | **Country Pack Wave 2 — Australia (`au`)** + Sydney Seal | `P1` | `M` (1 ngày) | CommBank, ANZ, Westpac, Up, Woolworths, Coles, Afterpay... |
| `B-05` | Mở rộng bộ test `statements.json` lên **100+ mẫu sao kê thực tế** & thêm fuzzy confidence tuning | `P1` | `M` (0.5 ngày) | Tăng độ chính xác thực chiến khi gặp chuỗi viết tắt lạ từ thẻ Visa/Mastercard |
| `B-06` | Nút **Copy JSX / Copy Vue / Copy SVG** trực tiếp 1-click trong popup `LogoDialog` | `P1` | `S` (2–3h) | Tiện ích cực mạnh cho cả Designer (copy SVG vào Figma) lẫn Dev (copy JSX) |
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
