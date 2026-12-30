# CubeLab v7 — Product & Implementation Plan

**Ngày:** 30/12/2026  
**Baseline:** CubeLab v6 (`CubeLab-v6.zip`) — commit `b83bb003ac08abd3ea37fe8136eb9f6abaa75af6`  
**Định hướng:** Learn first, Solve second.  
**Brand tagline:** Hiểu cách xoay. Giải nhanh hơn.  
**Trạng thái:** Đặc tả giải pháp để bàn giao coding agent; chưa thực hiện thay đổi mã nguồn.

---

## 1. Mục tiêu sản phẩm

Chuyển CubeLab từ ứng dụng tập trung vào CFOP/giải tự động thành ứng dụng dạy người mới giải Rubik 3×3 theo phương pháp từng tầng (Layer-by-Layer, LBL).

- Chức năng chính: **Học Rubik theo 3 tầng**, không yêu cầu người mới biết CFOP.
- Mỗi bài tập có mục tiêu cụ thể, nhận diện trạng thái, công thức ngắn dễ nhớ và mô phỏng cách di chuyển các viên cạnh/góc tới vị trí đích.
- Ưu tiên hiểu nguyên lý và số lượng công thức cần nhớ thấp, không tối ưu số nước xoay hay tốc độ thi đấu ở giai đoạn nhập môn.
- Chức năng CFOP, camera, giải tự động, thư viện và luyện tập nâng cao hiện có được giữ nguyên, chuyển vào khu vực Nâng cao.
- Mobile-first, sử dụng được khi người học đặt điện thoại cạnh khối Rubik thật.

### Không thuộc phạm vi v7.0

- Viết lại toàn bộ ứng dụng hoặc thay framework.
- Yêu cầu tài khoản, backend, database, AI server.
- Tự nhận diện mọi nước xoay vật lý sau khi quét; đây không phải chức năng đã có của v6.
- Gọi lời giải CFOP hiện tại là lời giải LBL.
- Tự động deploy lên hosting production hoặc tạo repo public khi chưa được duyệt.

## 2. Điều hướng mới

| Khu vực | Nội dung | Vai trò |
|---|---|---|
| Học Rubik | Tầng 1, Tầng 2, Tầng 3 | Màn hình mặc định, luồng chính |
| Nâng cao | Giải tự động (camera/nhập tay), CFOP, thư viện công thức, luyện tập tự do | Bảo toàn chức năng v6 |
| Tiến độ | Tiến độ từng tầng/bài; tiếp tục từ bài đang học | Hiển thị trong Học Rubik, không cần mục điều hướng chính riêng |

Trang chủ chỉ có ba thẻ học chính, mỗi thẻ gồm hình trạng thái mục tiêu, tên tầng, tiến độ và nút học/tiếp tục. Nâng cao là lối vào riêng, không chen lẫn các thuật ngữ F2L/OLL/PLL trên màn hình nhập môn.

- Tầng 1: màu trắng.
- Tầng 2: hai tầng dưới đã hoàn thành.
- Tầng 3: hoàn thiện khối Rubik, bắt đầu bằng chữ thập vàng.
- Cho xem lại bài bất kỳ; trạng thái hoàn thành được kiểm tra độc lập. Trong chế độ học tuần tự, gợi ý bài tiếp theo khi đạt mục tiêu.

## 3. Giáo trình học Rubik 3 tầng

Quy ước minh họa: vàng ở trên (U), trắng ở dưới (D) sau khi dựng chữ thập trắng; các mặt bên xác định theo màu tâm thực tế. Hướng cầm luôn hiển thị rõ trong bài. Ký hiệu R/L/U/D/F/B chỉ mặt tương đối theo hướng cầm, dấu nháy là xoay ngược chiều kim đồng hồ khi nhìn thẳng mặt đó, số 2 là xoay 180°.

Giới thiệu nhanh viên tâm, cạnh (2 màu), góc (3 màu), xoay mặt và cách giữ khối ngay đầu bài đầu tiên; không tạo thêm một tầng học.

### Tầng 1 — Hoàn thành tầng trắng

