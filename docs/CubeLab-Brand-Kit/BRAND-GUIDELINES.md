# CubeLab — Brand guidelines v1.0

## 1. Brand essence
**Name:** CubeLab  
**Vietnamese tagline:** Hiểu cách xoay. Giải nhanh hơn.  
**English tagline:** Understand the moves. Solve faster.  
**Product description:** Học, quét và giải Rubik 3×3 theo CFOP, với camera realtime và mô phỏng 3D.

**Personality:** chính xác, trực quan, thân thiện và tiến bộ. CubeLab hướng dẫn người dùng hiểu từng nước xoay thay vì chỉ đưa ra lời giải.

## 2. Logo
Biểu tượng gồm ba mặt của một khối 3×3, với nhóm màu teal và một ô vàng tượng trưng cho khoảnh khắc tìm ra lời giải. Logo chữ sử dụng hình dáng Manrope Bold đã chuyển thành vector path.

- Primary: logo-primary.svg, dùng trên nền trắng hoặc sáng.
- Reversed: logo-reversed.svg, dùng trên nền Deep Ink.
- Monochrome: logo-mono-dark.svg / logo-mono-light.svg, dùng khi bị giới hạn màu.
- Symbol: symbol.svg, dùng ở trước nhãn thương hiệu, avatar hoặc layout nhỏ.
- App icon: app-icon.svg, dùng cho web/PWA. Dùng phiên bản maskable cho hệ thống có crop icon.

Giữ khoảng trống tối thiểu bằng chiều rộng một ô sticker trong biểu tượng. Không kéo giãn, xoay riêng biểu tượng, đổi thứ tự màu hoặc thêm viền/đổ bóng mạnh. Đề nghị wordmark rộng ít nhất 120px; dưới kích thước này dùng app icon hoặc symbol.

## 3. Colors
| Token | Hex | Vai trò |
|---|---|---|
| Deep Ink | #142A35 | nền tối, chữ chính |
| Cube Teal | #0E7668 | CTA, link, điều khiển đang chọn |
| Mint | #38C5A8 | trạng thái tích cực, nhấn trên nền tối |
| Solve Yellow | #F8D54C | điểm nhấn thương hiệu, không dùng làm chữ trên nền sáng |
| Surface | #FFFFFF | card, dialog |
| Background | #F4F7F6 | nền sáng |
| Soft Teal | #E9F6F2 | selected state |
| Muted | #536772 | chú thích |
| Border | #CADBD6 | đường phân cách |
| Error | #B52636 | lỗi hoặc trạng thái không hợp lệ |

Màu mô hình Rubik và màu camera là một hệ thống độc lập: trắng #F7F7F3, vàng #FBD849, đỏ #ED4C53, cam #FF893D, xanh lá #22B887, xanh dương #367CE9. Không đổi tên hoặc gộp các màu này chỉ để phù hợp branding. Giữ rõ sự khác biệt đỏ/cam và vàng/trắng.

## 4. Typography
- Manrope Bold cho tên thương hiệu và heading.
- Inter Regular/Bold cho giao diện, tiếng Việt và nội dung dài.
- Monospace (SF Mono / Consolas / ui-monospace) cho công thức R U R′ U′.
- Fallback: system-ui, sans-serif.
- Heading: 28–48px; body: 16px; label: 14px; công thức: 20–32px.
- Logo vector không cần cài font. Font giao diện không được đóng gói; agent triển khai có thể dùng font local có giấy phép phù hợp hoặc fallback.

## 5. UI direction
Sử dụng nền sáng, chữ Deep Ink, CTA Cube Teal. Trong màn hình camera và mô hình 3D, ưu tiên nền tối để phân biệt các ô màu. Khoảng bo góc 12–20px, khoảng cách theo lưới 4/8px. Yellow chỉ là điểm nhấn và mint dùng cho trạng thái tích cực; lỗi dùng màu đỏ riêng kèm thông báo. Không chỉ dựa vào màu để báo đúng/sai, nên thêm biểu tượng và chữ.

## 6. Handoff for developers
- Thêm các asset logo/icon vào thư mục static của project. Thay logo hiện tại bằng logos/logo-primary.svg và giữ alt="CubeLab".
- Sử dụng icons/favicon.ico hoặc icons/icon-32.png làm favicon.
- Dùng icons/icon-180.png làm Apple touch icon.
- design-tokens/manifest-example.json cung cấp metadata/icon PWA mẫu; chỉnh URL theo cấu trúc deploy. Không tự đăng ký service worker chỉ bằng branding.
- design-tokens/colors.css chứa các biến CSS; tích hợp từng token tương ứng với theme hiện tại.
- icons/app-icon-ios-1024.png là icon vuông nền kín, cho iOS nếu sau này làm app native.
- Asset PNG và SVG có cùng thiết kế. SVG nên dùng cho web, PNG dành cho môi trường yêu cầu raster.

## Scope
Đây là bộ nhận diện được tạo cho CubeLab v6, chưa thay đổi mã nguồn hoặc website đang chạy. Tên thương hiệu chưa được tra cứu nhãn hiệu/domain; kiểm tra trước khi thương mại hóa.
