# MyEng

Website luyện giao tiếp tiếng Anh cho người Việt. Bộ đề có 100 câu B1 và 100 câu B2, chia thành 10 bài.

- **B1** luyện hẹn gặp, yêu cầu hỗ trợ, cập nhật tiến độ, phỏng vấn và xử lý thay đổi khi đi lại.
- **B2** luyện viết email, thương lượng, xử lý bất đồng, bàn giao sự cố và trình bày đề xuất.

Mỗi bài có 20 câu thuộc sáu dạng. Phần đọc hiểu dùng tin nhắn, email, đoạn phỏng vấn, ghi chú cuộc họp và tài liệu công việc.

## Chạy trên máy

Cần Node.js từ 22.12 trở lên.

```sh
npm ci
npm run dev
```

Mở địa chỉ Vite in trong terminal. MyEng lưu lượt làm hiện tại, kết quả từng câu, dấu ôn tập và tùy chọn trên trình duyệt. Các câu sai được tính theo lần trả lời gần nhất.

## Cập nhật bộ đề

Nguồn đề nằm trong [data/ngan-hang-200-cau.xlsx](data/ngan-hang-200-cau.xlsx). Chỉnh câu và đáp án trong sheet `Questions`, chỉnh bài đọc trong `Passages`, xem quy tắc soạn trong `HuongDan`. Giữ tên cột, mã bài, cấp độ, mã câu và thứ tự. Dùng văn bản thuần cho các ô dữ liệu.

```sh
npm run bank
npm run build
```

Bước `bank` đọc Excel bằng SheetJS 0.20.3, kiểm tra cấu trúc và tạo dữ liệu cho Vite. Khi nội dung, lựa chọn, đoạn đọc hoặc đáp án thay đổi, tiến độ câu tương ứng được đặt lại theo mã nội dung. Tệp Excel và thư viện SheetJS được dùng ở bước build.

## Luyện tập bằng bàn phím

- Nhấn `1`–`6` hoặc `A`–`F` để chọn theo nhãn hiển thị.
- Nhấn `Enter` để chấm câu nhiều đáp án hoặc đi tiếp.
- Nhấn `←` và `→` để chuyển câu. Dùng `Tab` để đến nút đánh dấu, thoát bài hoặc các nút điều hướng.

## Kiểm thử

```sh
npm run lint
npm test
npx playwright install chromium
npm run test:e2e
```

Có thể dùng Chrome đã cài bằng cách đặt biến môi trường `PLAYWRIGHT_CHANNEL=chrome`. Playwright khởi động bản production trên cổng 4173.

## Vercel

Tạo project từ Git repo chứa thư mục này. Vercel đọc [vercel.json](vercel.json) để dùng preset Vite, chạy `npm ci --include=dev`, build bằng `npm run build` và phục vụ `dist/`. Tệp tĩnh có hash được cache một năm. Điều hướng dùng hash URL nên tải lại ở màn hình làm bài từ cùng địa chỉ vẫn hoạt động. [Vite trên Vercel](https://vercel.com/docs/frameworks/frontend/vite)

Xem bản production trên máy bằng `npm run build` rồi `npm run preview`.
