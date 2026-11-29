# Kế hoạch cho agent: Website luyện tiếng Anh trắc nghiệm

Nov 29, 2026 · @Quang Anh

## Mục tiêu và phạm vi

Agent cần giao một web tĩnh để luyện tiếng Anh trắc nghiệm, chạy hoàn toàn trên trình duyệt và qua được mọi tiêu chí nghiệm thu bên dưới.

| Yêu cầu | Cách đáp ứng trong bản 1 |
| --- | --- |
| Bài tập đa dạng | 7 dạng câu hỏi trên cùng một khung làm bài |
| Dễ thao tác | Bấm hoặc dùng phím; mỗi màn hình một việc chính |
| Ít xao nhãng | Mỗi lần một câu; không quảng cáo, pop-up, âm thanh thưởng |
| Lưu tiến trình | localStorage, tự lưu sau mỗi câu trả lời |
| Nhập xuất câu hỏi | File .xlsx theo mẫu cố định, có xem trước và báo lỗi |
| Phản hồi | Giải thích và cách làm hiện ngay sau khi chấm |
| Mã màu | Mỗi trạng thái một màu, luôn kèm biểu tượng và chữ |

Giả định: giao diện tiếng Việt, nội dung câu hỏi tiếng Anh, dùng tốt trên điện thoại và máy tính. Mỗi trình duyệt là một người học.

Ngoài phạm vi: đăng nhập, máy chủ, đồng bộ nhiều thiết bị, bảng xếp hạng, chấm bài nói và viết.

## Công nghệ và cấu trúc thư mục

Dùng Vite, React và TypeScript, build ra file tĩnh để đưa lên GitHub Pages, Netlify hoặc Vercel.

