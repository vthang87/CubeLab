# CubeLab v6

Website học và giải Rubik 3×3 theo CFOP, dành cho người Việt. Đây là bản xuất mã nguồn của phiên bản đang chạy, commit b83bb003ac08abd3ea37fe8136eb9f6abaa75af6.

Live: https://cubelab-cfop-thang.vthang87.chatgpt.site

## Chạy local

Yêu cầu Node.js 18 trở lên. Không cần cài dependencies.

```bash
npm run dev
```

Mở http://localhost:8080. Camera hoạt động trên localhost hoặc HTTPS, khi trình duyệt được cấp quyền. Truy cập qua HTTP bằng địa chỉ IP LAN có thể không mở được camera.

Có thể host trực tiếp thư mục dist/ trên Nginx, Caddy, Cloudflare Pages hoặc bất kỳ static web host nào. Không cần database hoặc backend.

## Chức năng

- Thư viện 12 tình huống Cross, 41 F2L, 57 OLL, 21 PLL.
- Quét camera thời gian thực, tự chụp khi màu ổn định, tự chuyển mặt.
- Chỉnh thủ công 54 ô, kiểm tra mỗi màu đủ 9 ô.
- Hiệu chỉnh góc xoay ảnh và hai quy ước vị trí đỏ/cam; xác nhận khi có phương án.
- Tính lời giải CFOP bằng thuật toán local.
- Mô hình 3D với animation xoay tầng, kéo góc nhìn, tự chạy, tạm dừng, tiến/lùi, đặt lại và chỉnh tốc độ.
- Lưu tiến độ học trên localStorage.

## Cấu trúc

```
dist/
  index.html      Giao diện, các màn hình học và giải
  style.css       CSS responsive
  cube.js        Mô hình 54 sticker, phép xoay và dữ liệu mẫu
  animation.js   Renderer Canvas 3D, geometry và animation engine
  solver.js      Cross pattern database, F2L/OLL/PLL search
  app.js         Thư viện CFOP, học tập, trình phát mẫu
  scan.js        Camera, hiệu chỉnh trạng thái, trình phát lời giải
tests/
  animation.test.js  Kiểm thử Node VM/DOM giả lập
scripts/
  serve.js       Static server cho development localhost
AGENTS.md         Tài liệu bàn giao AI agent
```

## Kiểm thử

```bash
npm test
```

Test kiểm tra 18 phép xoay hình học, trạng thái cuối của solver, tiến/lùi, pause/resume, autoplay và hủy animation. Dữ liệu camera thật và hiển thị trên iPhone cần kiểm thử trực tiếp.

Các công thức CFOP được sinh bằng phép ghép, có thể dài hơn công thức thi đấu chuẩn. Camera nhận diện từng mặt, chưa theo dõi tự động mọi nước xoay vật lý. Hai sơ đồ màu hỗ trợ có trắng/vàng, xanh lá/xanh dương, đỏ/cam đối diện.
