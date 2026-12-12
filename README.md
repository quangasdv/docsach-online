# HỆ THỐNG ĐỌC SÁCH TRỰC TUYẾN (DOCSACHONLINE)
## ĐỒ ÁN CHUYÊN NGÀNH CÔNG NGHỆ PHẦN MỀM

---

## 1. TỔNG QUAN DỰ ÁN

DocSachOnline là ứng dụng web đọc sách trực tuyến theo kiến trúc Client - Server phân tầng: Backend RESTful API (Spring Boot) kết hợp Frontend Single Page Application (React). Hệ thống hỗ trợ số hóa, quản lý, sáng tác và đọc sách, với hai loại hình sách:

- **Sách chữ (Text Book):** nội dung lưu dạng văn bản có định dạng, trình đọc cho phép đổi cỡ chữ, phông chữ, khoảng cách dòng và màu nền (Sáng / Tối / Sepia).
- **Sách giấy scan (Paper Scanned Book):** nội dung là tệp PDF chất lượng cao, trình đọc PDF hỗ trợ phóng to, thu nhỏ, xoay trang và cuộn trang.

Điểm chính của hệ thống:
- Tệp PDF và ảnh bìa không lưu trên ổ đĩa máy chủ mà lưu trên **Cloudflare R2 Object Storage** (tương thích chuẩn AWS S3 API, không tính phí băng thông tải về). Khi xóa sách, xóa chương, đổi ảnh bìa hoặc đổi tệp PDF, tệp cũ trên R2 được dọn theo.
- Tích hợp **Google Gemini API** qua tầng trung gian Backend: tìm kiếm ngữ nghĩa, gợi ý sách theo tâm trạng, tóm tắt, OCR tiếng Việt từ ảnh chụp và ghép ảnh scan thành PDF. Mọi kết quả AI đều có bước Xem trước và chỉnh sửa trước khi lưu.
- Phân quyền 4 tầng kế thừa (Khách, Độc giả, Tác giả, Quản trị viên), kiểm duyệt nội dung, báo cáo vi phạm, chế độ bảo trì hệ thống.
- Đặt lại mật khẩu bằng mã 6 số gửi qua email (SMTP).

Phạm vi và quy tắc nghiệp vụ chi tiết của đề tài (BR01 - BR30, UC01 - UC29) nằm trong báo cáo đồ án và tệp `rules.md` của người thực hiện.

---

## 2. CÔNG NGHỆ SỬ DỤNG

### 2.1. Backend
- **Ngôn ngữ / Framework:** Java 25, Spring Boot 4.1.2 (Spring MVC, Spring Data JPA, Hibernate ORM 7.x).
- **Bảo mật:** Spring Security, JWT stateless (JJWT), mật khẩu băm BCrypt, `MaintenanceFilter` cho chế độ bảo trì, `GlobalExceptionHandler` xử lý ngoại lệ tập trung.
- **Lưu trữ đám mây:** AWS S3 SDK kết nối Cloudflare R2.
- **AI:** Google Gemini API (có cơ chế thử lại và chuyển mô hình dự phòng khi quá tải).
- **Xử lý PDF:** Apache PDFBox.
- **Email:** `spring-boot-starter-mail` (Mailtrap Sandbox khi phát triển).
- **Quản lý dự án:** Apache Maven (có sẵn Maven Wrapper `mvnw`).

### 2.2. Frontend
- React 19 (SPA), Vite 6, Tailwind CSS 4, React Router 7, Axios, Lucide-React.
- Axios có interceptor tự gắn Bearer Token; địa chỉ API lấy từ biến `VITE_API_URL` (mặc định `/api`, được Vite proxy sang `localhost:8080` khi chạy local).

### 2.3. Cơ sở dữ liệu
- **Microsoft SQL Server** (2019 / 2022 / Express), cơ sở dữ liệu `DocSachOnlineDB`, 15 bảng chuẩn 3NF, collation `Vietnamese_CI_AS`.
- Hibernate đặt `ddl-auto=none`: cấu trúc bảng chỉ do tệp SQL quản lý.

---

## 3. TÍNH NĂNG CHÍNH

### 3.1. Đọc sách
- Trình đọc Sách chữ tùy biến giao diện, ghi nhận lịch sử và tiến độ đọc.
- Trình đọc Sách scan PDF phân phối qua Cloudflare R2 CDN.
- Tìm kiếm, lọc theo thể loại và hình thức sách, phân trang; đánh giá sao (1 - 5, mỗi người một lần cho mỗi sách) và bình luận; hiển thị rõ **Tác giả gốc**, **Nhà xuất bản gốc** và **Người đăng**.

