# Hinghoihome Admin (Next.js + TypeScript)

หน้าหลังบ้าน **Admin HHH** ของ Hinghoihome สร้างจากงานดีไซน์ “Hinghoihome — Package (ลูกค้า + Admin HHH)”
หน้าตาและการทำงานตามดีไซน์ล่าสุด ใช้ข้อมูลตัวอย่าง ยังไม่ได้ต่อ API จริง

- Next.js 16 (App Router) · React 19 · TypeScript (strict)
- ฟอนต์ Anuphan เก็บไว้ในโปรเจกต์ (`public/fonts`) ไม่ต้องโหลดจาก Google Fonts
- ไม่มี UI library หรือ CSS framework เพิ่มเติม

## หน้าที่มีในโปรเจกต์

| เส้นทาง | หน้า |
| --- | --- |
| `/` | ภาพรวม (B1) |
| `/audit` | ประวัติการแก้ไข (B7): ตัวกรอง, ปฏิทินเลือกช่วงวัน/เดือน/ปี, Export |
| `/audit/report` | ตัวอย่างรายงานก่อนพิมพ์ (B7.1), A4 แนวนอน |
| `/login` | เข้าสู่ระบบ (B0): หน้าที่มาถึงหลังกด “ออกจากระบบ” |
| `/not-included/[page]` | หน้าแจ้งว่าหน้านั้นไม่ได้รวมในโปรเจกต์นี้ |

ทุกหน้า Admin มี Side bar (บนมือถือเป็นปุ่ม ☰) และแถบบนขวา (เปลี่ยนภาษา · การแจ้งเตือน · บัญชีผู้ใช้)

## ติดตั้งและเปิดดู

ต้องมี **Node.js 20.9 ขึ้นไป**

```bash
npm install
npm run dev
```

เปิด http://localhost:3000

คำสั่งอื่น ๆ

```bash
npm run build       # build สำหรับใช้งานจริง
npm run start       # เปิดเว็บที่ build แล้ว
npm run typecheck   # ตรวจ TypeScript
```

## นำขึ้น GitHub (แทนที่โปรเจกต์ React เดิม)

ถ้าจะใช้ repo เดิม ให้ลบไฟล์เก่าออกก่อน (ยกเว้นโฟลเดอร์ `.git`) แล้วคัดลอกไฟล์ทั้งหมดในโฟลเดอร์นี้ไปวางแทน จากนั้น

```bash
git add -A
git commit -m "ย้ายเป็น Next.js + TypeScript"
git push
```

ถ้าเป็น repo ใหม่

```bash
git init
git add .
git commit -m "Hinghoihome Admin: Next.js + TypeScript"
git branch -M main
git remote add origin https://github.com/<ชื่อบัญชี>/<ชื่อ-repo>.git
git push -u origin main
```

`.gitignore` กันไม่ให้ `node_modules`, `.next`, ไฟล์ build และไฟล์ `.env*` ขึ้น GitHub แล้ว

ถ้าจะ deploy บน Vercel ให้ import repo นี้ได้เลย ไม่ต้องตั้งค่าเพิ่ม

## โครงสร้าง

```
public/
  fonts/                 ฟอนต์ Anuphan (.woff2) + OFL.txt
  hinghoihome-logo.svg
  empty-state.png        ภาพ empty state ของหน้าประวัติการแก้ไข
src/
  app/
    layout.tsx           html lang="th", metadata
    globals.css          @font-face, สไตล์พื้นฐาน, responsive, print
    page.tsx             ภาพรวม
    audit/page.tsx       ประวัติการแก้ไข
    audit/report/page.tsx
    login/page.tsx
    not-included/[page]/page.tsx
  components/
    AdminLayout.tsx      โครงหน้า: Side bar + แถบบน + เนื้อหา
    Sidebar.tsx
    Topbar.tsx           ภาษา · แจ้งเตือน · บัญชีผู้ใช้ (เปลี่ยนรหัสผ่าน / ออกจากระบบ)
  data/
    dashboard.ts         ข้อมูลตัวอย่างหน้าภาพรวม
    audit.ts             ข้อมูลตัวอย่าง + ฟังก์ชันกรองของประวัติการแก้ไข
  lib/
    sx.ts                แปลงสตริง CSS เป็น style object (คงสไตล์ให้ตรงดีไซน์)
    thaiDate.ts          จัดรูปแบบวันที่ไทย (พ.ศ.)
```

ถ้าจะต่อ API จริง ให้แทนที่ข้อมูลใน `src/data/*` และดูจุดที่เขียนคอมเมนต์ `ต่อ API จริง` ใน `Topbar.tsx` และ `login/page.tsx`

## สิ่งที่ไม่ได้รวม หรือยังต่างจากของจริง

- **หน้าอื่นไม่ได้รวม** ได้แก่ บัญชีลูกค้า, รายละเอียดลูกค้า, คำขอติดต่อ, จัดการแพ็กเกจ, รายได้ และหน้าฝั่งลูกค้า (A1–A6) ลิงก์ไปหน้าเหล่านี้จะเปิดหน้า “ไม่ได้รวมในโปรเจกต์นี้”
- **“ดาวน์โหลด Excel (.xlsx)”** ตอนนี้ดาวน์โหลดเป็น `.csv` (UTF-8 + BOM) ซึ่งเปิดใน Excel ได้และภาษาไทยถูกต้อง ถ้าต้องการไฟล์ `.xlsx` จริงให้เพิ่มไลบรารี เช่น `exceljs`
- **PDF** ใช้การพิมพ์ของเบราว์เซอร์ (`window.print()` → “บันทึกเป็น PDF”)
- **เข้าสู่ระบบ / ออกจากระบบ / เปลี่ยนรหัสผ่าน** เป็นแบบจำลอง ยังไม่ได้ตรวจรหัสผ่านจริง และยังไม่มีการกันไม่ให้เข้าหน้า Admin โดยไม่ล็อกอิน
- **ปุ่มเปลี่ยนภาษา** เปลี่ยนแค่ป้าย TH/EN ยังไม่ได้แปลข้อความ
- “ลืมรหัสผ่าน?” ยังไม่มีหน้า
- เวลา “พิมพ์เมื่อ” ในรายงานใช้เวลาจริงของเครื่อง ส่วนข้อมูลอื่นเป็นข้อมูลตัวอย่าง ณ 12 พ.ย. 2569

## ลิขสิทธิ์

- ฟอนต์ Anuphan ใช้สัญญาอนุญาต SIL Open Font License 1.1 (`public/fonts/OFL.txt`)
- โลโก้ Hinghoihome เป็นของ PEA EasyD (การไฟฟ้าส่วนภูมิภาค) ใช้ภายในโปรเจกต์นี้เท่านั้น
