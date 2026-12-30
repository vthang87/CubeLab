# CubeLab v7.0

Website học Rubik 3×3 theo từng tầng, dành cho người Việt. Màn hình mặc định là **Học Rubik**. Các chức năng CFOP, camera và giải tự động của v6 nằm trong **Nâng cao**.

## Chạy local

Yêu cầu Node.js 18 trở lên.

```bash
npm install
npm run dev
```

Mở http://localhost:8080. Camera hoạt động trên localhost hoặc HTTPS, khi trình duyệt được cấp quyền. Truy cập qua HTTP bằng địa chỉ IP LAN có thể không mở được camera.

Build tĩnh:

```bash
npm run build
npm run preview
```

`npm run build` ghi artifact vào `dist/` (kèm `manifest.webmanifest` và `sw.js`). Có thể host `dist/` trên Nginx, Caddy, Cloudflare Pages hoặc bất kỳ static web host nào. Không cần database hoặc backend. Service worker chỉ hoạt động trên bản build, không chạy trong `npm run dev`.

## Điều hướng

- **Học Rubik** (mặc định, trừ khi mở liên kết `?scan=`): ba tầng học — Tầng 1 trắng, Tầng 2 hai tầng dưới, Tầng 3 hoàn thiện bắt đầu bằng chữ thập vàng.
- **Nâng cao**: Giải tự động, Thư viện CFOP, Luyện tập, và Ký hiệu.
- Liên kết `?scan=` mở thẳng Nâng cao → Giải tự động với trạng thái đã nhập.

## Học Rubik

Mỗi bài có năm phần: mục tiêu, nhận diện, công thức, mô phỏng 3D, luyện tập tự làm.

- Tiến độ lưu ở `localStorage` khóa `cubelab-learn-v1`.
- Bài chỉ được đánh dấu hoàn thành khi luyện tập đạt predicate mục tiêu, không phải khi chỉ xem mô phỏng.
- Ca gắn `demo` chỉ để xem.
- Gợi ý theo cấp chưa có trong v7.0.

Giáo trình giữ trắng ở mặt dưới và vàng ở mặt trên. Góc trắng dùng lặp `R U R' U'`. Mặt vàng dùng Sune sau khi căn hướng cầm.

## Nâng cao — chức năng v6

- Thư viện 12 tình huống Cross, 41 F2L, 57 OLL, 21 PLL.
- Quét camera thời gian thực, tự chụp khi màu ổn định, tự chuyển mặt.
- Chỉnh thủ công 54 ô, kiểm tra mỗi màu đủ 9 ô.
- Hiệu chỉnh góc xoay ảnh và hai quy ước vị trí đỏ/cam; xác nhận khi có phương án.
- Sao chép mã 54 ô hoặc liên kết `?scan=` rút gọn; dán mã thô, mã base64url hoặc liên kết đầy đủ.
- Tính lời giải CFOP bằng thuật toán local.
- Mô hình 3D với animation xoay tầng, kéo góc nhìn, tự chạy, tạm dừng, tiến/lùi, đặt lại và chỉnh tốc độ.
- Lưu tiến độ thư viện CFOP trên localStorage (`cubelab-learned`).
- Lưu trạng thái quét dở trên localStorage (`cubelab-scan-v1`); liên kết `?scan=` được ưu tiên hơn dữ liệu đã lưu.
- Cài đặt như ứng dụng PWA và dùng offline sau lần tải đầu. Khi có bản mới, ứng dụng hỏi trước khi tải lại.

## Cấu trúc

```
src/
  core/                 cube.ts, solver.ts, animation.ts, animator.ts
  learn/                Giáo trình LBL, predicate, engine, tiến độ
  features/learn        Trang chủ học, bài học, luyện tập
  features/library      Thư viện CFOP
  features/scanner      Camera, hiệu chỉnh trạng thái, nhập ?scan=
  features/player       Trình phát thư viện và lời giải
  components/ui         Thành phần shadcn/ui
  hooks                 useCamera, useTurnAnimator
index.html              Điểm vào Vite
vite.config.ts          Vite + React + Tailwind v4
tests                   Vitest trong src/**/*.test.ts(x)
AGENTS.md               Tài liệu bàn giao AI agent
CHANGELOG.md            Nhật ký phiên bản
```

## Scripts

```bash
npm run dev        # Vite, cổng 8080
npm run build      # tsc -b && vite build → dist/
npm run preview    # phục vụ bản build
npm test           # vitest run
npm run typecheck  # tsc -b
npm run cf:preview # build + wrangler dev (giả lập Cloudflare local)
npm run deploy     # build rồi deploy Worker `cubelab`
```

## Deploy lên Cloudflare

App được deploy dưới dạng Cloudflare Worker chỉ phục vụ file tĩnh (Workers Static Assets), cấu hình trong `wrangler.jsonc` (`assets.directory` = `./dist`).

```bash
npx wrangler login   # đăng nhập Cloudflare (một lần)
npm run deploy       # build rồi deploy Worker `cubelab`
```

- Tên miền riêng: thêm `"routes": [{ "pattern": "cube.example.com", "custom_domain": true }]` vào `wrangler.jsonc`.
- `public/_headers` đặt `no-cache` cho `index.html`, `sw.js`, `manifest.webmanifest` để PWA nhận bản mới, và cache dài hạn cho `/assets/*`.
- Trong CI dùng biến môi trường `CLOUDFLARE_API_TOKEN` và `CLOUDFLARE_ACCOUNT_ID` thay cho `wrangler login`.

## Kiểm thử

Test kiểm tra 18 phép xoay hình học, solver, animation, giáo trình LBL, điều hướng học, và luyện tập. Dữ liệu camera thật và hiển thị trên iPhone cần kiểm thử trực tiếp.

Các công thức CFOP được sinh bằng phép ghép, có thể dài hơn công thức thi đấu chuẩn. Camera nhận diện từng mặt, chưa theo dõi tự động mọi nước xoay vật lý. Hai sơ đồ màu hỗ trợ có trắng/vàng, xanh lá/xanh dương, đỏ/cam đối diện.