### 3.2. Tủ sách kép
- **Tủ sách yêu thích:** theo dõi sách công khai, nhận thông báo khi có chương mới.
- **Tủ sách cá nhân:** sách riêng tư (`is_personal = true`) chỉ chủ tài khoản thấy; người khác truy cập bằng ID cũng nhận 404. Độc giả được tạo sách (có chọn thể loại, ảnh bìa), thêm chương bằng trình soạn thảo văn bản định dạng hoặc tải PDF, sửa và **xóa sách** của mình. Độc giả chưa là Tác giả không được xuất bản công khai.

### 3.3. Phân quyền
| Vai trò | Quyền chính |
|---|---|
| Khách | Xem, tìm kiếm, đọc sách đã xuất bản, xem đánh giá và nhận xét, đăng ký, quên mật khẩu |
| Độc giả | Kế thừa Khách; hồ sơ cá nhân, tủ sách yêu thích và cá nhân, đánh giá, bình luận, báo cáo vi phạm, dùng AI, xin nâng quyền Tác giả |
| Tác giả | Kế thừa Độc giả; Bàn làm việc Tác giả (`/author/studio`), đăng sách, quản lý chương, xem thống kê. Sửa chương không cần duyệt; thêm chương mới phải chờ Admin duyệt |
| Quản trị viên | Toàn quyền: duyệt đơn Tác giả, duyệt sách và chương, quản lý người dùng (khóa, mở khóa, đổi vai trò), CRUD kho sách, quản lý thể loại và dữ liệu Tác giả gốc, NXB gốc, xử lý báo cáo vi phạm, gửi thông báo hệ thống, bật tắt chế độ bảo trì |

### 3.4. Trí tuệ nhân tạo (Google Gemini)
- **Tìm kiếm ngữ nghĩa** và **gợi ý theo tâm trạng** (`/ai/search`).
- **AI OCR** bóc tách chữ tiếng Việt từ ảnh trang sách, bắt buộc Xem trước và chỉnh sửa (`/ai/ocr`).
- **AI ghép ảnh thành PDF** có xem trước, sắp xếp lại trang (`/ai/merge-pdf`).
- Khóa API chỉ nằm ở Backend, không lộ ra Frontend.

---

## 4. CẤU TRÚC THƯ MỤC

