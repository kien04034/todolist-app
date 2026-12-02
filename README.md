# TodoList — chạy trên máy cá nhân

## Yêu cầu
- Node.js 20 trở lên
- npm (đi kèm Node.js)

## Cài đặt và chạy
Mở Terminal/PowerShell tại thư mục này, sau đó chạy:

```bash
npm install
npm run dev
```

Mở địa chỉ localhost mà Vite hiện ra trong terminal (thường là http://localhost:5173).

## Dùng MockAPI
Ứng dụng mặc định lưu dữ liệu trong localStorage của trình duyệt. Để dùng MockAPI, tạo resource tên `tasks`, mở nút trạng thái lưu trữ trong giao diện, dán URL resource HTTPS (ví dụ `https://<project>.mockapi.io/api/v1/tasks`) rồi chọn **Kết nối & đồng bộ**. Resource sử dụng các trường `title`, `completed`, và `position`.

## Công nghệ
React, Vite, Tailwind CSS, Pub/Sub pattern, SortableJS và lucide-react.