| Hạng mục | Lựa chọn | Ghi chú cho agent |
| --- | --- | --- |
| Build | Vite 8 | [Cần Node.js 20.19+ hoặc 22.12+](https://vite.dev/blog/announcing-vite8.html) |
| Giao diện | React, TypeScript strict | CSS thuần với biến màu; không dùng thư viện UI |
| Điều hướng | Hash routing tự viết | Chạy được trên hosting tĩnh; đặt `base: './'` |
| Excel | SheetJS 0.20.3 | Cài từ CDN chính thức, không dùng `npm i xlsx` |
| Kiểm thử | Vitest, Testing Library, Playwright | Logic thuần phải có unit test |
| Dữ liệu | localStorage | Không gọi mạng khi đang chạy |

Bản `xlsx` trên npm [dừng ở 0.18.5](https://git.sheetjs.com/sheetjs/sheetjs/issues/2961) và có lỗ hổng khi đọc file. Lệnh cài đúng ([hướng dẫn](https://xlsx.nodejs.cn/docs/getting-started/installation/frameworks)):

```bash
npm i --save https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz
```

Nếu môi trường chặn CDN, agent dừng và xin file `.tgz` để đặt vào `vendor/`, không tự đổi sang bản npm.

```text
src/
  domain/      types.ts, grade.ts, validate.ts, shuffle.ts
  storage/     store.ts, migrate.ts, keys.ts
  excel/       importXlsx.ts, exportXlsx.ts, template.ts, columns.ts
  components/  QuestionCard, OptionButton, Feedback, ProgressBar
  screens/     Home, Quiz, Result, DataManager
  styles/      tokens.css, base.css
  data/        seed.json
tests/         unit/, e2e/, fixtures/
```

`domain/` không import React hoặc truy cập `window`. Chỉ `storage/` được gọi `localStorage`.

## Dạng bài tập và mô hình dữ liệu

Cả 7 dạng dùng chung một kiểu dữ liệu, nên thêm dạng mới không phải viết lại khung làm bài.

| `type` | Dạng bài | Cách trả lời | Quy tắc riêng |
| --- | --- | --- | --- |
| `single` | Ngữ pháp, từ vựng | Chọn 1, chấm ngay | 2–6 lựa chọn, 1 đáp án |
| `multi` | Chọn nhiều đáp án | Chọn rồi bấm Kiểm tra | Ít nhất 2 đáp án |
| `truefalse` | Đúng / Sai | Chọn 1, chấm ngay | `answer` là TRUE hoặc FALSE |
| `cloze` | Điền chỗ trống | Chọn 1, từ hiện vào chỗ trống | `prompt` có đúng một `___` |
| `error` | Tìm lỗi sai | Chọn phần gạch chân | Đánh dấu trong câu: `{{A:don't}}` |
| `reading` | Đọc hiểu | Chọn 1, đoạn văn luôn xem được | Có `passage_id` hợp lệ |
| `listening` | Nghe hiểu | Bấm nghe, rồi chọn 1 | Đọc `audio_text` bằng Web Speech API |

Với `listening`, nếu trình duyệt không có giọng tiếng Anh thì báo rõ và cho bỏ qua câu.

```ts
type QuestionType =
  | 'single' | 'multi' | 'truefalse' | 'cloze'
  | 'error' | 'reading' | 'listening';
type Key = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

interface Question {
  id: string;            // duy nhất trong toàn ngân hàng
  set: string;           // tên bộ bài
  type: QuestionType;
  level?: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  topic?: string;
  passageId?: string;
  prompt: string;
  audioText?: string;
  options: { key: Key; text: string }[];
  answers: Key[];
  explanation: string;   // vì sao đáp án đúng
  howTo: string;         // cách làm dạng câu này
}
interface Passage { id: string; title: string; content: string }
```

- `truefalse` được chuẩn hóa thành A = True, B = False khi nhập.
- `multi` chỉ đúng khi chọn đủ và không thừa.
- Xáo thứ tự lựa chọn là tùy chọn, tắt mặc định; không xáo `truefalse` và `error`. Khi xáo, gán lại nhãn hiển thị nhưng chấm theo `key` gốc, và giải thích không được nhắc chữ cái.
- `seed.json` có ít nhất 35 câu tự soạn, mỗi dạng từ 5 câu, đủ `explanation` và `howTo` bằng tiếng Việt.

## Định dạng Excel nhập xuất

File mẫu, file nhập và file xuất dùng chung một cấu trúc gồm 3 sheet: `Questions`, `Passages`, `HuongDan`.

| Cột trong `Questions` | Bắt buộc | Nội dung |
| --- | --- | --- |
| `id` | Không | Để trống thì web sinh từ tên bộ và nội dung, nên nhập lại không bị nhân đôi |
| `set` | Có | Tên bộ bài |
| `type` | Có | Một trong 7 giá trị ở trên |
| `level` | Không | A1–C2 |
| `topic` | Không | Chủ điểm |
| `passage_id` | Với `reading` | Trỏ tới sheet `Passages` |
| `prompt` | Có | Câu hỏi |
| `audio_text` | Với `listening` | Văn bản để đọc |
| `option_a` … `option_f` | Tùy dạng | Liên tiếp từ A; trống với `truefalse` và `error` |
| `answer` | Có | `B`, hoặc `A,C`, hoặc `TRUE` |
| `explanation` | Có | Giải thích |
| `how_to` | Có | Cách làm |

Sheet `Passages` có ba cột `passage_id`, `title`, `content`. Với `error`, các lựa chọn được lấy từ dấu `{{A:...}}` trong `prompt`.

Luồng nhập:

1. Chọn hoặc kéo thả file `.xlsx`, tối đa 2 MB và 2.000 dòng.
2. Đọc và kiểm tra toàn bộ file; chưa ghi gì vào localStorage.
3. Xem trước: số câu mới, câu sẽ ghi đè, câu lỗi kèm sheet, dòng, cột, lý do.
4. Chọn **Gộp** (trùng `id` thì ghi đè) hoặc **Thay thế bộ trùng tên**.
5. Xác nhận. Chỉ nhập dòng hợp lệ và ghi một lần; nếu hết dung lượng thì giữ nguyên dữ liệu cũ.

Quy tắc agent phải test:

- Thiếu cột bắt buộc hoặc sai tên sheet: từ chối cả file với thông báo cụ thể.
- `id` trùng trong file, `answer` trỏ tới ô trống, `passage_id` không tồn tại: lỗi theo dòng.
- Chuẩn hóa khoảng trắng, chữ hoa thường của `type` và `answer`; ô số hay boolean đổi thành chuỗi.
- Xuất tất cả hoặc theo bộ. Xuất rồi nhập lại phải cho dữ liệu giống hệt, kể cả tiếng Việt và xuống dòng.
- Ghi mọi ô dưới dạng chuỗi, không tạo công thức. Hiển thị nội dung dưới dạng văn bản, cấm `dangerouslySetInnerHTML`.

## Màn hình, thao tác và mã màu

Chỉ có 4 màn hình, và màn làm bài ẩn mọi thứ không phục vụ câu đang làm.

| Màn hình | Nội dung | Hành động chính |
| --- | --- | --- |
| Trang chủ | Các bộ bài, tiến độ, lọc theo dạng và cấp độ | Tiếp tục / Bắt đầu; Ôn câu sai |
| Làm bài | Thanh tiến độ, 1 câu, lựa chọn, phản hồi, nút đánh dấu và thoát | Câu tiếp theo |
| Kết quả | Số câu đúng, theo dạng, danh sách câu sai | Làm lại câu sai |
| Dữ liệu | Nhập, xuất, tải mẫu, sao lưu, xóa (có xác nhận) | Nhập Excel |

Thao tác khi làm bài:

- Phím `1`–`6` hoặc `A`–`F` để chọn, `Enter` để kiểm tra hoặc sang câu, `←` `→` để chuyển câu.
- Đã chấm thì khóa lựa chọn. Không tự chuyển câu.
- Phản hồi nằm ngay dưới lựa chọn theo thứ tự: kết quả, **Giải thích**, **Cách làm**.
- Vùng bấm cao tối thiểu 48 px; cột nội dung rộng tối đa 680 px; không cuộn ngang ở 360 px.
- Đọc hiểu trên máy tính được chia hai cột (tối đa 1.100 px); trên điện thoại đoạn văn thu gọn được.
- Font hệ thống, chữ nội dung từ 17 px; chuyển động tối đa 150 ms và tắt theo `prefers-reduced-motion`.

| Trạng thái | Token | Chữ / viền | Nền | Dấu hiệu đi kèm |
| --- | --- | --- | --- | --- |
| Chưa chọn | `--neutral` | `#1F2937` / `#6B7280` | `#FFFFFF` | Chữ cái trong ô vuông |
| Đang chọn, nút chính | `--primary` | `#1D4ED8` | `#EFF6FF` | Viền 2 px, ô được tô |
| Đúng | `--correct` | `#166534` | `#F0FDF4` | ✓ và chữ “Đúng” |
| Sai | `--wrong` | `#B91C1C` | `#FEF2F2` | ✕ và chữ “Sai” |
| Đáp án đúng bị bỏ sót | `--correct` | `#166534`, viền đứt | `#FFFFFF` | Chữ “Đáp án đúng” |
| Đánh dấu ôn lại, cảnh báo | `--warning` | `#92400E` | `#FFFBEB` | ⚑ hoặc ⚠ và chữ |

Nút chính là chữ trắng trên `#1D4ED8`. Nền trang `#F9FAFB`, chữ phụ `#4B5563`, panel giải thích dùng màu trung tính. Mọi cặp chữ/nền ở trên đạt tỷ lệ tương phản từ 5,9:1; viền xám đạt 4,6:1 trở lên.

Màu chỉ khai báo trong `tokens.css`. Không dùng xanh lá hay đỏ để trang trí. Phản hồi dùng `aria-live="polite"`, lựa chọn dùng radio hoặc checkbox thật, focus luôn nhìn thấy.

## Lưu tiến trình trên localStorage

Mọi dữ liệu đi qua một lớp `store` duy nhất, có phiên bản và không làm sập web khi đọc ghi lỗi.

| Key | Giá trị |
| --- | --- |
| `eq:v1:bank` | `{ schemaVersion, questions, passages }` |
| `eq:v1:progress` | Theo `questionId`: `attempts`, `correct`, `lastCorrect`, `lastAnswer`, `lastAt`, `flagged`, `contentHash` |
| `eq:v1:session` | `filter`, thứ tự câu, vị trí, câu trả lời của lượt đang làm |
| `eq:v1:settings` | Xáo câu, xáo lựa chọn, giọng đọc |

- Ghi ngay sau mỗi lần chấm; tải lại trang quay về đúng câu và trạng thái.
- Lần mở đầu tiên nạp `seed.json`; không ghi đè ngân hàng đã có.
- Nội dung hoặc đáp án của câu thay đổi (`contentHash` khác) thì xóa tiến độ của câu đó và bỏ khỏi lượt đang làm.
- JSON hỏng: chuyển chuỗi gốc sang key `:corrupt`, khởi tạo lại và báo người dùng.
- Bắt `QuotaExceededError` và trường hợp storage bị chặn; web vẫn chạy trong bộ nhớ kèm cảnh báo. Dung lượng localStorage [chỉ khoảng 5 MB mỗi origin](https://web.dev/articles/storage-for-the-web.md.txt).
- Nghe sự kiện `storage` để hai tab không ghi đè nhau.
- Cho tải về và khôi phục bản sao lưu JSON gồm ngân hàng và tiến độ, vì xóa dữ liệu trình duyệt sẽ mất tất cả. File Excel chỉ chứa câu hỏi.

## Các giai đoạn thực hiện

Agent làm tuần tự 7 giai đoạn, và chỉ sang giai đoạn sau khi `lint`, `test`, `build` đều qua và đã commit.

| Giai đoạn | Việc cần làm | Xong khi |
| --- | --- | --- |
| 0. Khởi tạo | Tạo dự án bằng `npm create vite@latest` (react-ts), cài thư viện, scripts `lint`, `test`, `build`, `test:e2e` | Trang trống build được; có `PLAN.md` trong repo |
| 1. Logic lõi | `types`, `validate`, `grade`, `shuffle`, `seed.json` | Test đủ 7 dạng, có cả dữ liệu sai; seed qua `validate` |
| 2. Lưu trữ | `store`, migration, xử lý lỗi | Test JSON hỏng, hết dung lượng, đổi `contentHash` |
| 3. Màn làm bài | `tokens.css`, component câu hỏi, phản hồi, phím tắt | Làm hết seed bằng chuột và bằng phím; tải lại không mất bài |
| 4. Điều hướng | Trang chủ, kết quả, ôn câu sai và câu đánh dấu | Số liệu khớp tiến độ đã lưu |
| 5. Excel | Tải mẫu, nhập có xem trước, xuất, sao lưu JSON | Test round-trip và các file lỗi trong `fixtures/` |
| 6. Hoàn thiện | Responsive, accessibility, Playwright, README, cấu hình deploy | Qua toàn bộ tiêu chí nghiệm thu |

Quy tắc cho agent:

- Không thêm tính năng ngoài phạm vi. Ý tưởng mới ghi vào `BACKLOG.md`.
- Không sửa hoặc xóa test chỉ để cho qua.
- Cuối mỗi giai đoạn, ghi vào `PROGRESS.md`: đã làm gì, lệnh đã chạy, kết quả, việc còn nợ.
- Chỗ kế hoạch chưa nói rõ: chọn cách đơn giản nhất và ghi lại. Dừng để hỏi nếu phải đổi định dạng Excel, schema lưu trữ hoặc thư viện.

## Tiêu chí nghiệm thu

Bản 1 được nhận khi mọi mục dưới đây được kiểm tra trên bản build.

- [ ] Làm được cả 7 dạng; chấm đúng; luôn hiện giải thích và cách làm sau khi chấm.
- [ ] Hoàn thành một lượt chỉ bằng bàn phím.
- [ ] Tải lại giữa lượt: đúng câu, đúng đáp án đã chọn, đúng tiến độ.
- [ ] Tải mẫu, thêm câu, nhập lại thành công; file lỗi báo đúng dòng và cột.
- [ ] Xuất rồi nhập lại không làm thay đổi dữ liệu hay tiến độ.
- [ ] File `.xlsx` xuất ra mở được bằng Excel hoặc Google Sheets (người dùng kiểm tra tay).
- [ ] Đúng/sai nhận ra được khi xem ở chế độ đen trắng.
- [ ] Dùng tốt ở chiều rộng 360 px và 1.280 px.
- [ ] Lighthouse Accessibility từ 95; không có lỗi console.
- [ ] Đang chạy không gọi máy chủ bên thứ ba, kể cả font và analytics.
- [ ] README hướng dẫn chạy, deploy và soạn file Excel.

## Prompt giao việc cho agent

Xuất tài liệu này ra Markdown, lưu thành `PLAN.md` trong một thư mục trống, rồi dán prompt sau cho agent lập trình.

```text
Bạn xây website luyện tiếng Anh trắc nghiệm theo PLAN.md trong thư mục này.

1. Đọc toàn bộ PLAN.md. Nêu các mâu thuẫn hoặc chỗ thiếu (nếu có) và cách
   bạn xử lý, rồi bắt đầu giai đoạn 0.
2. Làm tuần tự giai đoạn 0 đến 6. Mỗi giai đoạn: viết test cho logic trước
   hoặc cùng lúc với code; chạy lint, test, build; sửa đến khi qua; cập nhật
   PROGRESS.md; commit.
3. Giữ đúng phạm vi, định dạng Excel, schema localStorage và bảng màu. Dừng
   và hỏi tôi nếu cần đổi một trong các phần này hoặc không cài được thư viện.
4. Cuối cùng, kiểm từng tiêu chí nghiệm thu. Báo rõ mục nào đạt kèm bằng chứng,
   mục nào chưa đạt hoặc tôi phải tự kiểm tra. Không tự deploy.
```