| ID | Bài học | Điều kiện đạt |
|---|---|---|
| 1.1 | Tạo bông hoa trắng (gợi ý cho người mới) | Bốn cạnh trắng nằm quanh tâm vàng ở mặt trên |
| 1.2 | Tạo chữ thập trắng | Bốn cạnh trắng quanh tâm trắng; màu còn lại của từng cạnh khớp tâm bên tương ứng |
| 1.3 | Đưa góc trắng về đúng vị trí | Bốn góc trắng đúng vị trí và hướng; cạnh chữ thập được giữ đúng ở cuối bài |

**Phương pháp:** ưu tiên thao tác trực quan cho chữ thập; mô phỏng cách tìm viên cạnh, đưa lên mặt trên, căn màu bên với tâm và xoay mặt bên 180° đưa về dưới. Với góc trắng, tìm vị trí đích theo cả ba màu, đưa viên lên trên vị trí đó, hướng dẫn chuỗi xoay cơ bản theo góc đang chọn. Có ca góc bị kẹt ở vị trí sai cần đưa ra trước khi chèn lại.

Có thể dùng chuỗi `R' D' R D` cho bài minh họa góc với hướng cầm phù hợp; không áp dụng máy móc cho mọi trạng thái. Agent phải kiểm chứng hướng cầm, tình huống mẫu và điều kiện sau mỗi lần lặp.

**Hoàn thành tầng 1:** cả mặt trắng và hàng dưới của bốn mặt bên đúng màu; riêng một mặt trắng đồng màu chưa đủ.

### Tầng 2 — Hoàn thành hai tầng dưới

| ID | Bài học | Điều kiện đạt |
|---|---|---|
| 2.1 | Nhận diện viên cạnh tầng giữa | Tìm cạnh không có màu trắng/vàng, căn màu trước với tâm |
| 2.2 | Chèn cạnh sang phải | Cạnh vào đúng khe giữa F/R; tầng trắng hoàn thành ở cuối chuỗi |
| 2.3 | Chèn cạnh sang trái | Cạnh vào đúng khe giữa F/L; tầng trắng hoàn thành ở cuối chuỗi |
| 2.4 | Lấy cạnh sai vị trí hoặc sai hướng ra | Đưa cạnh cần sửa lên U rồi thực hiện chèn lại |
| 2.5 | Luyện tập đủ bốn cạnh | Hai tầng dưới hoàn chỉnh, đúng cả vị trí và hướng |

Công thức khởi đầu đề xuất, với trắng dưới và vàng trên, sau khi đã căn cạnh U/F:

- Sang phải: `U R U' R' U' F' U F`
- Sang trái: `U' L' U L U F U' F'`

Mô phỏng theo từng cụm thao tác: tìm cạnh → căn tâm → chọn hướng chèn → thực hiện công thức → kiểm tra viên đích. Hiển thị vị trí trước/sau và giải thích vì sao phải tạm thời đưa một số viên ra khỏi tầng đã hoàn thành rồi đưa trở lại.

### Tầng 3 — Hoàn thành tầng vàng và toàn khối

**Mục tiêu đầu tiên bắt buộc: tạo chữ thập vàng**, chưa quan tâm các góc vàng hoặc màu cạnh bên.

| ID | Bài học | Điều kiện đạt |
|---|---|---|
| 3.1 | Chữ thập vàng | Cả bốn cạnh trên hướng vàng lên; hai tầng dưới được giữ nguyên ở cuối chuỗi |
| 3.2 | Hoàn thành mặt vàng | Bốn góc vàng cũng hướng lên; chưa bắt buộc khớp màu mặt bên ở tầng trên |
| 3.3 | Đưa góc vàng về đúng vị trí | Các góc tầng trên đúng cả vị trí và hướng |
| 3.4 | Đưa cạnh vàng về đúng vị trí | Các cạnh khớp tâm bên; tất cả 6 mặt hoàn chỉnh |

**Bài 3.1 — Chữ thập vàng:** phân loại theo 4 cạnh (không tính các ô góc).

