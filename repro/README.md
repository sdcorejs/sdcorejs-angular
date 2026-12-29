# Cách chạy lại phép kiểm tra #245

Dùng Node.js 24.22.1, npm 11.20.0 và Chrome đã cài. Mở PowerShell trong một thư mục thử riêng. Đặt hai thư mục `repro` và `review` từ bộ bằng chứng cạnh thư mục mã nguồn `core`. Chạy trong thư mục thử mới, chưa có `baseline`, `candidate` hay `after`. Tên `after` là đường dẫn ứng dụng của bộ kiểm thử gốc và được dùng cho cả hai lượt.

## Gói đã phát hành

```powershell
$repro = (Resolve-Path ./repro).Path
$core = (Resolve-Path ./core).Path
if ((git -C $core rev-parse HEAD) -ne '206fe1285a308fd3df7fd8761b442ed419ded236') { throw 'Sai SHA' }
New-Item -ItemType Directory -Path baseline,candidate | Out-Null
Push-Location baseline
node "$repro/after/filter-setup.mjs" after
Copy-Item -LiteralPath "$repro/seed/package.json","$repro/seed/package-lock.json" -Destination after
Push-Location after
npm ci --no-fund --no-audit
node node_modules/@angular/cli/bin/ng.js build --configuration production --stats-json
Pop-Location
foreach ($case in 'field-reference','field-early','field-empty') {
  node "$repro/before/$case.mjs" after $case
  if ($LASTEXITCODE -ne 0) { throw $case }
}
node "$repro/before/check-field.mjs"
Pop-Location
```

Dự kiến lệnh `check-field.mjs` trả mã 1 trên npm 22.3.15. Cả 4 lần đo đối chứng đạt. Hai luồng mở sớm ghi nhận 14 lần đo có tên rỗng. Tệp `field-checks.json` liệt kê từng lần. Ứng dụng cũ có thêm lần đọc sau khi chờ để chẩn đoán. Bộ kiểm tra vẫn báo lỗi nếu lần đầu không đạt. Lần kiểm tra này dùng lại ứng dụng production đã cài từ npm và chạy lại cả ba kịch bản trên Chrome. Đối chiếu phiên bản, đường dẫn, integrity và SHA-256 của module bảng trong [bản ghi gói](../results/packages.json).

## Tarball v22 của PR

Các lệnh cài workspace sau dùng bản checkout sạch vì `npm ci` tạo lại thư mục phụ thuộc. Tệp khóa v22 dành cho ứng dụng thử tham chiếu tarball ngay trong ứng dụng. Không thay phiên bản nguồn bằng số phiên bản đã phát hành.

```powershell
Push-Location $core
npm --prefix versions/v22 ci
npm --prefix versions/v22 run build
Pop-Location
Push-Location candidate
node "$repro/after/filter-setup.mjs" after
Copy-Item -LiteralPath "$repro/seed/package.json","$repro/seed/package-lock.json" -Destination after
npm pack "$core/versions/v22/dist/sdcorejs-angular" --pack-destination after --ignore-scripts
Push-Location after
npm install --save-exact ./sdcorejs-angular-22.2.15.tgz --no-fund --no-audit
node node_modules/@angular/cli/bin/ng.js build --configuration production --stats-json
Pop-Location
foreach ($case in 'field-reference','field-early','field-empty') {
  node "$repro/after/$case.mjs" after $case
  if ($LASTEXITCODE -ne 0) { throw $case }
}
node "$repro/after/check-field.mjs"
if ($LASTEXITCODE -ne 0) { throw 'Tên ô v22' }
node "$repro/after/fields.mjs" after fields
node "$repro/after/filter.mjs" after verify
node "$repro/after/locale-check.mjs" locales
node "$repro/after/sheet-ax.mjs" after sheet-ax
node "$repro/after/sizes.mjs" sizes
Pop-Location
```

Kết quả mong đợi là 18/18, mã 0. Tệp quyết định đạt hoặc không đạt `check-field.mjs` giống hệt nhau giữa hai lần chạy. Các kịch bản thu thập ghi nhận trạng thái tương ứng của từng phiên bản. Trên PR, kiểm tra thêm tên `Value` khi tải, tiêu điểm, cùng phần tử DOM, giá trị và chuỗi đổi VI → EN → VI. Mỗi bước trên PR chỉ đọc CDP một lần sau khi xác nhận trạng thái DOM. `field-early.mjs`, `field-empty.mjs` và `field-reference.mjs` kiểm tra ngay `axNames[0]`. Bộ kiểm tra chung yêu cầu lần đọc đầu có tên đúng, trùng với `name` và tất cả lần đọc trong cùng bước. Xem thêm [phép đo ngay khi DOM thay đổi](../review-246.md) không đợi mạng ngừng tải.

## Ba dòng Angular trước

Sau khi có thư mục `candidate/after` ở trên, chạy trong thư mục thử. Mỗi phiên bản dùng ứng dụng và bộ phụ thuộc Angular riêng. Tệp chạy đổi chỗ lấy Playwright về cùng bộ công cụ ở ứng dụng v22 và tìm tệp dịch bằng metadata của build vì các builder cũ có thể mã hóa ký tự Unicode.

