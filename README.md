# HỆ THỐNG ĐỌC SÁCH TRỰC TUYẾN (DOCSACHONLINE)
## ĐỒ ÁN CHUYÊN NGÀNH CÔNG NGHỆ PHẦN MỀM

---

## 1. TỔNG QUAN DỰ ÁN (PROJECT OVERVIEW)

Hệ thống Đọc Sách Trực Tuyến (DocSachOnline) là ứng dụng web hiện đại được phát triển theo kiến trúc Client - Server phân tầng rõ rệt (Backend RESTful API kết hợp Frontend Single Page Application). Hệ thống giải quyết trọn vẹn nhu cầu số hóa, quản lý, sáng tác và tiếp cận kho tàng tri thức đa dạng của cộng đồng độc giả hiện đại.

DocSachOnline cung cấp giải pháp hỗ trợ song song hai loại hình sách:
- **Sách chữ số hóa (Text Book):** Nội dung lưu trữ dạng văn bản thuần túy, tích hợp trình đọc tùy biến giao diện, cỡ chữ và màu nền theo chuẩn công thái học.
- **Sách giấy scan (Paper Scanned Book):** Nội dung lưu trữ dưới dạng tệp PDF chất lượng cao, tích hợp trình đọc PDF chuyên dụng hỗ trợ phóng to/thu nhỏ, cuộn trang mượt mà.

Đặc biệt, hệ thống loại bỏ hoàn toàn việc lưu trữ tệp nặng trên ổ cứng cục bộ của máy chủ bằng cách tích hợp trực tiếp dịch vụ lưu trữ đám mây **Cloudflare R2 Object Storage** (chuẩn AWS S3 API) kết hợp mạng lưới phân phối nội dung toàn cầu (Global Edge CDN) với chính sách không tính phí băng thông tải về (Zero Egress Fees). Bên cạnh đó, hệ thống tích hợp bộ công cụ **Trí tuệ nhân tạo Google Gemini AI** để tối ưu hóa trải nghiệm tìm kiếm ngữ nghĩa, gợi ý tác phẩm theo tâm trạng, tự động bóc tách chữ từ ảnh chụp sách (OCR) và căn chỉnh ghép ảnh scan thành tài liệu PDF hoàn chỉnh.

---

## 2. KIẾN TRÚC CÔNG NGHỆ (TECHNOLOGY STACK)

### 2.1. Tầng máy chủ Backend
- **Ngôn ngữ phát triển:** Java 21 / Java 25.
- **Khung ứng dụng (Framework):** Spring Boot 3.4 / 4.1.
- **Bảo mật & Phân quyền:** Spring Security, JSON Web Token (JWT) Stateless Authentication, bộ lọc kiểm soát trạng thái bảo trì hệ thống (Maintenance Filter).
- **Tầng truy cập dữ liệu (ORM):** Spring Data JPA, Hibernate ORM 7.x.
- **Tích hợp Lưu trữ đám mây:** AWS S3 Java SDK (kết nối trực tiếp đến Cloudflare R2 qua chuẩn giao thức S3).
- **Tích hợp Trí tuệ nhân tạo:** Google Gemini API Client (sử dụng mô hình gemini-1.5-flash và gemini-pro).
- **Quản lý dự án & Thư viện:** Apache Maven.

### 2.2. Tầng giao diện người dùng Frontend
- **Thư viện nền tảng:** React 19 (kiến trúc Single Page Application).
- **Công cụ đóng gói & Máy chủ phát triển:** Vite 6.
- **Khung định kiểu giao diện:** Tailwind CSS v4.
- **Thư viện biểu tượng:** Lucide-React.
- **Điều hướng trang:** React Router v7.
- **Giao tiếp API:** Axios Client với cấu hình Interceptor tự động gán Bearer Token vào tiêu đề Authorization của mọi yêu cầu.

