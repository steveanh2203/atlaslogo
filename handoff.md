# AtlasLogo — Project Handoff Guide

> **Thương hiệu chính thức:** **AtlasLogo**  
> **Tên miền:** `https://atlaslogo.com`  
> **GitHub Repository:** `https://github.com/steveanh2203/atlaslogo`  
> **Mô hình:** Open core — phần lõi (logo, matcher, SDK/CLI, `/api/match` tự host, icon ngành & City Atlas) miễn phí MIT vĩnh viễn; tài trợ qua Polar.sh & GitHub Sponsors. Dự kiến thu phí: Match API host sẵn (API key, hạn mức, cam kết uptime) và gói Pro icon vẽ theo phong cách riêng. Không bao giờ bán logo thương hiệu của bên thứ ba.  
> **Ngày cập nhật:** 2026-12-06

---

## 1. Tổng quan sản phẩm

**AtlasLogo** là thư viện mã nguồn mở, **offline-first**, **0 runtime dependencies** cung cấp:
1. **Logo chính thức (SVG/PNG)** của ngân hàng, mạng thẻ thanh toán & thương hiệu tiêu dùng, tổ chức theo **27 Country Packs** (`ae`, `au`, `br`, `ca`, `ch`, `cn`, `de`, `es`, `fr`, `gb`, `hk`, `id`, `in`, `it`, `jp`, `kr`, `mx`, `nl`, `pl`, `sa`, `se`, `sg`, `th`, `tr`, `tw`, `us`, `vn` + `global`: **214 ngân hàng**, **1.030 thương hiệu**, **18 mạng thẻ**, **1.283 shadcn registry items**).
2. **Engine làm giàu sao kê thẻ offline (`matchMerchant` / `match_merchant`)** đồng nhất 100% giữa JavaScript và Python — tự động bóc tiền tố aggregator (`SQ *`, `PAYPAL *`, `CRV*`, `TST*`, ...), khớp alias thương hiệu, gắn mã **ISO 18245 MCC**, danh mục chi tiêu và mã màu thương hiệu (0ms latency, không cần API key).
3. **Tài sản đồ hoạ MIT gốc vẽ riêng cho AtlasLogo**:
   - **16 Fintech Category Icons** (`logos/categories/`)
   - **5 bộ City Atlas Artwork** (`new-york`, `london`, `paris`, `berlin`, `tokyo`) × 3 phong cách (`line`, `duotone`, `seal` 200×200)
   - **Logo thương hiệu AtlasLogo** (`logos/brand/atlaslogo-mark.svg`, `web/public/favicon.svg`)
4. **Đa nền tảng từ 1 nguồn chân lý duy nhất (`data/` + `logos/`)**:
   - JS/TS ESM + CJS (`atlaslogo`), React (`atlaslogo/react`), Vue (`atlaslogo/vue`), Svelte (`atlaslogo/svelte`)
   - CLI `npx atlaslogo` hỗ trợ `--json` cho AI Coding Agents
   - **shadcn/ui Registry** (tự động sinh tại `registry.json` & `registry/*.json`)
   - **Python SDK** (`pip install atlaslogo`)
   - **AI Agent Skill** (`AGENTS.md`, `CLAUDE.md`, `skills/atlaslogo/SKILL.md`, `.claude-plugin/plugin.json`)
   - **Web Storefront + Cloudflare Worker Edge API** (`/api/health`, `/api/match`, `/api/webhooks/polar`)

---

## 2. Cấu trúc thư mục & kiến trúc