```powershell
Copy-Item -LiteralPath "$repro/after" -Destination ./after -Recurse
Copy-Item -LiteralPath "$repro/legacy-runner.mjs" -Destination .
New-Item -ItemType Junction -Path ./after/after -Target (Resolve-Path ./candidate/after) | Out-Null
foreach ($n in 19,20,21) {
  $v = "v$n"
  npm --prefix "$core/versions/$v" ci --legacy-peer-deps
  npm --prefix "$core/versions/$v" run build
  New-Item -ItemType Directory -Path $v | Out-Null
  Push-Location $v
  node "$repro/after/filter-setup.mjs" after
  Copy-Item -LiteralPath "$core/versions/$v/package.json","$core/versions/$v/package-lock.json","$repro/$v/angular.json" -Destination after
  npm pack "$core/versions/$v/dist/sdcorejs-angular" --pack-destination after --ignore-scripts
  Push-Location after
  npm install --save-exact "./sdcorejs-angular-$n.2.15.tgz" --legacy-peer-deps --no-fund --no-audit
  node node_modules/@angular/cli/bin/ng.js build --configuration production --stats-json
  Pop-Location
  node ../legacy-runner.mjs
  foreach ($case in 'field-reference','field-early','field-empty') {
    node "$case.mjs" after $case
    if ($LASTEXITCODE -ne 0) { throw $case }
  }
  node "$repro/after/check-field.mjs"
  if ($LASTEXITCODE -ne 0) { throw "Tên ô $v" }
  Pop-Location
}
```

## Các trường dùng chung nhãn và test trong repo

Trong một thư mục riêng, dùng `extra/setup.mjs` thay cho `after/filter-setup.mjs` với gói v22 của PR. Giữ các bước build trên, rồi chạy `node "$repro/extra/kinds.mjs" after ui`. Bằng chứng dùng cùng thư mục phụ thuộc đã cài của ứng dụng v22.

Trong bản checkout của PR đã cài đủ bốn workspace, chạy lần lượt để dùng cổng Karma mặc định. Lần chạy trên máy kiểm thử dùng các cổng riêng 9519–9522 với tệp cấu hình của từng workspace. [Nhật ký lệnh](../results/local.json) ghi cả mã thoát và kết quả trước khi commit.

```powershell
Push-Location $core
foreach ($n in 19,20,21,22) {
  npm --prefix "versions/v$n" test -- sdcorejs-angular --watch=false --browsers=ChromeHeadlessCI --include=projects/sdcorejs-angular/components/table/src/table.component.mobile-filter-label.spec.ts --include=projects/sdcorejs-angular/components/table/src/table.component.mobile-filter.spec.ts --include=projects/sdcorejs-angular/testing/global-test-setup.spec.ts
}
Pop-Location
```

Để tái hiện 2 lỗi ở cấp component, dùng một checkout riêng ở [bản gốc](https://github.com/sdcorejs/sdcorejs-angular/commit/657c06000dffe839072198df5417b369e0d741f9) rồi chỉ chép tệp [spec có hai test mới](https://github.com/sdcorejs/sdcorejs-angular/blob/206fe1285a308fd3df7fd8761b442ed419ded236/versions/v19/projects/sdcorejs-angular/components/table/src/table.component.mobile-filter-label.spec.ts) vào đúng đường dẫn v19. Chạy lệnh test v19 ở trên với tệp `mobile-filter-label` và `global-test-setup`.

## Kiểm tra bổ sung sau review

Có thể kiểm tra lại dữ liệu đã lưu mà không cần cài ứng dụng. Dùng Node 24.22.1 từ thư mục gốc của bộ bằng chứng, nơi có cả `ui`, `repro` và `review`. Chạy `node review/check-samples.mjs` để kiểm lại 18 lần đo đối chiếu mỗi gói và 112 lần đọc đầu trên bốn gói của PR, bao gồm các bước đổi ngôn ngữ. Lệnh thêm một mẫu sai vào bản sao tạm trong thư mục riêng. Chỉ mẫu đó phải bị từ chối trong phép thử này. [Kết quả kiểm tra dữ liệu và mẫu mô phỏng](../review/sample-checks.json).

Để đo lại trong trình duyệt, chạy từ thư mục thử đã có các ứng dụng `baseline/after`, `candidate/after`, `v19/after`, `v20/after` và `v21/after`. Các lệnh ghi kết quả mới vào `output`.

```powershell
node review/independent.mjs
if ($LASTEXITCODE -ne 0) { throw 'Đo khi nhãn DOM đổi' }
foreach ($n in 19,20,21,22) {
  $app = if ($n -eq 22) { 'candidate/after' } else { "v$n/after" }
  node review/ac3.mjs $app "output/v$n" candidate/after
  if ($LASTEXITCODE -ne 0) { throw "Tương tác v$n" }
}
```

[Script của agent](../review/independent.mjs) đo lần đầu ngay sau khi `MutationObserver` báo nhãn đã đổi, không đợi `networkidle` và không đọc lại khi tên sai. Tệp `output/playwright/own/results.json` ghi cả 4 kịch bản npm và 16 kịch bản PR. Các lần đo npm nhằm ghi lại hiện tượng. Script chỉ buộc tên trong cây trợ năng phải khớp nhãn DOM trên các gói PR. [Script tương tác](../review/ac3.mjs) kiểm tra vòng đời bản nháp, từ nhập bằng bàn phím đến hủy, mở lại và áp dụng. Tham số cuối trỏ tới ứng dụng có Playwright.