| Trạng thái | Hướng dẫn |
|---|---|
| Chấm vàng | Chưa có cạnh vàng hướng lên; bắt đầu chuỗi tạo chữ thập |
| Chữ L | Hai cạnh vàng kề nhau; xoay U/chọn hướng cầm để vào ca mẫu |
| Đường thẳng | Hai cạnh vàng đối diện; đặt đường thẳng theo chiều ngang của mặt trên trong ca minh họa chuẩn |
| Chữ thập | Bốn cạnh vàng hướng lên; chuyển sang bài mặt vàng |

Công thức cơ bản: `F R U R' U' F'`. Sử dụng hướng chuẩn của mỗi tình huống; nhận diện lại trạng thái giữa các lần lặp. Mẫu chữ L và chấm phải có fixture kiểm thử trạng thái, không chỉ mô tả bằng hình.

**Bài 3.2–3.4:** chọn bộ công thức nhập môn cho định hướng góc và hoán vị tầng cuối, ưu tiên nhóm công thức ít và dễ lặp (có thể dùng Sune kết hợp căn U, hoán vị góc và U-perm). Không yêu cầu ghi nhớ 57 OLL/21 PLL. Agent phải xây dựng bảng tình huống, hướng cầm, chuỗi thực thi đã kiểm chứng, xử lý đầy đủ các ca và đảm bảo không phá mục tiêu đã hoàn thành ở checkpoint. Nếu một thuật toán làm mất trạng thái trung gian tạm thời, phải giải thích và mô phỏng rõ; không đánh giá thành công giữa chừng.

## 4. Thiết kế một bài học chuẩn

Một bài học gồm năm phần, theo đúng thứ tự:

1. **Mục tiêu:** minh họa trạng thái cần đạt, không chỉ văn bản.
2. **Nhận diện:** hướng cầm, màu tâm, viên cần tìm, viên/slot đích và các tình huống.
3. **Công thức:** ưu tiên cách diễn đạt tiếng Việt; ký hiệu Rubik đặt cạnh diễn giải, nhấn từng nước xoay.
4. **Mô phỏng 3D:** người học quan sát viên cần di chuyển và hiệu ứng của từng phép xoay.
5. **Luyện tập:** người học thực hiện các phép xoay, ứng dụng kiểm tra trạng thái thực tế của mô hình.

### Màn hình bài học (mobile)

- Breadcrumb: Tầng / Bài, tiến độ.
- Hình khối 3D hiện tại ở vị trí nổi bật, nút đặt lại góc nhìn.
- Card mục tiêu hoặc hình nhỏ trạng thái đích.
- Hướng cầm: mặt trước, mặt trên; không để người học nhầm xoay góc nhìn với xoay khối.
- Thanh công thức có chỉ số bước hiện tại; diễn giải ví dụ “Xoay mặt phải 90° theo chiều kim đồng hồ”.
- Điều khiển: về đầu, bước trước, phát/tạm dừng, bước sau, tốc độ, xem lại.
- Luyện tập: nút xoay 6 mặt, điều khiển ngược chiều/180°, hoàn tác, gợi ý, đặt lại ca.
- Phản hồi hoàn thành và nút sang bài tiếp theo.

### Di chuyển/hoán đổi viên cubie

- Đánh dấu viên cạnh/góc bằng màu viền hoặc hiệu ứng nhẹ; đánh dấu khe đích bằng outline/ghost slot.
- Làm mờ các viên không liên quan nhưng giữ màu tâm và các điểm định hướng có thể nhận biết.
- Mũi tên minh họa hướng xoay của tầng đang tác động; có thể thêm đường di chuyển của viên qua các bước.
- Track theo ID cubie cố định hoặc tổ hợp màu duy nhất, không track theo chỉ số sticker ban đầu sau khi đã xoay.
- Minh họa trước/sau bằng trạng thái thực được tạo qua các phép xoay hợp lệ.
- Không kéo thả một viên trực tiếp sang ô đích hoặc đổi chỗ riêng lẻ ngoài trạng thái Rubik hợp lệ.
- Nếu xoay góc nhìn bằng kéo tay, không được đổi dữ liệu Rubik hoặc ý nghĩa công thức.
- Khi chuyển bài, đổi tình huống hoặc reset, hủy animation dở đúng cách; tránh ghi trạng thái hoặc chạy tiếp chuỗi cũ.