### 2.3. Cơ sở dữ liệu & Lưu trữ đám mây
- **Hệ quản trị CSDL quan hệ:** Microsoft SQL Server (thiết kế chuẩn hóa 3NF gồm 15 bảng quan hệ chặt chẽ, hỗ trợ toàn vẹn tham chiếu qua Foreign Keys và Checks).
- **Hạ tầng lưu trữ đám mây (Cloud Object Storage):** Cloudflare R2 Storage (Bucket: `docsach-storage`, hỗ trợ cơ chế phát trực tuyến HTTP 206 Byte-Range Streaming phục vụ đọc sách PDF dung lượng lớn).

---

## 3. CÁC TÍNH NĂNG VÀ NGHIỆP VỤ NỔI BẬT (KEY FEATURES & BUSINESS RULES)

### 3.1. Đa dạng hình thức đọc sách
- **Trình đọc Sách chữ (Text Reader):** Cung cấp giao diện đọc tùy biến linh hoạt, cho phép độc giả thay đổi cỡ chữ, phông chữ, khoảng cách dòng, chuyển đổi chế độ Sáng/Tối (Light/Dark Mode), tự động ghi nhận lịch sử và tiến độ đọc.
- **Trình đọc Sách scan PDF (PDF Reader):** Tích hợp trình xem PDF chuyên dụng, hỗ trợ cuộn trang liên tục, phóng to, thu nhỏ, xoay trang. Cơ chế truyền phát Byte-Range giúp tải tức thời trang hiện tại mà không bắt buộc độc giả phải chờ tải toàn bộ tệp PDF hàng trăm megabyte.

### 3.2. Mô hình Tủ sách kép (Double Bookshelf Architecture)
- **Tủ sách yêu thích (Favorites):** Lưu trữ danh sách các tác phẩm công khai mà độc giả quan tâm, theo dõi tiến trình đọc và tự động nhận thông báo ngay khi tác giả phát hành chương mới.
- **Tủ sách cá nhân (Personal Library):** Không gian lưu trữ tài liệu riêng tư dành riêng cho từng người dùng. Độc giả có thể tự tạo sách, nhập nội dung hoặc tải lên tệp PDF scan riêng để phục vụ mục đích học tập, nghiên cứu và ghi chú cá nhân. Sách cá nhân được bảo vệ nghiêm ngặt: hệ thống bảo mật không bao giờ hiển thị sách cá nhân ra trang chủ, không xuất hiện trong kết quả tìm kiếm và người dùng khác hoàn toàn không thể truy cập dù biết chính xác ID cuốn sách (HTTP 404 NOT_FOUND).

### 3.3. Hệ thống phân quyền 4 tầng kế thừa (Role-Based Access Control - RBAC)
- **Khách vãng lai (Guest):** Xem danh mục thể loại, tìm kiếm sách, đọc nội dung các chương sách công khai đã được Quản trị viên phê duyệt, xem danh sách đánh giá sao và bình luận của cộng đồng.
- **Độc giả (Reader):** Đăng ký tài khoản, đăng nhập hệ thống, quản lý thông tin cá nhân và đổi mật khẩu; tạo và quản lý Tủ sách cá nhân; tham gia đánh giá sao (1 - 5 sao), gửi bình luận tương tác; gửi báo cáo vi phạm (bản quyền, nội dung nhạy cảm); sử dụng các công cụ AI thông minh; nộp đơn xin nâng quyền lên Tác giả kèm cam kết bản quyền (BR05).
- **Tác giả (Author):** Được Quản trị viên phê duyệt từ tài khoản Độc giả; mở khóa Bàn làm việc Tác giả (Author Studio); sáng tác và quản lý các tác phẩm công khai; soạn thảo, thêm mới và chỉnh sửa nội dung chương sách; gửi yêu cầu xuất bản sách lên hàng đợi kiểm duyệt của hệ thống.
- **Quản trị viên (Admin):** Toàn quyền quản trị hệ thống; phê duyệt hoặc từ chối đơn đăng ký nâng quyền Tác giả; phê duyệt hoặc từ chối yêu cầu xuất bản sách và chương mới; quản lý danh sách người dùng (khóa/mở khóa tài khoản khi có vi phạm theo BR09, thay đổi vai trò người dùng); tiếp nhận và xử lý các báo cáo vi phạm từ cộng đồng; quản lý danh mục thể loại; xem bảng tổng quan thống kê số liệu toàn hệ thống; kích hoạt/tắt chế độ bảo trì hệ thống (Maintenance Mode).

