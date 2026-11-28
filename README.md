# Web KPI – Lộ trình 5 tuần

Địa chỉ web: https://cryborg1211.github.io/cryborgrepo/

Web tĩnh để theo dõi KPI và xem bài giảng của lộ trình đào tạo (7 bài học, 35 giờ). Thiết kế cho người lớn tuổi: chữ to, nút lớn, một cột, ít chữ.

- Trang chính: điểm KPI, còn thiếu bao nhiêu điểm, 7 bài học kèm tiến độ và hạn, việc làm gần đây, trạng thái lưu.
- Trang bài học: tích việc đã làm; chấm sản phẩm bằng 3 nút (Chưa có = 0, Tạm được = 2, Tốt = 4); bài bấm giờ (Không đạt = 0, Đạt 1 phần = 60, Đạt hết = 100); ô vi phạm quy tắc (tối đa 60 điểm).
- Bài giảng: Tổng quan, M1, M2, Trello; xem từng trang với nút Trang trước / Trang tiếp.
- Điểm bài học = 0,4 × việc đã làm + 0,4 × sản phẩm + 0,2 × bấm giờ; KPI tổng = trung bình có trọng số.
- Mỗi lần tích tự lưu lên GitHub; mọi thay đổi ghi vào nhật ký kèm KPI lúc đó.

## File

| File | Nội dung |
| --- | --- |
| `index.html` | Khung trang |
| `styles.css` | Giao diện |
| `data.js` | Nội dung lộ trình: module, bài, tiêu chí, trọng số. Sửa ở đây khi roadmap đổi |
| `lessons.js`, `img/` | Bài giảng, tự sinh từ deck slide |
| `app.js` | Tính điểm, tự lưu lên GitHub, bài giảng |

## Dữ liệu lưu ở đâu

File `progress.json` trên nhánh **`data`** của kho này. Nhánh `data` tách riêng khỏi `main` nên mỗi lần lưu không làm GitHub Pages dựng lại trang.

- Máy **đã kết nối**: mỗi lần tích, sau khoảng 1 giây trang tự ghi lên GitHub. Thanh bên hiện "☁ Đã lưu lên GitHub lúc …". Mất mạng thì 15 giây sau tự thử lại.
- Máy **chưa kết nối**: vẫn mở và xem được điểm đang lưu trên GitHub, nhưng không lưu được.
- Kho đang để Public nên ai có link cũng xem được `progress.json`.
- Mở trang là tải điểm mới nhất từ GitHub. Hai máy cùng chấm một lúc thì lần lưu sau đè lần trước.

## Kết nối một máy (làm 1 lần cho mỗi máy, mỗi trình duyệt)

1. Đăng nhập GitHub bằng tài khoản chủ kho, mở https://github.com/settings/personal-access-tokens/new (Fine-grained token).
2. **Token name**: KPI web. **Expiration**: chọn thời hạn, ví dụ 1 năm.
3. **Repository access**: Only select repositories, chọn `cryborgrepo`.
4. **Permissions › Repository permissions › Contents**: Read and write.
5. Bấm **Generate token**, sao chép mã.
6. Trên web: **Hướng dẫn › Kết nối GitHub**, dán mã, bấm **Kết nối**.

Mã được giữ trong trình duyệt của máy đó (localStorage, khóa `kpi-gh-token`), không nằm trong kho. Không gửi mã cho ai. Hết hạn thì tạo mã mới và kết nối lại. Muốn thu hồi: xóa token trên GitHub hoặc bấm **Ngắt kết nối máy này**.

## Khi đổi roadmap

Sửa `data.js`. Đổi tên bài hay tiêu chí không ảnh hưởng dữ liệu đã tích. Thêm, bớt hoặc đổi thứ tự bài sẽ làm lệch các ô đã tích (dữ liệu theo số thứ tự bài).

## Mở rộng nhiều người dùng (sau này)

Mỗi người một file (ví dụ `progress-<ten>.json`) trên nhánh `data`, hoặc chuyển sang nơi lưu có đăng nhập (Firebase, Supabase) nếu không muốn dữ liệu công khai.
