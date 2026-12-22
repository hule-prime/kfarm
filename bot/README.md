# KFarm

Chạy trong thư mục này với Node 22.13 trở lên và zip. Dùng `npm ci`, `npm test`, `npm run demo`. Mở hai cửa sổ http://127.0.0.1:8010/?group=vuon&user=An và http://127.0.0.1:8010/?group=vuon&user=Binh để thử. Đổi group để tạo vườn riêng. Demo chỉ nghe trên loopback và cho phép chọn danh tính qua URL. Không đưa demo ra Internet.

## Bot Zeplao

Tạo bot mới ở [trang bot](https://kuku.vn/bot). Lưu token riêng vào tệp .env cục bộ với quyền 600.

```
KFARM_USERNAME=yourfarmbot
ZEPLAO_BOT_TOKEN=...
```

- `npm run bundle` kiểm tra dung lượng và tạo data/kfarm.zip.
- `npm run upload` kiểm tra đúng tên bot và tải widget lên. Zeplao tự cấp zeplao.js. Không đóng gói preview.js, dữ liệu hay token.
- `npm start` chạy một tiến trình long polling. Thêm bot vào nhóm và dùng /farm. Trò chuyện trực tiếp với bot tạo vườn riêng. Một phiên cho mỗi conversationId. Dùng userId do Zeplao xác nhận. Đồng bộ bằng widget_action và pushState gửi riêng từng người. Chạm bãi cỏ để di chuyển.
- Giữ thư mục data trên ổ lưu bền vững. Sao lưu SQLite bằng công cụ backup SQLite. File kfarm.sqlite tách khỏi demo.sqlite. Không dùng chung KFARM_DB cho hai chế độ. Không chạy nhiều tiến trình polling cho cùng bot.

Vườn bắt đầu với 5.000 xu. Mỗi ô thu hoạch tự bán theo sản lượng và giá trong catalog.js, cộng XP và xu cho vườn, cộng 1 kim cương cho người thu. Kim cương, nhà, xe và trang phục đi theo userId xuyên nhóm. Cây tính giờ phía máy chủ. Mọi thay đổi nông trại kiểm tra phiên bản và lưu trong một giao dịch. Thao tác trên dữ liệu cũ cần thực hiện lại sau khi đồng bộ.

Widget dùng 10 giống cây, 5 vật nuôi và 10 loại cá. JS và CSS của widget được tách riêng khỏi bản chơi đơn. Bản đồ đã dựng sẵn để tránh đọc pixel trong iframe sandbox.