### 3.4. Bộ công cụ Trí tuệ nhân tạo (Google Gemini AI Services)
- **Tìm kiếm ngữ nghĩa (Semantic Search):** Tìm kiếm sách thông minh dựa trên câu hỏi tự nhiên hoặc mô tả mong muốn của độc giả (ví dụ: "tìm những cuốn sách giúp nâng cao tư duy phản biện và vượt qua áp lực cuộc sống") thay vì chỉ đối sánh từ khóa thuần túy.
- **Gợi ý theo tâm trạng (Mood-based Recommendation):** Phân tích cảm xúc, tâm trạng và sở thích người đọc để đề xuất danh mục tác phẩm phù hợp nhất.
- **Tự động tóm tắt tác phẩm (Book Summarization):** Hỗ trợ tóm lược nội dung sách, giúp độc giả nhanh chóng nắm bắt giá trị cốt lõi trước khi đọc chi tiết.
- **AI OCR Bóc tách văn bản từ ảnh chụp:** Tự động nhận diện và bóc tách chữ tiếng Việt từ ảnh chụp trang sách đưa vào chương Sách chữ. Hệ thống bắt buộc cung cấp màn hình Xem trước (Preview) và cho phép người dùng trực tiếp biên tập, chỉnh sửa lại câu từ trước khi lưu vào cơ sở dữ liệu.
- **AI Ghép ảnh scan thành PDF (Image-to-PDF Merger):** Tự động căn chỉnh và ghép nối chuỗi hình ảnh chụp/scan thành một tập tin PDF hoàn chỉnh đưa vào Sách giấy, tích hợp trình xem trước tài liệu và tính năng sắp xếp lại thứ tự các trang ảnh.

---

## 4. CẤU TRÚC THƯ MỤC DỰ ÁN (PROJECT STRUCTURE)

```
DocSachOnlineProject/
|-- backend/                                  # Mã nguồn máy chủ Backend Spring Boot
|   |-- src/
|   |   |-- main/
|   |   |   |-- java/com/docquang/docsach/
|   |   |   |   |-- config/                   # Cấu hình Spring Security, JWT, CORS, Cloudflare S3 Client
|   |   |   |   |-- controller/               # 11 REST Controllers tiếp nhận và xử lý yêu cầu HTTP
|   |   |   |   |-- dto/                      # Data Transfer Objects (Request/Response DTOs)
|   |   |   |   |-- entity/                   # 15 JPA Entities ánh xạ lược đồ CSDL SQL Server
|   |   |   |   |-- exception/                # Bộ xử lý ngoại lệ tập trung (GlobalExceptionHandler)
|   |   |   |   |-- repository/               # 14 Spring Data JPA Repositories truy vấn CSDL
|   |   |   |   |-- service/                  # Tầng xử lý nghiệp vụ chính, bảo mật & tích hợp AI
|   |   |   |   `-- BackendApplication.java   # Điểm khởi chạy chính của máy chủ Spring Boot
|   |   |   `-- resources/
|   |   |       `-- application.properties    # Tệp cấu hình CSDL, Cloudflare R2, Google Gemini API
|   |   `-- test/                             # Thư mục chứa các ca kiểm thử đơn vị
|   `-- pom.xml                               # Tệp khai báo phụ thuộc và cấu hình Maven
|
|-- frontend/                                 # Mã nguồn giao diện người dùng React 19 + Vite
|   |-- src/
|   |   |-- api/                              # Khai báo các mô-đun gọi Axios API tương ứng với Backend
|   |   |-- components/                       # Các thành phần giao diện tái sử dụng (Navbar, Footer, Reader...)
|   |   |-- context/                          # React Context (AuthContext quản trị phiên làm việc JWT)
|   |   |-- pages/                            # Các trang chức năng chính (Home, Read, Library, Admin...)
|   |   |-- App.jsx                           # Cấu hình bộ định tuyến React Router
|   |   `-- main.jsx                          # Điểm khởi tạo ứng dụng giao diện React
|   |-- package.json                          # Khai báo các thư viện phụ thuộc Frontend và Scripts
|   `-- vite.config.js                        # Cấu hình Vite Server, cổng chạy 3000 và Reverse Proxy
|
`-- DocSachOnlineDB/                          # Thư mục Cơ sở dữ liệu Microsoft SQL Server
    |-- DocSachOnlineDB.sql                   # Tập lệnh DDL tạo 15 bảng chuẩn 3NF và nạp dữ liệu ban đầu
    `-- DocSachOnlineDB.md                    # Tài liệu đặc tả kỹ thuật chi tiết lược đồ CSDL
