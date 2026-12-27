# Bản thử Angular 22 cho [Core #239](https://github.com/sdcorejs/sdcorejs-angular/issues/239)

[PR #240](https://github.com/sdcorejs/sdcorejs-angular/pull/240) · [Nguồn 814a2337e3ddf4a030b4c97132e58be5e1b3234d](https://github.com/sdcorejs/sdcorejs-angular/commit/814a2337e3ddf4a030b4c97132e58be5e1b3234d) · [CI](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52068351504) · [Job v22](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52068351504/job/160997136462)

**@sdcorejs/angular@22.3.16** được build và pack cục bộ bằng `scripts/deploy.ps1 -PatchVersion 3.16 -DryRun -SkipInstall` với thư mục đầu ra riêng sau khi cài đủ bốn workspace. CI kiểm cùng SHA. File đính kèm là đầu ra của dry-run, chưa phát hành.

[Tarball](./sdcorejs-angular-22.3.16.tgz) · [Thông tin gói](./package-proof.json) · [Kiểm tra bytes, integrity và module trong production](./results/tar-check.txt)

SHA-256 của tệp 7.388.921 byte là `1e83a74ed2e2611e75be5c7babc17653a24d1f6c8f8be3fdf75c30889e60888c`.

## Consumer production

Windows 11 x64, Node 24.22.1, npm 11.20.0, Chrome 159.0.8154.113 qua Playwright 1.63.0. Hai viewport 1280×720 và Pixel 7 giả lập 412×839. Core, Angular Material, catalog và router thật. Hàm truy vấn dùng 1.234 dòng tổng hợp trong bộ nhớ.

| Gói | Angular | Kết quả ở cả hai viewport |
|---|---|---|
| [npm 22.3.1](results/locked-ui.txt) | 22.1.6 | Mở lạnh có tên, Enter sang trang 2 |
| [npm 22.3.14](results/published-ui.txt) | 22.3.4 | Mở lạnh mất tên 4 nút desktop và 2 nút trên Pixel. Chờ khởi tạo trước thì có tên |
| [Tarball 22.3.16](results/trial-ui.txt) | 22.3.4 | 8/8 đạt, 0 lỗi, 0 bỏ qua. Mở lạnh, giữ catalog bằng Promise, khởi tạo trước và chưa biết tổng |

[142 ảnh và DOM theo trạng thái](gallery.md) · [Kết quả 8 ca](ui/result.json) · [Phiên bản thực cài](consumer/versions.json) · [Host](consumer/setup.mjs) · [Assertion](consumer/browser.mjs) · [CI và các bước bỏ qua](results/ci.json)

Cài trong thư mục thử riêng bằng `npm install --save-exact ./sdcorejs-angular-22.3.16.tgz` sau khi đối chiếu hash. Để hoàn nguyên, bỏ bản sao thử hoặc khôi phục hai manifest gốc rồi chạy `npm ci`. Chưa thử với dịch vụ thật, điện thoại vật lý hay trình đọc màn hình. Kết quả đầy đủ theo major được cập nhật tại #239.
