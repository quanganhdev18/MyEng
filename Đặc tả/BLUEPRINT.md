# Khung soạn bộ câu hỏi: 10 bài x 20 câu = 200 câu

Người học: người Việt, đi từ A1 lên B2. KHÔNG có dạng listening.

## Mạch truyện chung
Nhân vật xuyên suốt: Minh (24 tuổi, người Việt ở Đà Nẵng), em gái Lan (sinh viên), bạn Tom (người Anh, đến dạy học ở Đà Nẵng), mẹ là bà Hoa (nấu ăn giỏi).
Mỗi bài có đúng 1 đoạn đọc; 10 đoạn nối thành một câu chuyện liên tục, đoạn sau nhắc lại sự kiện đoạn trước.
Mốc cố định (không được mâu thuẫn): B1 Minh giới thiệu gia đình, đang làm nhân viên ở một công ty du lịch nhỏ, mới quen Tom.
B2 một ngày bình thường của Minh. B3 một chiều Chủ nhật mọi người đang làm gì. B4 đi chợ nấu bữa tối mời Tom.
B5 chuyến đi Huế cuối tuần của Minh, Lan, Tom (đi tàu). B6 so sánh Huế, Hội An, Đà Nẵng.
B7 kế hoạch: Lan dự định thực tập, Minh định tổ chức tour. B8 Minh đã làm ở công ty du lịch được ba năm, kể trải nghiệm.
B9 Minh làm việc quá sức, Tom và mẹ khuyên. B10 tour du lịch xanh của Minh được tổ chức, ứng dụng đặt tour.
Độ dài đoạn: B1-2: 60-90 từ; B3-4: 80-110; B5-6: 110-140; B7-8: 140-180; B9-10: 180-230.

## Chương trình
| Bài | set (chép nguyên văn) | level | Chủ điểm mới |
|---|---|---|---|
|01|Bài 01 - Làm quen: be, đại từ, mạo từ|A1|am/is/are, đại từ chủ ngữ, tính từ sở hữu, a/an, số nhiều đơn giản|
|02|Bài 02 - Thói quen: hiện tại đơn|A1|present simple (khẳng định, phủ định, hỏi), trạng từ tần suất, giới từ thời gian at/on/in|
|03|Bài 03 - Đang diễn ra: hiện tại tiếp diễn|A2|present continuous, đối chiếu với present simple, stative verbs cơ bản|
|04|Bài 04 - Đi chợ: danh từ và lượng từ|A2|đếm được/không đếm được, some/any, much/many, a few/a little, there is/are|
|05|Bài 05 - Chuyến đi: quá khứ đơn|A2|was/were, past simple có quy tắc và bất quy tắc, ago/last|
|06|Bài 06 - So sánh nơi chốn|A2|so sánh hơn, nhất, (not) as...as, too/enough|
|07|Bài 07 - Kế hoạch: nói về tương lai|B1|going to, will, present continuous cho lịch hẹn, mệnh đề thời gian when/as soon as + hiện tại|
|08|Bài 08 - Trải nghiệm: hiện tại hoàn thành|B1|present perfect, for/since, ever/never/already/yet, đối chiếu past simple|
|09|Bài 09 - Lời khuyên: modal và câu điều kiện|B1|should/must/have to/might, điều kiện loại 1 và 2|
|10|Bài 10 - Tổng hợp: bị động và mệnh đề quan hệ|B2|passive (hiện tại, quá khứ, hoàn thành, modal), who/which/that/whose/where, tổng ôn bài 1-9|

## Cấu trúc mỗi bài (20 câu)
single 5, cloze 5, error 3, multi 2, truefalse 2, reading 3.
- Bài 01: cả 20 câu thuộc chủ điểm bài 1.
- Bài 02-09: đúng 5 câu ôn bài trước (ít nhất 3 câu ôn bài liền trước), 15 câu chủ điểm mới.
- Bài 10: đúng 8 câu tổng ôn bài 1-9, 12 câu chủ điểm mới.
- topic: câu mới = tên chủ điểm ngắn bằng tiếng Việt; câu ôn = "Ôn Bài NN: <chủ điểm>".
- Thứ tự trong bài: câu ôn đứng đầu, rồi từ dễ đến khó. 3 câu reading đứng liền nhau ở cuối bài.
- Chỉ dùng ngữ pháp và từ vựng đã học đến bài đó (cả trong đoạn đọc, lựa chọn nhiễu). Không dùng trước ngữ pháp của bài sau (ví dụ không dùng quá khứ trước Bài 05).
- Từ vựng tái xuất hiện qua các bài.

## Định dạng đầu ra
Mỗi người soạn ghi MỘT file JSON UTF-8: {"passages":[...], "questions":[...]}
passage: {"passage_id":"P01","title":"...","content":"..."}  (P01..P10 theo số bài)
question: {"id":"L01-Q01","set":"...","type":"...","level":"A1","topic":"...","passage_id":"","prompt":"...","options":["..",".."],"answer":"B","explanation":"...","how_to":"..."}

Quy tắc theo type:
- single: 4 options, answer 1 chữ cái (A-D theo vị trí trong options).
- cloze: prompt có đúng một chỗ "___" (3 dấu gạch dưới), 4 options, 1 đáp án.
- error: options = [] ; prompt là một câu có đúng 4 đoạn đánh dấu {{A:...}} {{B:...}} {{C:...}} {{D:...}} theo thứ tự; đúng MỘT đoạn sai; answer là chữ cái đó. Phân bố đáp án đều giữa A, B, C, D.
- multi: 5 options, answer dạng "A,C" (2 hoặc 3 đáp án, thay đổi giữa các câu), prompt kết thúc bằng "(Choose all correct answers.)".
- truefalse: options = [] ; answer "TRUE" hoặc "FALSE"; prompt là một nhận định tự đủ nghĩa, ví dụ: The sentence "She is a teacher." is grammatically correct. Cân bằng TRUE/FALSE.
- reading: 4 options, 1 đáp án, passage_id của bài; trả lời được chỉ từ đoạn đọc. Chỉ câu reading có passage_id.

Chất lượng:
- Đáp án phải là đáp án đúng DUY NHẤT (hoặc tập đúng duy nhất với multi). Loại mọi câu mà người bản ngữ có thể chấp nhận lựa chọn khác (Anh-Anh lẫn Anh-Mỹ).
- Câu hỏi, lựa chọn, đoạn đọc bằng tiếng Anh. Từ bài 01-02 dùng câu lệnh rất đơn giản.
- explanation (tiếng Việt, 1-3 câu): vì sao đáp án đúng và vì sao lỗi thường gặp sai. how_to (tiếng Việt, 1-2 câu): chiến thuật làm câu kiểu này, cụ thể cho câu, không lặp nguyên văn một mẫu chung.
- TUYỆT ĐỐI không nhắc chữ cái lựa chọn ("đáp án B", "phương án A") trong explanation/how_to; trích chính từ ngữ. Lựa chọn có thể bị xáo thứ tự. Không dùng lựa chọn kiểu "All of the above", "Both A and B".
- Không trùng câu giữa các bài. Ô văn bản không bắt đầu bằng dấu "=".