```

---

## 5. YÊU CẦU MÔI TRƯỜNG CÀI ĐẶT (PREREQUISITES)

Để biên dịch và vận hành hệ thống ổn định trên máy tính phát triển, cần chuẩn bị sẵn các phần mềm nền tảng sau:

1. **Java Development Kit (JDK):** Phiên bản JDK 21 hoặc JDK 25 trở lên. Biến môi trường `JAVA_HOME` và đường dẫn `PATH` phải trỏ chính xác đến thư mục cài đặt JDK.
2. **Apache Maven:** Phiên bản 3.9.0 trở lên để quản lý gói và biên dịch dự án Backend.
3. **Node.js & npm:** Node.js phiên bản 18 LTS trở lên (khuyến nghị Node.js 20 LTS hoặc 22 LTS).
4. **Hệ quản trị CSDL:** Microsoft SQL Server 2019, 2022 hoặc SQL Server Express. Dịch vụ SQL Server phải được bật giao thức kết nối mạng TCP/IP tại cổng mặc định `1433`.
5. **Trình duyệt web:** Google Chrome, Microsoft Edge hoặc Mozilla Firefox phiên bản mới nhất.

---

## 6. HƯỚNG DẪN CÀI ĐẶT VÀ CẤU HÌNH (INSTALLATION & CONFIGURATION)

### 6.1. Bước 1: Khởi tạo Cơ sở dữ liệu Microsoft SQL Server
1. Mở phần mềm quản trị SQL Server Management Studio (SSMS) hoặc Azure Data Studio.
2. Kết nối tới máy chủ SQL Server nội bộ (địa chỉ mặc định `localhost,1433`).
3. Khởi tạo một cơ sở dữ liệu mới có tên `DocSachOnlineDB`:
   ```sql
   CREATE DATABASE DocSachOnlineDB;
   GO
   ```
4. Mở tệp tập lệnh SQL tại đường dẫn `DocSachOnlineProject/DocSachOnlineDB/DocSachOnlineDB.sql`.
5. Thực thi toàn bộ tập lệnh để tự động tạo 15 bảng dữ liệu quan hệ và nạp các bản ghi danh mục mẫu (danh sách thể loại sách, tác giả gốc, nhà xuất bản gốc và tài khoản Quản trị viên).

### 6.2. Bước 2: Cấu hình thông số Backend
Mở tệp `DocSachOnlineProject/backend/src/main/resources/application.properties` và điều chỉnh các thông số phù hợp với môi trường của bạn:

```properties
# 1. Cổng lắng nghe của máy chủ Backend
server.port=8080