## 5. Chế độ luyện tập

Tách chế độ **Xem mẫu** (trình phát công thức) khỏi **Tự làm** (trạng thái riêng).

- Mỗi ca có trạng thái bắt đầu hợp lệ và mục tiêu được kiểm tra bằng logic, không chỉ so công thức người dùng nhập.
- Cho người học giải theo cách khác nếu đạt đúng mục tiêu; không bắt buộc trùng chuỗi mẫu.
- Gợi ý theo cấp: chỉ viên cần tìm → chỉ vị trí đích/hướng cầm → gợi ý nước tiếp theo khi có lời giải đã xác minh.
- Khi không có gợi ý hợp lệ cho trạng thái tùy ý, cho reset ca hoặc hướng dẫn quay lại trạng thái mẫu; không đưa ra động tác đoán mò.
- Tiến độ lưu localStorage; hoàn thành khi predicate mục tiêu đúng, không chỉ khi nhấn nút “Đã xem”.
- Mỗi bài có ít nhất một ca minh họa và các biến thể bao phủ tình huống được dạy; tăng số ca theo giai đoạn.

## 6. Nâng cao — Di chuyển toàn bộ chức năng v6

| Chức năng hiện tại | Vị trí mới |
|---|---|
| Camera realtime, tự chụp khi màu ổn định, tự chuyển mặt | Nâng cao → Giải tự động |
| Nhập/chỉnh màu 54 sticker, kiểm tra hợp lệ | Nâng cao → Giải tự động |
| Sửa hướng mặt và xác nhận khi trạng thái mơ hồ | Nâng cao → Giải tự động |
| Solver CFOP, phát lời giải 3D, tiến/lùi/tốc độ | Nâng cao → Giải tự động |
| 12 Cross, 41 F2L, 57 OLL, 21 PLL hiện có | Nâng cao → Thư viện CFOP |
| Luyện công thức, scramble và mô phỏng tự do hiện có | Nâng cao → Luyện tập |

Giữ toàn bộ luồng camera và solver hiện có, kể cả tương thích URL `?scan=...`. Không thay thuật toán CFOP bằng LBL trong lúc chuyển giao diện. Khi rời trang camera hoặc kết thúc quét, dừng stream. Không gửi hình ảnh lên server.

## 7. Kiến trúc và dữ liệu đề xuất

Giữ static HTML/CSS/JS, Canvas 3D, không thêm dependencies bắt buộc. Node.js ≥18 chỉ cần cho chạy dev/test. Chia module theo trách nhiệm; tên file dưới đây là đề xuất, agent được điều chỉnh theo code thực tế.

| Module | Trách nhiệm |
|---|---|
| `dist/cube.js` (hiện có) | Mô hình 54 sticker, biến đổi nước xoay, canonical state |
| `dist/animation.js` (hiện có) | Renderer 3D, animation; mở rộng overlay viên và vị trí đích |
| `dist/solver.js`, `dist/scan.js` (hiện có) | CFOP, camera, xác thực và giải tự động |
| `dist/app.js` (hiện có) | Thư viện và trình phát CFOP; phân tách điều hướng nếu cần |
| `dist/learn-data.js` (mới) | Dữ liệu tầng, bài, case, công thức, hướng cầm, checkpoint |
| `dist/learn-engine.js` (mới) | Predicate mục tiêu, phân loại ca, quản lý trạng thái luyện tập, gợi ý |
| `dist/learn-ui.js` (mới) | Màn hình học chính, bài học, tương tác và tiến độ |
| `dist/index.html`, `dist/style.css` | Điều hướng mới, responsive, accessibility, brand tokens |
| `tests/` | Regression v6 và kiểm thử dữ liệu/logic LBL mới |

### Contract dữ liệu bài học

