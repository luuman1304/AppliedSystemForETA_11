# Demo điều phối trong ca giao hàng

Phục vụ thư mục này qua HTTP trên máy local.

```sh
python3 -m http.server 5174 --bind 127.0.0.1 --directory dispatch-business-demo
```

Mở http://127.0.0.1:5174/. Demo RouteGuard sử dụng cổng 5173.

Chọn ca, xem đơn chờ và cảnh báo, đổi nguồn ETA sang dự phòng nếu muốn, chọn điểm ghé tiếp theo rồi bấm **Xác nhận và mô phỏng giao xong**. Đồng hồ tiến theo ETA đang hiển thị của đơn đã chọn. Demo bỏ đơn đã giao, trừ thời gian đã trôi qua khỏi ETA của các đơn còn lại và cập nhật cảnh báo trễ. Nút **Đặt lại ca** đưa đồng hồ và danh sách về trạng thái ban đầu.

Ba ca được lấy từ hai tệp `test.parquet` và `test_predictions.parquet` của thực nghiệm ETA v3. Mã đơn được thay bằng nhãn minh họa. Hạn giao được giả lập. Thứ tự điểm được xếp theo ETA. Dữ liệu dùng để chạy demo đã có sẵn trong `scenarios.json`. Để tái tạo tệp này, đặt thư mục demo cạnh thư mục `eta_route_optimization` trong workspace nghiên cứu có đủ hai tệp Parquet, rồi chạy `export_scenarios.py` bằng môi trường Python nghiên cứu.