```text
├── data/
│   ├── global/               # aggregators.json, networks.json, categories.json, merchants.json, atlas.json
│   ├── countries/            # 27 quốc gia (country.json, banks.json, merchants.json)
│   ├── fixtures/             # statements.json (1.103 mẫu sao kê, mỗi thương hiệu ≥1 dòng, test parity JS + Python)
│   └── removed.json          # danh sách blocklist takedown bản quyền (CI fail nếu bị thêm lại)
├── logos/
│   ├── brand/                # atlaslogo-mark.svg (logo chính thức của dự án)
│   ├── banks/                # SVG ngân hàng theo quốc gia
│   ├── merchants/            # SVG thương hiệu tiêu dùng
│   ├── networks/             # SVG mạng thẻ & ví thanh toán
│   ├── categories/           # 16 icon danh mục MIT gốc
│   └── atlas/                # 15 artwork 5 thành phố (line, duotone, seal) MIT gốc
├── extra/
│   ├── sources.json          # sổ cái nguồn press-kit / Wikimedia / Simple Icons đã xác minh
│   ├── sponsor/tiers.json    # 3 cách tài trợ (ô tài trợ, gói Pro, tùy ý) + 4 quốc gia đề xuất tiếp theo
│   └── pricing.json          # gói Pro icon & Match API trả phí (trang /pricing)
├── src/                      # core.js (0 deps), react.js, vue.js, svelte/index.js
├── bin/                      # atlaslogo.js (CLI) & component.js (sinh React/Vue/Svelte)
├── python/                   # Python SDK (python/src/atlaslogo/) & unittest parity
├── scripts/                  # build, test, registry, web-assets, sync-logos, py-bundle, server
├── web/                      # Vite + React 19 + Tailwind v4 storefront (atlaslogo.com)
├── worker/                   # Cloudflare Worker phục vụ SPA + /api/*
├── registry/ & registry.json # shadcn registry (tự sinh, không sửa tay)
├── Dockerfile & docker-compose.yml & .devcontainer/
├── .github/workflows/        # ci.yml, sandbox.yml, deploy.yml, release.yml, codeql.yml (xem mục CI/CD)
├── handoff.md                # Tài liệu bàn giao này
└── kaban.md                  # Bảng Kanban tiến độ & kế hoạch dự toán
```

---

## 3. Quy ước thiết kế & kỹ thuật bắt buộc (Invariants)

### Giao diện Web (`web/`)
- **Dual Theme (Dark mặc định + Light switch không nhấp nháy)**:
  - **Dark Obsidian**: `--color-paper: #111215`, `--color-sheet: #17181c`, `--color-well: #0d0e11` (không dùng đen tuyệt đối `#0a0a0a` và không dùng xám nhạt bị đục).
  - **Light Pure White**: `--color-paper: #ffffff`, `--color-sheet: #f8f9fa`, `--color-well: #f1f3f5` (**tuyệt đối không dùng màu kem/beige**).
  - **Accent**: Signal Orange `#ff4f00`.
- **Các trang & route chính**:
  - `/` — Landing page: Hero 3D Fibonacci Sphere → Logo Wall, Stats, Country Index, City Artwork viewer, Statement Matcher 5 bước, Use Cases, Sponsor teaser (`#sponsor`).
  - `/logos` — Thư viện đầy đủ: thẻ logo **hình vuông bo góc (`aspect-square rounded-2xl`)**, sidebar lọc theo quốc gia (cờ SVG `CountryFlag.tsx`) + phân loại ngành nghề (`lucide-react` icons), nhóm `By country | By industry`, mở **popup modal giữa màn hình (`LogoDialog`)** tải SVG/PNG.
  - `/docs` — Tài liệu kỹ thuật đầy đủ 13 mục, thanh TOC dính bên trái, component `CodeBlock.tsx` có syntax highlight màu tương phản cao (zero dependency).
  - `/sponsor` & `/#sponsor` — Ủng hộ *Any amount* qua Polar + cách giúp không tốn tiền. Chỉ hiện các lựa chọn có `status: "live"` trong `extra/sponsor/tiers.json` (ô tài trợ & gói Pro đang ẩn).
  - `/pricing` — Gói Pro icon & Match API. Đã dựng nhưng không có trên menu/footer cho tới khi `extra/pricing.json` có `status: "live"`.
  - Đường dẫn lạ → trang 404 "Card declined".

### Luật kỹ thuật & pháp lý
1. **Không tự vẽ / AI-generate logo có bản quyền của ngân hàng/thương hiệu.** Chỉ dùng SVG từ nguồn press-kit/chính thức ghi trong `extra/sources.json`, hoặc giữ trạng thái `placeholder` cho đến khi có nguồn xác minh.
2. **Không thêm runtime dependency** vào root `package.json` hay `pyproject.toml`.
3. **JS & Python Matcher phải trùng khớp 100%** trên `data/fixtures/statements.json`.
4. **Không bịa số liệu giả** (không fake số tiền tài trợ, không fake logo sponsor).
5. **Mọi thay đổi phải pass `npm run verify`** trước khi commit/push.

