# Cột tiện ích của sd-table

[Issue #172](https://github.com/sdcorejs/sdcorejs-angular/issues/172) · [PR #170](https://github.com/sdcorejs/sdcorejs-angular/pull/170) · [Commit sửa bảng](https://github.com/sdcorejs/sdcorejs-angular/commit/fa5b19cf5fc999dc2a9054840a6bb64b470bbd4d)

Ảnh chụp từ Showcase thử nghiệm bằng Playwright 1.63.0 trên Windows, dùng bản build thư viện Angular 19 và Node 24.22.1. Fixture dùng ví dụ “Hành động ở header cột command” với ba hồ sơ minh họa trong bộ nhớ. Cấu hình lần lượt bật chọn hàng, STT, thao tác, mở rộng, kéo thả và cột filler. Cột “Phòng” có bộ lọc disabled, hai cột dữ liệu còn lại cho phép nhập.

| Trạng thái | 1440 × 1000 | 1024 × 1000 |
| --- | --- | --- |
| Header đơn | [Ảnh](flat-1440.png) | [Ảnh](flat-1024.png) |
| Header nhóm, thao tác nằm bên phải | [Sáng](grouped-1440.png) · [Tối](grouped-dark-1440.png) | [Sáng](grouped-1024.png) · [Tối](grouped-dark-1024.png) |
| Ẩn hàng lọc | [Ảnh](hidden-1440.png) | [Ảnh](hidden-1024.png) |
| STT bảng cây, hàng con thụt theo cấp | [Ảnh](tree-1440.png) | [Ảnh](tree-1024.png) |
| Chọn toàn bộ | [Ảnh](selected-1440.png) | [Ảnh](selected-1024.png) |
| Đã kéo bản ghi đầu xuống thứ ba | [Ảnh](reordered-1440.png) | [Ảnh](reordered-1024.png) |

[Điện thoại giả lập 390 × 844](mobile-390.png) dùng giao diện thẻ và bộ lọc mobile.

## Kết quả

- Với header đơn và nhóm, cả sáu cột tiện ích có 0 ô lọc. Khi bật inline, cả ba cột dữ liệu có control và cột “Phòng” disabled. Khi ẩn hàng lọc, số control là 0.
- Đã đo tâm checkbox chọn tất cả, nút lệnh header và tay nắm kéo so với ô chứa. Độ lệch 0 CSS px theo hai trục trên hai viewport desktop. Tâm chữ STT lệch dưới 1 CSS px. Ở header nhóm, tiêu đề tiện ích căn giữa hai hàng tiêu đề. Các ô rỗng ở hàng lọc riêng giữ chiều rộng cột sticky. [Số đo và trạng thái tương tác](results.json)
- Đã chọn và bỏ chọn toàn bộ, sau đó kéo dòng đầu xuống vị trí thứ ba bằng chuột, đối chiếu thứ tự hiển thị và callback trả `from=0`, `to=2` ở cả hai viewport desktop.
- Bộ 40 test Karma cho header, cây, reorder và desktop command đạt trên Chrome Headless. `check-version-sync` xác nhận Angular 20–22 đồng bộ với v19.
- Chưa thử trên thiết bị cảm ứng vật lý, Safari, Firefox hoặc ứng dụng dùng API thật.
