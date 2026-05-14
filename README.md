# Compress Images → WebP

CLI tool để compress ảnh từ nhiều định dạng khác nhau sang **WebP** với chất lượng tốt.

## Các định dạng hỗ trợ

- JPG / JPEG
- PNG
- GIF (bao gồm animated GIF)
- BMP
- TIFF / TIF
- AVIF
- HEIF / HEIC
- SVG

## Cài đặt

```bash
npm install
```

## Sử dụng

### Cơ bản

Đặt ảnh vào thư mục `./input`, sau đó chạy:

```bash
npm run compress
```

Ảnh đã compress sẽ được lưu vào thư mục `./output`.

### Tùy chỉnh thư mục

```bash
node index.js ./my-images -o ./compressed
```

### Tùy chọn

| Option | Mô tả | Mặc định |
|---|---|---|
| `-o, --output <dir>` | Thư mục output | `./output` |
| `-q, --quality <number>` | Chất lượng WebP (1-100) | `80` |
| `-e, --effort <number>` | Mức độ nén (0-6, cao hơn = chậm hơn nhưng nhỏ hơn) | `4` |
| `--lossless` | Nén không mất dữ liệu | `false` |
| `--resize <WxH>` | Resize ảnh (VD: `1920x1080`, `800x`) | - |
| `--keep-structure` | Giữ nguyên cấu trúc thư mục | `false` |
| `--overwrite` | Ghi đè file đã tồn tại | `false` |
| `--extensions <exts>` | Danh sách extension cần xử lý | `jpg,jpeg,png,...` |

### Ví dụ

```bash
# Compress với chất lượng 90
node index.js ./input -q 90

# Compress lossless (không mất dữ liệu)
node index.js ./input --lossless

# Resize ảnh về chiều rộng tối đa 1920px
node index.js ./input --resize 1920x

# Giữ nguyên cấu trúc thư mục con
node index.js ./input --keep-structure

# Chỉ compress PNG và JPG
node index.js ./input --extensions png,jpg,jpeg
```

## Về chất lượng

- **Quality 80** (mặc định): Cân bằng tốt giữa chất lượng và kích thước file. Phù hợp cho web.
- **Quality 90-95**: Chất lượng cao, gần như không phân biệt được với ảnh gốc.
- **Quality 100**: Chất lượng tối đa (lossy).
- **Lossless**: Không mất dữ liệu nhưng file sẽ lớn hơn.