---

## 4. Lệnh vận hành thường ngày

```bash
# Cài đặt dependencies (lần đầu)
npm install
pnpm --dir web install

# Chạy toàn bộ pipeline kiểm thử (JS + CLI + shadcn registry + Python + Web TS/Vite build)
npm run verify

# Chạy dev server frontend (hot reload)
npm run web:dev

# Chạy server production preview cục bộ (phục vụ web/dist + /api/health + /api/match)
PORT=8080 node scripts/server.mjs

# Chạy trong Docker Sandbox
docker compose run --rm sandbox
docker compose up --build app
```

---

## 5. CI/CD

| Workflow | Chạy khi | Làm gì |
| --- | --- | --- |
| `ci.yml` | mọi PR (kể cả fork), push `main` | actionlint; Node 20/22/24; Python 3.10–3.13; web build; build Dockerfile (stage builder chạy `npm run verify`) + smoke test. Job `CI passed` gom tất cả, dùng làm check bắt buộc của branch protection |
| `codeql.yml` | PR, push `main`, thứ Hai hằng tuần | CodeQL cho JS/TS, Python, workflows |
| `sandbox.yml` | push `main`, 02:17 mỗi đêm (giờ VN), chạy tay | Tạo **Docker Cloud Sandbox** (kit `shell`, 2 CPU / 4 GiB, TTL 1h), chạy `scripts/sandbox-verify.sh` (clone sạch → `docker build` → smoke test) rồi xóa sandbox. Không bao giờ chạy cho PR, để code từ fork không đụng tới tài khoản Docker |
| `deploy.yml` | sau khi `CI` xanh trên `main` (`workflow_run`), chạy tay | Deploy Cloudflare Workers (environment `production`) + đẩy image `ghcr.io/steveanh2203/atlaslogo:latest` |
| `release.yml` | push tag `v*` | Kiểm tra tag khớp `package.json` & `pyproject.toml` → `npm run verify` → npm (provenance) + PyPI + GHCR semver + GitHub Release |

**Secrets cần thêm** (Settings → Secrets and variables → Actions); thiếu secret nào thì job đó ghi chú và bỏ qua, không làm đỏ CI:
- `DOCKER_USERNAME`, `DOCKER_PAT` — cho `sandbox.yml` (PAT quyền Read, tạo ở app.docker.com → Account settings → Personal access tokens).
- `CLOUDFLARE_API_TOKEN` (template "Edit Cloudflare Workers"), `CLOUDFLARE_ACCOUNT_ID` — cho `deploy.yml`.
- npm & PyPI: ưu tiên **trusted publishing** (không cần token): đăng ký repo `steveanh2203/atlaslogo` + workflow `release.yml` (environment `npm` / `pypi`) trên npmjs.com và pypi.org. Hoặc dùng `NPM_TOKEN` / `PYPI_API_TOKEN`.

Chạy kiểm tra Docker Cloud Sandbox bằng tay từ máy có `sbx`:
```bash
sbx --cloud create shell --name atlaslogo-check --ttl 1h --on-timeout delete
sbx --cloud exec atlaslogo-check sh -c "curl -fsSL https://raw.githubusercontent.com/steveanh2203/atlaslogo/main/scripts/sandbox-verify.sh | sh"
sbx --cloud rm --force atlaslogo-check
```

---

## 6. Checklist Go-Live Production (`atlaslogo.com`)

### Bước 1 — Trỏ tên miền & deploy Cloudflare Workers
1. ✅ Đã mua `atlaslogo.com` (Spaceship), nameserver trỏ về Cloudflare (`bristol` / `kellen.ns.cloudflare.com`), zone gói Free.
2. ✅ Worker `atlaslogo` đã gắn custom domain `atlaslogo.com` và `www.atlaslogo.com` (`routes` trong `wrangler.jsonc`); `atlaslogo.thegotbiz.workers.dev` giữ làm dự phòng.
3. Thêm GitHub Actions Secrets tại **GitHub Repo → Settings → Secrets and variables → Actions**:
   - `CLOUDFLARE_API_TOKEN` (quyền Workers Scripts Edit)
   - `CLOUDFLARE_ACCOUNT_ID`
   - Từ đó mỗi lần CI xanh trên `main`, workflow `.github/workflows/deploy.yml` sẽ tự động build và deploy lên `atlaslogo.com`.

