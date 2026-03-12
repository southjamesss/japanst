# Japanst Starter

Starter template ที่ตั้งค่าไว้แล้วสำหรับ:

- React 18
- Vite 5
- Tailwind CSS 3
- ESLint

## คำสั่งใช้งาน

```bash
npm install
npm run dev
npm run api
```

หลังแก้ `.env` ให้ restart `npm run dev` ใหม่ทุกครั้ง

## คำสั่งเสริม

```bash
npm run build
npm run lint
npm run preview
```

## Frontend Env

Vite จะอ่านค่าจาก `.env` ที่ root project โดยตัวแปรต้องขึ้นต้นด้วย `VITE_`

ไฟล์ตัวอย่าง:

```env
VITE_API_URL=http://localhost:3000
VITE_UPLOAD_URL=http://localhost:3000/uploads
VITE_APP_NAME=Japanst System
```

helper ที่เพิ่มไว้:

- `src/lib/api.js` สำหรับ `API_URL`, `UPLOAD_URL`, `APP_NAME`
- `src/lib/fileAttachmentsApi.js` สำหรับเรียก `file-attachments` CRUD และ `POST /upload`

## File Attachments API

- Base URL: `http://localhost:3000`
- `GET /file-attachments`
- `GET /file-attachments/:id`
- `POST /file-attachments`
- `PUT /file-attachments/:id`
- `DELETE /file-attachments/:id`
- `POST /upload`
- `POST /file-attachments/upload`

ไฟล์จริงจะถูกเก็บไว้ใน `uploads/` และ metadata จะถูกเก็บใน `server/data/file-attachments.json`

## จุดเริ่มแก้โค้ด

- `src/App.jsx` สำหรับหน้าเริ่มต้น
- `src/index.css` สำหรับ global styles และ Tailwind layers
- `tailwind.config.js` สำหรับ theme และ content paths

## Login Flow

- ใช้ mock login ฝั่ง FE ภายในแอป
- login สำเร็จแล้วจะไปที่ `/home`
