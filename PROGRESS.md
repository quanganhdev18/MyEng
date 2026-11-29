# Tiến độ MyEng

## Phạm vi đã hoàn thành

- Khởi tạo ứng dụng tĩnh bằng Vite 8, React và TypeScript strict.
- Viết lại toàn bộ 200 câu và 10 đoạn đọc cho giao tiếp đời sống và công việc, với 100 câu B1 và 100 câu B2. Bước build kiểm tra cấu trúc Excel, mã bài, số câu mỗi dạng, thứ tự ôn tập, độ dài đoạn đọc và liên kết với câu hỏi.
- Hoàn thiện chấm sáu dạng, giải thích và cách làm, bộ lọc, đánh dấu, thống kê kết quả và làm lại câu sai.
- Lưu tiến độ, lượt làm và tùy chọn trong một bản ghi `eq:v1:state` có phiên bản để ghi câu trả lời và tiến độ cùng lúc. Dùng Web Locks trên trình duyệt hỗ trợ để tuần tự hóa lượt ghi giữa các tab.
- Chuẩn bị cấu hình Vercel và hướng dẫn cách cập nhật đề. Bản build phục vụ từ `dist/`.

## Kết quả kiểm tra

| Kiểm tra | Kết quả |
| --- | --- |
| `npm run bank` | 200 câu, 10 bài và 10 đoạn đọc |
| `npm run lint` | Qua TypeScript và ESLint |
| `npm test` | 9/9 kiểm thử đơn vị qua |
| `npm ci --include=dev` | Cài sạch thành công với lockfile |
| `npm run build` | Build production thành công |
| `npm run test:e2e` | 4/4 kiểm thử Chrome qua |
| Lighthouse Accessibility trên trang chủ của bản ban đầu | 100/100 trên mobile và desktop |

Playwright đã kiểm tra một lượt 20 câu bằng bàn phím, kiểm tra tải lại khi đã chấm và khi đang chọn nhiều đáp án, kiểm tra hai tab, thử đánh dấu và lọc bài ở 360 px và 1.280 px. Lượt thử ghi nhận 0 lỗi console và 0 yêu cầu mạng tới bên thứ ba.

Đã kiểm tra bản build trên localhost. Khi người học chuyển sang bộ B1–B2, câu hỏi mới có mã nội dung mới nên app đặt lại tiến độ của bộ đề cũ.
