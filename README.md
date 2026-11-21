# BCOBCA Seller

Ứng dụng React Native Expo cho nhà bán hàng, dùng nhận diện đỏ/trắng của FE. Từ 1024px hiện header logo và bốn tab Seller; màn hình nhỏ dùng footer có nhãn dưới icon.

## Chạy

BE dùng cổng **5000**, Seller dùng cổng **8083** theo cấu hình đã thống nhất. Node đã kiểm tra: 22.13.0.

Repo này chứa riêng ứng dụng Seller. Khởi động [backend BCOBCA](https://github.com/BCOBCA/backend) với database phát triển theo hướng dẫn của backend, hoặc trỏ `.env` tới API đã triển khai.

Tại thư mục repo Seller, chạy:

```powershell
npm ci
Copy-Item .env.example .env  # Chỉ chạy nếu chưa có .env
npm run web
```

Mở http://localhost:8083. Đăng nhập bằng tài khoản **sở hữu cửa hàng đang hoạt động**. Có form đăng ký tài khoản mới qua BE; tài khoản mới cần được gán cửa hàng, không tự cấp quyền seller. Tài khoản không có cửa hàng sẽ thấy trạng thái rỗng. Các biến trong `.env.example` là địa chỉ API công khai, không đặt mật khẩu/token vào `EXPO_PUBLIC_*`.

```powershell
npm start
npm run android
npm run ios
```

Android Emulator dùng `http://10.0.2.2:5000/api`; thiết bị thật dùng LAN IP của máy chạy API, với cấu hình host/network tương ứng. iOS Simulator/native build cần macOS/Xcode. Các lệnh dùng cùng cổng 8083; chỉ chạy một Metro server cho dự án. Nếu cổng đã có Seller đang chạy, dùng server đó.

## Dữ liệu thật

Trang xác thực có bố cục desktop hai cột theo ảnh tham chiếu, minh họa gian hàng 3D, form Đăng nhập/Đăng ký và Quên mật khẩu. Google/Facebook chưa hỗ trợ. Quên mật khẩu đã nối API; gửi email cần backend cấu hình SMTP.

- **Tổng quan:** thống kê từ BE trên toàn bộ đơn của cửa hàng, không tính từ một trang dữ liệu. Doanh thu là tiền hàng sau giảm giá của đơn hoàn thành, chưa gồm vận chuyển.
- **Đơn hàng:** tìm theo mã/tên không dấu, lọc trạng thái và xem chi tiết. Giữ tổng tiền, giảm giá và tiền từng dòng đã chốt tại BE. Phân biệt hoàn tiền với hoàn thành.
- **Sản phẩm:** đọc sản phẩm đang bán/tạm ẩn, ảnh, danh mục, giá và tồn kho khả dụng sau khi trừ số đã giữ.
- **Cửa hàng:** thông tin thực, chọn giữa các cửa hàng thuộc tài khoản, tải lại và đăng xuất.

Dữ liệu tải qua `/api/seller/stores/...`; BE kiểm tra `OwnerAccountId` cho mỗi request. Không đọc toàn bộ đơn bằng API admin. Đơn lịch sử không xác định cửa hàng hoặc trộn nhiều cửa hàng không xuất hiện để tránh lộ dữ liệu của người bán khác.

## Giới hạn hiện tại

Bản kết nối này **chỉ đọc** theo yêu cầu lấy dữ liệu. Nút thêm/sửa/ẩn sản phẩm, sửa cửa hàng và cập nhật trạng thái đơn được ẩn/vô hiệu hóa cho đến khi tích hợp API ghi tương ứng. Không báo lưu thành công khi chỉ đổi state cục bộ.

Token chỉ giữ trong bộ nhớ; web để BE quản lý refresh cookie HttpOnly. Seller chưa khôi phục/refresh phiên tự động: reload/đóng app hoặc hết hạn phiên cần đăng nhập lại. Khi đăng xuất/đổi cửa hàng, app bỏ dữ liệu cũ và phản hồi thuộc phiên cũ. Không dùng localStorage để lưu token.

Danh sách đọc theo từng trang 100 mục và tối đa 100 trang mỗi loại, có kiểm tra không trả thành công khi dữ liệu bị thiếu/thay đổi. Trên 10.000 mục sẽ yêu cầu phân trang mở rộng, không âm thầm cắt dữ liệu. Chưa chạy thiết bị native hoặc xác minh UI với tài khoản thực tế do người dùng đăng nhập.

## Kiểm chứng

```powershell
npm test
npm run typecheck
npm run lint
npm run build
```

Web export vào `dist/`, cần SPA rewrite về `index.html` khi hosting; không phải APK/IPA.

Kiểm thử BE từ gốc:

```powershell
.tools/dotnet/dotnet.exe test backend/BCOBCA.Tests --filter FullyQualifiedName~SellerRead
```

Test BE tạo database tạm riêng và dọn sau kiểm tra, cần PostgreSQL phát triển hoạt động. CORS BE cần origin `http://localhost:8083`; cấu hình mẫu đã bổ sung origin này, giữ nguyên các origins FE.

Hợp đồng API nằm trong [repo backend](https://github.com/BCOBCA/backend). Các ghi chú triển khai Seller nằm tại [docs/handoffs](docs/handoffs).

## Đánh giá sản phẩm

Từ Tổng quan chọn **Xem đánh giá**, hoặc chọn **Đánh giá sản phẩm** trong trang Sản phẩm. Shop có thể lọc đánh giá, phản hồi/sửa phản hồi, xem sản phẩm và đơn hàng tương ứng. Chi tiết: [handoff đánh giá](docs/handoffs/product-reviews.md).