```
DocSachOnlineProject/
|-- backend/                         # Spring Boot
|   |-- src/main/java/com/docquang/docsach/
|   |   |-- config/                  # Security, JWT, CORS, bộ lọc bảo trì
|   |   |-- controller/              # REST controllers (Auth, Book, Chapter, Admin, AI, ...)
|   |   |-- dto/                     # Request / Response DTO
|   |   |-- entity/                  # JPA entities ánh xạ CSDL
|   |   |-- exception/               # GlobalExceptionHandler
|   |   |-- repository/              # Spring Data JPA repositories
|   |   `-- service/                 # Nghiệp vụ, tích hợp R2, Gemini, email
|   |-- src/main/resources/application.properties
|   |-- src/test/                    # Kiểm thử đơn vị (Maven)
|   |-- .env.example                 # Mẫu biến môi trường
|   |-- Dockerfile                   # Đóng gói để deploy
|   `-- pom.xml
|
|-- frontend/                        # React 19 + Vite
|   |-- src/api/                     # Các mô-đun gọi API (Axios)
|   |-- src/components/              # Thành phần dùng lại (Navbar, PdfViewer, TextReader, RichTextEditor, ...)
|   |-- src/context/                 # AuthContext
|   |-- src/pages/                   # Các trang (Home, BookDetail, ReadBook, Admin, AuthorStudio, ...)
|   |-- public/_redirects            # Cấu hình SPA khi deploy
|   `-- vite.config.js               # Cổng 3000, proxy /api -> localhost:8080
|
|-- DocSachOnlineDB/
|   |-- DocSachOnlineDB.sql          # Tạo 15 bảng và nạp dữ liệu mẫu
|   `-- DocSachOnlineDB.md           # Đặc tả lược đồ CSDL
|
|-- render.yaml                      # Render Blueprint (backend Docker + frontend static)
`-- README.md
```

---

## 5. YÊU CẦU MÔI TRƯỜNG

1. **JDK 25** (biến `JAVA_HOME` trỏ đúng). Không cần cài Maven riêng vì đã có `mvnw`.
2. **Node.js 20 LTS trở lên** và npm.
3. **Microsoft SQL Server** 2019 / 2022 / Express, bật TCP/IP cổng `1433`.
4. Tài khoản dịch vụ ngoài (nếu muốn dùng đủ tính năng): Cloudflare R2 (lưu tệp), Google AI Studio (khóa Gemini), Mailtrap hoặc SMTP khác (gửi mã đặt lại mật khẩu).

---

## 6. CÀI ĐẶT VÀ CẤU HÌNH

### 6.1. Cơ sở dữ liệu
1. Mở SSMS và kết nối `localhost,1433`.
2. Tạo cơ sở dữ liệu:
   ```sql
   CREATE DATABASE DocSachOnlineDB COLLATE Vietnamese_CI_AS;
   GO
   ```
3. Mở và chạy toàn bộ `DocSachOnlineDB/DocSachOnlineDB.sql` để tạo 15 bảng và nạp dữ liệu mẫu (thể loại, tác giả gốc, nhà xuất bản gốc, tài khoản quản trị).

### 6.2. Biến môi trường Backend
Mọi thông tin bí mật đọc từ biến môi trường hoặc tệp `backend/.env` (tệp này đã được `.gitignore`, **không đưa lên Git**). Sao chép mẫu rồi điền giá trị:

```bash
cd backend
cp .env.example .env
```

| Biến | Ý nghĩa | Bắt buộc |
|---|---|---|
| `DB_PASSWORD` | Mật khẩu SQL Server (tài khoản `sa` mặc định) | Có |
| `JWT_SECRET` | Chuỗi bí mật ký JWT, **từ 32 ký tự trở lên** | Có |
| `R2_ACCESS_KEY`, `R2_SECRET_KEY` | Khóa Cloudflare R2 | Khi dùng ảnh bìa, PDF |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Khóa và mô hình Gemini | Khi dùng AI |
| `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM` | SMTP gửi mã đặt lại mật khẩu | Khi dùng quên mật khẩu |
| `DB_URL`, `DB_USERNAME` | Ghi đè chuỗi kết nối (khi dùng SQL Server từ xa) | Không |
| `CORS_ALLOWED_ORIGINS` | Danh sách origin được phép, cách nhau bằng dấu phẩy | Không (mặc định cho localhost) |
| `DB_POOL_SIZE`, `SHOW_SQL` | Kích thước pool, bật log SQL | Không |

Chuỗi kết nối mặc định (chạy local):
`jdbc:sqlserver://localhost:1433;databaseName=DocSachOnlineDB;encrypt=true;trustServerCertificate=true;`

Cổng Backend mặc định `8080`. Giới hạn tải lên mỗi tệp cấu hình ở `spring.servlet.multipart.max-file-size` (hiện là 25MB).

### 6.3. Frontend
```bash
cd frontend
npm install
```

---

## 7. CHẠY HỆ THỐNG

### 7.1. Backend
```bash
cd backend
./mvnw spring-boot:run          # Windows: mvnw.cmd spring-boot:run
```
Hoặc đóng gói rồi chạy:
```bash
./mvnw clean package -DskipTests
java -jar target/backend-0.0.1-SNAPSHOT.jar
```
Backend chạy tại `http://localhost:8080` (API ở tiền tố `/api`).

### 7.2. Frontend
```bash
cd frontend
npm run dev
```
Giao diện chạy tại `http://localhost:3000`. Build bản sản xuất: `npm run build` (kết quả trong `dist/`).

---

## 8. TÀI KHOẢN MẶC ĐỊNH VÀ LUỒNG SỬ DỤNG

### 8.1. Tài khoản
- **Quản trị viên:** `admin` / `Admin@123` (`ROLE_ADMIN`). Nên đổi mật khẩu sau khi cài đặt.
- **Độc giả:** tự đăng ký tại `/register`.