- Layer: ID, tên, thứ tự, danh sách bài, điều kiện hoàn thành tầng.
- Lesson: ID ổn định, mục tiêu, hướng cầm mặc định, nội dung nhận diện, case IDs, điều kiện tiên quyết, predicate mục tiêu.
- Case: ID, initial state (hoặc scramble sinh từ trạng thái giải), target cubie/slot, hướng cầm, formula, diễn giải từng bước, checkpoints và predicate kết quả.
- Progress: schema version, lesson ID, số lần luyện, đã hoàn thành, thời điểm cập nhật, ca/bài đang học.
- Không lưu video hoặc ảnh camera. Không xóa tiến độ CFOP v6; dữ liệu học LBL dùng namespace riêng, migration không phá dữ liệu.

### Các invariant kỹ thuật

- Cùng một engine nước xoay dùng cho bài học, luyện tập và chế độ giải; không tạo thêm quy ước tọa độ không tương thích.
- Model chỉ commit nước xoay khi animation hoàn tất; cancel không tăng con trỏ.
- Lùi bước phải áp dụng phép nghịch đảo hoặc khôi phục snapshot đúng; reset phải đồng bộ model, renderer, con trỏ.
- Hướng cầm bài học phải ánh xạ U/D/R/L/F/B nhất quán với canonical state và màu tâm.
- Các công thức cố định chỉ được gắn vào những tình huống đã kiểm chứng; không chạy cùng công thức cho mọi trạng thái.
- Ở checkpoint cuối công thức, kiểm tra cả mục tiêu mới **và các tầng đã hoàn thành trước đó**.
- Mỗi ca phải tạo từ phép xoay hợp lệ hoặc qua kiểm tra cubie; tuyệt đối không tạo mẫu bằng cách tô màu ngẫu nhiên.

## 8. Branding & UX

Sử dụng bộ `CubeLab-Brand-Kit-v1.0.zip` đã tạo, nếu có trong handoff:

- Deep Ink `#142A35`, Teal `#0E7668`, Mint `#38C5A8`, Yellow `#F8D54C`.
- Logo 3×3 teal, một ô vàng; Manrope Bold cho heading, Inter cho nội dung, monospace cho công thức.
- Màu sticker 6 mặt là màu vật lý, độc lập với màu thương hiệu.
- Tương tác cảm ứng đủ lớn, tránh tràn nội dung 320–430px, không phụ thuộc hover.
- Giảm chuyển động khi người dùng yêu cầu reduced motion; cho điều chỉnh tốc độ.
- Hiển thị ký hiệu/nhãn màu và đánh dấu vị trí, tránh chỉ dựa vào cảm nhận màu.

## 9. Roadmap

| Milestone | Deliverable | Điều kiện nghiệm thu |
|---|---|---|
| v7.0 — Learn-first | Điều hướng mới, đủ 3 tầng, giáo trình + mô phỏng bằng engine có sẵn, Nâng cao giữ v6 | Mọi bài có ca đã xác minh; tất cả chức năng v6 còn hoạt động |
| v7.1 — Targeted animation | Highlight cubie, target slot, mũi tên, vị trí trước/sau, hoàn thiện UI từng bài | Highlight bám đúng viên qua các nước xoay, animation nhất quán |
| v7.2 — Interactive practice | Tự xoay, predicate, gợi ý, undo, bài biến thể | Người học thực hiện cách giải hợp lệ, hệ thống chấm đúng |
| v7.3 — Camera → LBL | Tận dụng luồng quét v6; nhận diện checkpoint; hướng dẫn tiếp từng tầng bằng LBL | Lời giải thực sự theo checkpoint LBL, xác minh từ đúng trạng thái scan |
| v7.4 — Learning progress | Tổng hợp tiến độ, đề xuất bài yếu, luyện lại | Lưu/khôi phục tiến độ và không làm mất dữ liệu cũ |

v7.0–v7.2 là phạm vi xây dựng lại trải nghiệm học chính đã thống nhất. v7.3–v7.4 là đề xuất mở rộng, cần đánh giá riêng trước khi thực hiện.

## 10. Kiểm thử và tiêu chí nghiệm thu

### Baseline
- Chạy `npm test` trước thay đổi, lưu kết quả; kiểm thử lại sau từng milestone.
- Chạy `npm run dev` (localhost:8080); kiểm tra thư mục deploy `dist/`.