### Bước 2 — Kích hoạt tài trợ Polar.sh
1. Tạo organization **`atlaslogo`** trên [polar.sh](https://polar.sh) và một sản phẩm *Any amount* (người mua tự chọn số tiền, một lần hoặc hằng tháng). Trang `/sponsor` có 3 lựa chọn trong `extra/sponsor/tiers.json`: ô tài trợ và gói Pro hiện là "coming soon", chỉ *Any amount* mở thanh toán. Gói Pro và Match API (giá đặt lúc ra mắt) nằm ở `extra/pricing.json`, trang `/pricing`.
2. Thêm GitHub Actions **Variables** (tab Variables trong Actions Settings):
   - `VITE_POLAR_DONATE_URL` (link thanh toán *Any amount*)
   - `VITE_WAITLIST_URL` (nút "Notify me"; mặc định trỏ về trang Releases trên GitHub)
   - `VITE_GITHUB_URL=https://github.com/steveanh2203/atlaslogo`
3. Thiết lập webhook Polar trỏ về `https://atlaslogo.com/api/webhooks/polar` và lưu secret vào Cloudflare Worker:
   ```bash
   npx wrangler secret put POLAR_WEBHOOK_SECRET
   ```

### Bước 3 — Phát hành npm & PyPI ✅
`atlaslogo@0.1.0` đã lên npm (đăng tay, vì npm chỉ nhận trusted publisher cho gói đã tồn tại). Trusted publisher đã khai báo trên cả npmjs.com (environment `npm`) và pypi.org (environment `pypi`), nên các bản sau chỉ cần:
1. Tăng `version` trong `package.json`, `pyproject.toml` và `.claude-plugin/plugin.json`, thêm mục mới vào `CHANGELOG.md`, merge vào `main`.
2. Tạo tag: `git tag -a vX.Y.Z -m "AtlasLogo X.Y.Z" && git push origin vX.Y.Z`

Workflow `.github/workflows/release.yml` tự verify, đăng npm + PyPI (OIDC, không cần token), đẩy image `ghcr.io/steveanh2203/atlaslogo` và tạo GitHub Release.

---

## 7. Các điểm tồn đọng nhỏ cần xử lý sớm

- **77 logo màu vẫn là placeholder monogram** (trên tổng 1.262 thương hiệu/ngân hàng/mạng thẻ; **1.185 logo màu đã là SVG chính thức đạt 93.9%**). Khi tìm được nguồn chính thức, thêm vào `scripts/sync-logos.mjs`, chạy `ONLY=<id> node scripts/sync-logos.mjs` rồi `npm run verify`.
- **Bản mono ngân hàng** không có trên Simple Icons được dựng từ logo màu bằng `scripts/derive-mono.mjs`: màu tối thành mực, màu sáng (chữ trắng/vàng trên khối màu) thành lỗ khoét qua `<mask>`. Màu sáng thực ra là một phần logo (vd. lá xanh nhạt của SMBC) thì khai báo trong `LIGHT_IS_INK`. Sau khi đổi logo màu, xem lại bản mono bằng mắt.
- **12 logo lấy từ website chính chủ** (`provider: "official-site"`): `qonto`, `mercury`, `boursobank`, `nationwide`, `halifax`, `volksbank`, `costa`, `chipotle`, `trainline`, `doutor`, `greggs`, `blue-bottle`. Nếu website đổi markup, `ONLY=<id> node scripts/sync-logos.mjs` sẽ báo lỗi và giữ nguyên file cũ. `bluebottlecoffee.com` trả 403 cho script, nên file đã commit được dựng từ SVG lấy bằng trình duyệt; sync sẽ luôn báo lỗi cho id này, đó là bình thường.
- **Ảnh Open Graph**: `web/public/og.png` (1200×630) dựng bằng Chrome headless từ logo thật; muốn đổi thì dựng lại ảnh mới, meta nằm trong `web/index.html`.