### 8.2. Các trang chính
| Đường dẫn | Chức năng |
|---|---|
| `/` | Trang chủ, tìm kiếm, lọc sách |
| `/book/:slug` | Chi tiết sách, danh sách chương, đánh giá, bình luận |
| `/read/:chapterId` | Trình đọc Sách chữ / PDF |
| `/library` | Tủ sách cá nhân và yêu thích |
| `/author/studio` | Bàn làm việc Tác giả |
| `/admin` | Bảng điều khiển Quản trị |
| `/ai/search`, `/ai/ocr`, `/ai/merge-pdf` | Công cụ AI |
| `/profile`, `/login`, `/register`, `/forgot-password` | Tài khoản |

### 8.3. Luồng nâng quyền Tác giả
1. Độc giả gửi đơn tại hồ sơ cá nhân (bút danh, thể loại sở trường, cam kết bản quyền).
2. Admin vào `/admin`, tab duyệt đơn Tác giả, bấm phê duyệt.
3. Độc giả đăng nhập lại để nhận vai trò `ROLE_AUTHOR`, mở Bàn làm việc Tác giả, tạo sách, thêm chương và gửi duyệt. Sách chỉ hiện công khai sau khi Admin phê duyệt.

### 8.4. Quên mật khẩu
Nhập email hoặc tên đăng nhập, hệ thống gửi mã 6 số (hiệu lực 15 phút, tối đa 5 lần nhập sai) qua SMTP đã cấu hình. Khi dùng Mailtrap Sandbox, mã nằm trong hộp thư thử của Mailtrap, không đến email thật.

---

## 9. KIỂM THỬ

Chạy kiểm thử đơn vị của Backend:
```bash
cd backend
./mvnw test
```
Frontend kiểm tra bản build bằng `npm run build`. Theo quy tắc BR25, mỗi thay đổi cần được kiểm tra lại cả API Backend lẫn giao diện thực tế trước khi nghiệm thu.

---

## 10. TRIỂN KHAI (DEPLOY)

Dự án có sẵn `render.yaml` (Render Blueprint) gồm hai dịch vụ:
- **docsach-backend:** Web Service chạy Docker từ `backend/Dockerfile`, kiểm tra sức khỏe tại `/api/categories`.
- **docsach-frontend:** Static Site (`npm ci && npm run build`, thư mục `dist`, rewrite `/*` về `/index.html`).

Cơ sở dữ liệu SQL Server đặt riêng (ví dụ AWS RDS SQL Server Express); backend nối qua `DB_URL`. Các bước chính:
1. Tạo cơ sở dữ liệu `DocSachOnlineDB` (collation `Vietnamese_CI_AS`) trên máy chủ SQL Server và nạp `DocSachOnlineDB.sql`. Mở cổng `1433` cho Backend truy cập.
2. Đẩy mã nguồn lên GitHub, tạo Blueprint trên Render từ repository.
3. Điền biến môi trường của Backend: `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `R2_*`, `GEMINI_*`, `MAIL_*`. `JWT_SECRET` do Render tự sinh.
4. Sau khi có địa chỉ hai dịch vụ: đặt `VITE_API_URL` của Frontend là `https://<backend>.onrender.com/api` (cần build lại Frontend), và `CORS_ALLOWED_ORIGINS` của Backend là `https://<frontend>.onrender.com` (không có dấu `/` ở cuối).

Lưu ý: gói miễn phí của Render tự tắt sau một thời gian không có truy cập, lần gọi đầu có thể chậm khoảng 50 giây; bộ nhớ 512MB khá chật nên Dockerfile giới hạn heap `-Xmx350m`.

---

## 11. BẢO MẬT

- Không đưa `backend/.env`, khóa R2, khóa Gemini, mật khẩu cơ sở dữ liệu hoặc `JWT_SECRET` lên Git. Dùng `.env.example` làm mẫu.
- Nếu `JWT_SECRET` thiếu hoặc ngắn hơn 32 ký tự, Backend báo lỗi khi tạo token (đăng nhập sẽ không hoạt động).
- Nếu khóa từng bị lộ (ảnh chụp, tệp cấu hình), hãy tạo khóa mới và thu hồi khóa cũ.

---

## 12. LƯU Ý PHÁP LÝ VÀ BẢN QUYỀN

- Đồ án phục vụ mục đích học tập, nghiên cứu và đánh giá môn Đồ án Chuyên ngành Công nghệ Phần mềm.
- Hình ảnh bìa sách và dữ liệu văn bản tham khảo tuân thủ quy tắc trích dẫn học thuật phi thương mại.
- Không sao chép hoặc phân phối lại mã nguồn với mục đích thương mại khi chưa có sự đồng ý của tác giả.