### Logic học
- Bao phủ chữ thập trắng lệch màu bên, góc trắng sai vị trí/hướng, chèn cạnh trái/phải và cạnh kẹt, chấm/L/đường thẳng/chữ thập vàng, định hướng góc và hoán vị tầng cuối.
- Áp dụng công thức từ initial state của mọi case, kiểm tra predicate đích và predicate tầng trước.
- Có ca negative: mặt trắng đồng màu nhưng sai màu bên; chữ thập vàng đủ nhưng chưa xong mặt vàng; mặt vàng đủ nhưng hoán vị sai; cube không hợp lệ.
- Với toàn bộ ca mẫu, chạy sequence đến cuối, hoàn tác về đầu và so khớp 54 sticker.
- Kiểm thử thay đổi tốc độ, pause/resume, phát liên tục, đổi bài giữa animation, reset, xoay góc nhìn.

### Regression v6
- Giữ test hình học 18 phép xoay, solver, camera correction và playback hiện có; bổ sung nếu chưa có test tương ứng.
- Kiểm tra quét tự động 6 mặt, chỉnh tay, đủ 9 ô mỗi màu, invalid/ambiguous state, tính lời giải và mô phỏng đến solved.
- Camera trên HTTPS hoặc localhost; thử cấp/từ chối quyền, rời màn hình, quét lại.
- Kiểm tra iOS Safari và Chrome Android trên thiết bị thật, desktop, ánh sáng khác nhau. Không đánh đồng test Node giả lập với camera hoặc giao diện thật.
- Kiểm tra deep link/import scan, toàn bộ thư viện CFOP và localStorage v6.

### Definition of Done
- [ ] Trang chủ mặc định hiển thị đúng 3 tầng.
- [ ] Mỗi bài có mục tiêu, nhận diện, công thức phù hợp, mô phỏng và hướng dẫn luyện tập.
- [ ] Tầng 3 bắt đầu với chữ thập vàng.
- [ ] Không có ca mẫu sai trạng thái hoặc chuỗi công thức chưa xác minh.
- [ ] Các chức năng nâng cao v6 không mất hoặc giảm hành vi.
- [ ] UI tiếng Việt, mobile-first, hướng cầm rõ ràng, khối 3D xoay đúng dữ liệu.
- [ ] Kiểm thử phù hợp milestone đạt; ghi rõ phần chưa test trực tiếp.
- [ ] README/AGENTS.md được cập nhật theo kiến trúc mới.
- [ ] Bàn giao source, test report, changelog, hướng dẫn chạy/deploy.

## 11. Chỉ dẫn triển khai cho coding agent

1. Mở `CubeLab-v6.zip`, đọc README.md và AGENTS.md trước khi sửa.
2. Audit code và ghi baseline test; tách refactor điều hướng khỏi thay đổi thuật toán.
3. Implement v7.0 theo giáo trình, xác minh dữ liệu bài học bằng engine hiện có.
4. Bổ sung targeted animation ở v7.1, luyện tập tương tác ở v7.2. Tái sử dụng renderer, không fork model cube riêng.
5. Commit nhỏ theo milestone, báo cáo regression và giới hạn chưa xác minh.
6. Chỉ sau nghiệm thu mới đề xuất tích hợp camera LBL và deploy.

Website hiện tại: https://cubelab-cfop-thang.vthang87.chatgpt.site

**Deployment:** có thể host `dist/` trên GitHub Pages public với HTTPS/custom domain hoặc static hosting khác. Repo, tên miền và quyền publish chưa được chốt; không tự overwrite website đang chạy.

**Các quyết định đề xuất cần xác minh:** dùng bông hoa trắng làm bài dẫn nhập; chia nhỏ mục 3.2–3.4 theo bộ công thức beginner; module mới theo cấu trúc file trên; tiến độ lưu local; lộ trình version. Bộ công thức cuối tầng 3 và trường hợp hướng cầm chi tiết chưa được triển khai/kiểm chứng bằng test trong tài liệu này.

---

**Nguyên tắc xuyên suốt:** Dạy người học hiểu viên Rubik đang ở đâu, cần đến đâu và tại sao một chuỗi xoay hợp lệ đưa viên về vị trí đó. Giải tự động và CFOP là phần nâng cao, không phải trải nghiệm học mặc định.