# 2. Chuỗi kết nối đến Microsoft SQL Server
spring.datasource.url=jdbc:sqlserver://localhost:1433;databaseName=DocSachOnlineDB;encrypt=true;trustServerCertificate=true;
spring.datasource.username=sa
spring.datasource.password=${DB_PASSWORD:}
spring.datasource.driver-class-name=com.microsoft.sqlserver.jdbc.SQLServerDriver

# 3. Cấu hình Hibernate / JPA (đặt none để bảo vệ toàn vẹn cấu trúc 15 bảng chuẩn 3NF)
spring.jpa.hibernate.ddl-auto=none
spring.jpa.hibernate.naming.physical-strategy=org.hibernate.boot.model.naming.PhysicalNamingStrategyStandardImpl
spring.jpa.show-sql=true

# 4. Cấu hình dịch vụ Google Gemini AI
gemini.api.key=${GEMINI_API_KEY:}
gemini.model=${GEMINI_MODEL:gemini-1.5-flash}

# 5. Cấu hình dịch vụ lưu trữ đám mây Cloudflare R2
cloudflare.r2.endpoint=https://9279447fb9fa66196245aeb966c81d85.r2.cloudflarestorage.com
cloudflare.r2.access-key=${R2_ACCESS_KEY:}
cloudflare.r2.secret-key=${R2_SECRET_KEY:}
cloudflare.r2.bucket-name=docsach-storage
cloudflare.r2.public-url=https://pub-84ad95dcb9034de79f4ebf9e6352a8ef.r2.dev
```

*Lưu ý:* Sao chép `backend/.env.example` thành `backend/.env` rồi điền `DB_PASSWORD` (mật khẩu SQL Server trên máy bạn), `JWT_SECRET` (chuỗi ngẫu nhiên từ 32 ký tự), `R2_ACCESS_KEY`, `R2_SECRET_KEY`, `GEMINI_API_KEY`... Không đưa tệp `.env` lên Git. Nếu muốn sử dụng khóa Google Gemini cá nhân, bạn có thể truyền qua biến môi trường `GEMINI_API_KEY` hoặc khai báo trực tiếp vào cấu hình trên.

### 6.3. Bước 3: Cài đặt các gói phụ thuộc Frontend
Mở cửa sổ dòng lệnh (Terminal hoặc PowerShell), di chuyển vào thư mục `frontend` và tiến hành cài đặt thư viện:
```bash
cd "DocSachOnlineProject/frontend"
npm install
```

---

## 7. HƯỚNG DẪN KHỞI CHẠY HỆ THỐNG (RUNNING THE APPLICATION)

### 7.1. Khởi chạy máy chủ Backend
Có thể lựa chọn một trong hai phương thức sau để chạy máy chủ Backend:

#### Cách 1: Khởi chạy trực tiếp bằng Maven (Thuận tiện khi phát triển và debug)
Mở một cửa sổ dòng lệnh tại thư mục `backend`:
```bash
cd "DocSachOnlineProject/backend"
mvn spring-boot:run
```

#### Cách 2: Đóng gói thành tệp JAR độc lập
Mở cửa sổ dòng lệnh tại thư mục `backend`, thực hiện đóng gói và khởi chạy:
```bash
cd "DocSachOnlineProject/backend"
mvn clean package -DskipTests
java -jar target/backend-0.0.1-SNAPSHOT.jar
```
Khi giao diện dòng lệnh hiển thị thông báo:
`Tomcat started on port 8080 (http) with context path '/'`
Máy chủ Backend đã chính thức hoạt động tại địa chỉ: `http://localhost:8080`.

### 7.2. Khởi chạy máy khách Frontend
Mở một cửa sổ dòng lệnh riêng biệt tại thư mục `frontend`:
```bash
cd "DocSachOnlineProject/frontend"
npm run dev
```
Trình chủ phát triển Vite sẽ khởi động và cung cấp đường dẫn truy cập giao diện web tại địa chỉ: `http://localhost:3000`.

---

## 8. TÀI KHOẢN MẶC ĐỊNH VÀ HƯỚNG DẪN SỬ DỤNG (USAGE GUIDE)

