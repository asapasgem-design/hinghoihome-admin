/** โครงตารางตามหน้า /audit — ยังไม่ใส่ข้อมูล รอทีมปรับหน้าประวัติแล้วค่อยทำตาม */
export function PackageHistory() {
  const th = "px-3 py-3 font-medium first:pl-4";

  return (
    <section aria-labelledby="pkg-history-title" className="flex flex-col gap-3">
      <h2 id="pkg-history-title" className="text-[17px] font-semibold">ประวัติการแก้ไขแพ็กเกจ</h2>
      <div className="overflow-x-auto rounded-xl border border-line bg-surface">
        <table className="w-full min-w-180 table-fixed text-sm">
          <thead className="bg-page text-left text-[13px] text-muted-strong">
            <tr>
              <th scope="col" className={`${th} w-[15%]`}>วันที่ / เวลา</th>
              <th scope="col" className={`${th} w-[12%]`}>ผู้กระทำ</th>
              <th scope="col" className={`${th} w-[18%]`}>การกระทำ</th>
              <th scope="col" className={`${th} w-[33%]`}>ก่อน → หลัง</th>
              <th scope="col" className={`${th} w-[22%]`}>เหตุผล</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-line-soft">
              <td colSpan={5} className="px-4 py-8 text-center text-muted-strong">ยังไม่มีข้อมูล</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
