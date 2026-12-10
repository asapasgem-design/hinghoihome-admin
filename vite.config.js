import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' ทำให้ไฟล์ใน dist/ เปิดได้ทั้งบนโดเมนหลักและในโฟลเดอร์ย่อย (เช่น GitHub Pages)
export default defineConfig({
  plugins: [react()],
  base: './',
});