### 8.1. Thông tin tài khoản mặc định của hệ thống
- **Tài khoản Quản trị viên tối cao (System Administrator):**
  - Tên đăng nhập: `admin` (hoặc Email: `admin@docquang.com`)
  - Mật khẩu: `Admin@123`
  - Vai trò hệ thống: `ROLE_ADMIN` (Toàn quyền quản trị nội dung sách, duyệt đơn nâng quyền, phê duyệt xuất bản, xử lý vi phạm, quản lý người dùng và cấu hình hệ thống).

- **Tài khoản người dùng thông thường:**
  - Người dùng có thể đăng ký tự do một tài khoản Độc giả mới tại trang Đăng ký (`http://localhost:3000/register`) để trải nghiệm toàn bộ các tính năng dành cho vai trò `ROLE_READER`.

### 8.2. Hướng dẫn chi tiết các luồng nghiệp vụ chính

#### Luồng 1: Tra cứu, tìm kiếm và đọc sách
1. Truy cập Trang chủ (`http://localhost:3000`).
2. Sử dụng thanh công cụ tìm kiếm theo từ khóa hoặc lọc sách theo danh mục thể loại và hình thức sách:
   - **Đọc Sách chữ:** Nhấp chọn tác phẩm để xem thông tin chi tiết, sau đó chọn chương để mở trình đọc văn bản. Tại đây, độc giả có thể tùy chỉnh kích thước chữ, chọn phông chữ và đổi màu nền đọc sách.
   - **Đọc Sách giấy scan:** Nhấp vào cuốn sách giấy scan để mở trình xem PDF chuyên dụng. Bạn có thể cuộn xem các trang sách, phóng to thu nhỏ mà không gặp hiện tượng giật lag nhờ cơ chế Byte-Range Streaming.

#### Luồng 2: Quản lý Tủ sách cá nhân (Personal Library)
1. Đăng nhập tài khoản Độc giả của bạn.
2. Điều hướng tới mục **Tủ sách cá nhân** trên thanh điều hướng (`/library`).
3. Nhấp vào nút "Thêm sách cá nhân", điền tiêu đề sách, tóm tắt và lựa chọn hình thức (Sách chữ hoặc Sách giấy scan).
4. Thêm các chương nội dung hoặc tài liệu scan riêng tư. Cuốn sách này được bảo vệ trong không gian cá nhân của bạn; không ai khác trong hệ thống có thể nhìn thấy hoặc đọc được nội dung này.

#### Luồng 3: Quy trình đăng ký nâng quyền Tác giả và phê duyệt
1. Độc giả truy cập trang **Hồ sơ cá nhân** (`/profile`) hoặc nhấp vào nút "Đăng ký Tác giả".
2. Điền đầy đủ bút danh, chuyên môn/thể loại sáng tác, giới thiệu bản thân và bắt buộc đánh dấu tích vào ô "Cam kết bản quyền (BR05)", sau đó gửi đơn.
3. Đăng xuất và đăng nhập lại bằng tài khoản Quản trị viên (`admin` / `Admin@123`).
4. Truy cập **Bảng điều khiển Quản trị** (`/admin`), chọn tab "Duyệt đơn Tác giả", kiểm tra nội dung hồ sơ rồi nhấp "Phê duyệt".
5. Độc giả đăng nhập lại, vai trò tài khoản được tự động nâng cấp thành `ROLE_AUTHOR`.

