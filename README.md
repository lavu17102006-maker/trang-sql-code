# Trang SQL Studio

Ứng dụng thực hành SQL với cơ sở dữ liệu quản lý âm nhạc mẫu. SQLite chạy hoàn toàn trong trình duyệt bằng `sql.js`; truy vấn không gửi lên máy chủ. Mỗi lần tải lại trang, dữ liệu mẫu được khôi phục.

## Chạy trên máy

Cần Node.js 18 trở lên và npm.

```sh
npm install
npm run dev
```

Mở địa chỉ Vite in ra trên terminal. Để tạo bản production, chạy `npm run build`.

## Đưa website lên GitHub Pages

1. Đưa toàn bộ nội dung thư mục này lên thư mục gốc của repository. Giữ nguyên `src/`, `package.json`, `package-lock.json`, `index.html`, `vite.config.js` và `.github/workflows/deploy.yml`. Không đưa `node_modules/` hoặc `dist/` lên GitHub.
2. Trên GitHub, mở **Settings → Pages** và chọn **GitHub Actions** ở mục Build and deployment.
3. Đảm bảo repository dùng nhánh `main` hoặc `master`. Mỗi lần push mã nguồn, workflow sẽ build và phát hành trang; có thể theo dõi tại tab **Actions**.

Khi workflow hoàn tất, link trang sẽ hiện trong **Settings → Pages** và trong phần deployment của workflow. Repository công khai có thể dùng GitHub Pages miễn phí.

## Cơ sở dữ liệu mẫu

Tên schema gốc là `trang`, gồm các bảng `nghe_si`, `album`, `bai_hat`, `playlist` và `playlist_bai_hat`. Ví dụ:

```sql
SELECT b.ten, n.ten AS nghe_si, b.luot_nghe
FROM trang.bai_hat b
JOIN trang.album a ON a.id = b.album_id
JOIN trang.nghe_si n ON n.id = a.nghe_si_id
ORDER BY b.luot_nghe DESC;
```

Nhập SQL vào trình soạn thảo rồi bấm **Chạy truy vấn** hoặc dùng `Ctrl+Enter`. Chọn tên bảng ở thanh bên để tạo câu `SELECT` nhanh. Có thể thực thi lệnh đọc và ghi; các thay đổi chỉ nằm trong phiên trình duyệt hiện tại.
