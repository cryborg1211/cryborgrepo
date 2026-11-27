# Web KPI – Lộ trình 5 tuần

Địa chỉ web: https://cryborg1211.github.io/cryborgrepo/

Web tĩnh để theo dõi KPI của lộ trình đào tạo (7 bài học, 35 giờ). Không cần cài đặt, không có máy chủ. Thiết kế cho người lớn tuổi: chữ to, nút lớn, một cột, ít chữ.

- Trang chính: điểm KPI, còn thiếu bao nhiêu điểm, 7 bài học kèm tiến độ và hạn, việc làm gần đây.
- Trang bài học: tích việc đã làm; chấm sản phẩm bằng 3 nút (Chưa có = 0, Tạm được = 2, Tốt = 4); bài bấm giờ (Không đạt = 0, Đạt 1 phần = 60, Đạt hết = 100); ô vi phạm quy tắc (tối đa 60 điểm).
- Điểm bài học = 0,4 × việc đã làm + 0,4 × sản phẩm + 0,2 × bấm giờ; KPI tổng = trung bình có trọng số.
- Mọi thay đổi được ghi vào nhật ký kèm KPI lúc đó (lưu trong file sao lưu).
- Nút Sao lưu / Khôi phục từ file JSON để chuyển máy.

## File

| File | Nội dung |
| --- | --- |
| `index.html` | Khung trang |
| `styles.css` | Giao diện (sáng và tối) |
| `data.js` | Nội dung lộ trình: module, bài, tiêu chí, trọng số. Sửa ở đây khi roadmap đổi |
| `app.js` | Tính điểm, lưu dữ liệu, lịch sử |

## Dữ liệu lưu ở đâu

Trong `localStorage` của trình duyệt (khóa `kpi-roadmap-v1`), chỉ cho 1 người dùng trên 1 trình duyệt. Không gửi đi đâu. Đổi máy hoặc xóa dữ liệu trình duyệt sẽ mất, nên mỗi tuần vào **Lịch sử › Xuất JSON** để sao lưu.

## Chạy thử trên máy

Mở thẳng `index.html` bằng trình duyệt là chạy được.

## Đưa lên GitHub Pages

1. Tạo repository mới trên GitHub (ví dụ `kpi-lo-trinh`). Nên để **Private** nếu tài khoản có GitHub Pro; với gói miễn phí, Pages chỉ chạy cho repository Public. Web không chứa dữ liệu cá nhân, dữ liệu chỉ nằm trong trình duyệt người dùng.
2. Đưa 4 file trên lên nhánh `main`, ở thư mục gốc của repository:

   ```powershell
   git init
   git add index.html styles.css data.js app.js README.md
   git commit -m "Web KPI lộ trình 5 tuần"
   git branch -M main
   git remote add origin https://github.com/<tai-khoan>/kpi-lo-trinh.git
   git push -u origin main
   ```

3. Trên GitHub: **Settings › Pages › Build and deployment › Source: Deploy from a branch**, chọn `main` và `/ (root)`, bấm **Save**.
4. Sau 1–2 phút, web chạy ở `https://<tai-khoan>.github.io/kpi-lo-trinh/`.

## Khi đổi roadmap

Sửa `data.js`. Đổi tên bài hay tiêu chí không ảnh hưởng dữ liệu đã tích. Thêm, bớt hoặc đổi thứ tự bài sẽ làm lệch các ô đã tích: xuất JSON trước khi sửa.

## Mở rộng nhiều người dùng (sau này)

Cần thêm đăng nhập và nơi lưu chung (ví dụ Firebase hoặc Supabase), vì GitHub Pages chỉ phục vụ file tĩnh. Cấu trúc dữ liệu hiện tại (`modules`, `history`) có thể chuyển thẳng lên đó theo từng người dùng.