#### Luồng 4: Sáng tác và gửi yêu cầu xuất bản tác phẩm (Dành cho Tác giả)
1. Đăng nhập tài khoản Tác giả, nhấp vào mục **Bàn làm việc Tác giả** (`/author/studio`).
2. Nhấp "Tạo tác phẩm mới", điền thông tin cuốn sách, chọn thể loại và lưu lại. Tác phẩm ban đầu sẽ ở trạng thái bản thảo (`DRAFT`).
3. Thêm mới các chương và nhập nội dung sáng tác.
4. Nhấp vào nút "Gửi yêu cầu xuất bản", trạng thái tác phẩm sẽ chuyển sang `PENDING_APPROVAL`.
5. Quản trị viên đăng nhập vào trang Quản trị, kiểm duyệt nội dung và bấm "Phê duyệt xuất bản". Sau khi được duyệt, cuốn sách sẽ chính thức hiển thị công khai trên Trang chủ cho toàn bộ độc giả thưởng thức.

#### Luồng 5: Khai thác bộ dịch vụ Trí tuệ nhân tạo (Gemini AI Services)
1. **Tìm kiếm ngữ nghĩa AI (`/ai/search`):** Nhập câu hỏi hoặc mong muốn của bạn bằng ngôn ngữ tự nhiên (ví dụ: "hãy gợi ý những cuốn sách giúp phát triển kỹ năng lãnh đạo"). Hệ thống Gemini AI sẽ phân tích và trả về các kết quả có nội dung ngữ nghĩa liên quan nhất.
2. **AI Bóc tách chữ OCR (`/ai/ocr`):** Tải lên hình ảnh chụp trang sách, hệ thống AI sẽ tự động trích xuất toàn bộ văn bản tiếng Việt. Bạn có thể xem trước nội dung, chỉnh sửa câu từ và sao chép hoặc đưa vào chương sách mới.
3. **AI Ghép ảnh PDF (`/ai/merge-pdf`):** Tải lên tập hợp nhiều ảnh chụp các trang sách scan, hệ thống sẽ xử lý căn chỉnh và kết xuất thành tệp tài liệu PDF hoàn chỉnh kèm màn hình xem trước.

---

## 9. QUY TRÌNH KIỂM THỬ HỆ THỐNG TỰ ĐỘNG (SYSTEM TESTING)

Hệ thống được trang bị bộ kiểm thử vét cạn tự động (Exhaustive System Testing) gồm **130 ca kiểm thử độc lập** bao quát đầy đủ 10 nhóm phân hệ chức năng theo ma trận kiểm thử 3 chiều:
- **Nhóm Positive (200 OK / 201 Created):** Kiểm tra toàn bộ luồng hoạt động chuẩn mực của người dùng thực tế.
- **Nhóm Negative & Validation (400 Bad Request / 404 Not Found):** Kiểm tra tính chặt chẽ khi gửi thiếu trường dữ liệu, sai định dạng, trùng lặp thông tin hoặc truy vấn mã định danh không tồn tại.
- **Nhóm Security & RBAC (401 Unauthorized / 403 Forbidden):** Kiểm tra khả năng phòng thủ khi không gửi token, gửi token giả mạo, hoặc khi tài khoản độc giả cố tình truy cập vào các API đặc quyền của Tác giả và Quản trị viên.

Để khởi chạy lại toàn bộ kịch bản kiểm thử vét cạn 130 ca:
```bash
python scratch/run_matrix_tests.py
```
Kết quả kiểm thử chi tiết được tự động tổng hợp và ghi vào tệp `scratch/matrix_test_report.json` với tỷ lệ đạt tiêu chuẩn tuyệt đối: **130/130 ca thành công (100% PASS)**.

---

## 10. LƯU Ý PHÁP LÝ VÀ BẢN QUYỀN (LICENSE & NOTICE)

- Đồ án này được xây dựng và phục vụ hoàn toàn cho mục đích học tập, nghiên cứu và đánh giá kết quả môn học Đồ án Chuyên ngành Công nghệ Phần mềm.
- Mọi hình ảnh bìa sách và dữ liệu văn bản tham khảo trong hệ thống đều tuân thủ các quy tắc trích dẫn học thuật phi thương mại.
- Nghiêm cấm mọi hành vi sao chép hoặc phân phối lại mã nguồn với mục đích thương mại khi chưa có sự đồng ý của tác giả.
