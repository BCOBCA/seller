# Seller Affiliate sản phẩm

- Tab Affiliate nằm trên header chính qua `sellerTabs`, route `app/(tabs)/affiliate.tsx`.
- `AffiliateScreen` dùng selected store/user làm key, gọi `/seller/affiliate/summary`, `/products`, `/orders`, `/commissions`.
- Product list có tìm kiếm/danh mục/trạng thái/khoảng hoa hồng, paging, lựa chọn nhiều sản phẩm. Popup Thêm sản phẩm cho tìm/chọn và bật/tắt hàng loạt; từng sản phẩm sửa bằng expectedRevision.
- Tỷ lệ shop nhập theo %, kiểm tra `(0,15]`, gửi backend dạng phần thập phân. Phần tài trợ sàn hiển thị riêng. Estimate hoa hồng/net dùng giá và fee rate backend trả, ghi rõ chưa gồm voucher/điều chỉnh; không quyết định số tiền thực tế.
- Orders/history hiển thị snapshot base/rate/shop amount/platform amount, trạng thái và thời gian dự kiến; adjustments riêng hai nguồn.
- Không có nạp tiền trước, không sửa stock/cart hoặc history khi enrollment thay đổi.
- `npm test`: 41 files / 303 tests qua, gồm hai test enrollment mới. Typecheck/lint qua. Web export ghi dist thành công, nhưng process Metro không tự thoát sau export ở môi trường hiện tại; đã dừng process do agent chạy sau export.
- Parent đã đăng ký/đăng nhập Seller qua API thật trên DB QA riêng, mở tab Affiliate và kiểm tra empty state, không có console errors/warnings. Width/scrollWidth khớp ở320/768/1024/1440; PostgreSQL tests kiểm tra enrollment/ownership/rate và order filters trên dữ liệu thực. Chưa tự động hóa đầy đủ mọi thao tác trên từng breakpoint.

## Lịch sử thay đổi cấu hình

- Nút “Lịch sử cấu hình” trên từng sản phẩm mở modal đọc API thật `GET /seller/affiliate/products/{id}/history`. Filter `status` là action audit, `search` tìm người/lý do, `from` bao gồm và `to` không bao gồm; UI chuyển ngày cuối đã chọn thành đầu ngày kế tiếp theo giờ Việt Nam. Có paging/loading/empty/error/retry.
- Backend kiểm tra chủ sở hữu của store chứa sản phẩm trước khi đọc audit; không trả raw JSON hoặc thông tin đăng nhập. `Before/After/IsBulk` được bổ sung vào audit enrollment đơn lẻ/hàng loạt, giữ các khóa cũ. Lịch sử cũ chỉ có trạng thái sau trả trước=null; không tự suy diễn rate hoặc revision trước.
- Toàn bộ Seller42 files/307 tests qua; TypeScript và lint phần thay đổi qua. Backend integration `MarketplaceFinanceFlowTests.SellerAffiliateHistory.cs`:2/2 qua, kiểm tra before/after, bulk, owner/product scope, legacy-null, action/date/search/paging (`.local/referral-completion-results/completion-seller-history.trx`). Browser/API thật trên DB QA riêng: thay8%→10%, modal hiển thị đúng actor/revision/trước-sau; actual viewport320px không tràn ngang, không console errors/warnings.
