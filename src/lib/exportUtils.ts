import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

interface CounselingRecord {
  id: string;
  student_id: string;
  student_name: string;
  counseling_date: string;
  counseling_field: string;
  counseling_types: string[];
  counseling_content: string;
  created_at: string;
}

/**
 * 학생별 상담 기록을 엑셀 파일로 다운로드
 */
export function exportStudentRecords(
  studentId: string,
  studentName: string,
  records: CounselingRecord[]
) {
  const data = records.map((record, index) => ({
    '순번': index + 1,
    '상담일자': record.counseling_date,
    '상담분야': record.counseling_field,
    '상담유형': record.counseling_types.join(', '),
    '상담내용': record.counseling_content,
    '기록일시': new Date(record.created_at).toLocaleString('ko-KR'),
  }));

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '상담기록');

  // 컬럼 너비 설정
  ws['!cols'] = [
    { wch: 8 },  // 순번
    { wch: 12 }, // 상담일자
    { wch: 10 }, // 상담분야
    { wch: 20 }, // 상담유형
    { wch: 50 }, // 상담내용
    { wch: 20 }, // 기록일시
  ];

  const fileName = `${studentId}_${studentName}_상담기록_${new Date().toISOString().split('T')[0]}.xlsx`;
  XLSX.writeFile(wb, fileName);
}

/**
 * 전체 학생 상담 기록을 엑셀 파일로 다운로드
 */
export function exportAllRecords(records: CounselingRecord[]) {
  // 날짜순 정렬
  const sorted = [...records].sort((a, b) => a.student_id.localeCompare(b.student_id) || a.counseling_date.localeCompare(b.counseling_date));

  const data = sorted.map((record, index) => ({
    '순번': index + 1,
    '학번': record.student_id,
    '이름': record.student_name,
    '상담일자': record.counseling_date,
    '상담분야': record.counseling_field,
    '상담유형': record.counseling_types.join(', '),
    '상담내용': record.counseling_content,
    '기록일시': new Date(record.created_at).toLocaleString('ko-KR'),
  }));

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(data);
  ws['!cols'] = [
    { wch: 6 },  // 순번
    { wch: 10 }, // 학번
    { wch: 10 }, // 이름
    { wch: 12 }, // 상담일자
    { wch: 15 }, // 상담분야
    { wch: 20 }, // 상담유형
    { wch: 60 }, // 상담내용
    { wch: 20 }, // 기록일시
  ];
  XLSX.utils.book_append_sheet(wb, ws, '전체 상담기록');

  const fileName = `전체학생_상담기록_${new Date().toISOString().split('T')[0]}.xlsx`;
  XLSX.writeFile(wb, fileName);
}

/**
 * 전체 상담 기록을 CSV 파일로 다운로드
 */
export function exportAllRecordsCSV(records: CounselingRecord[]) {
  const BOM = '\uFEFF';
  const headers = ['학번', '이름', '상담일자', '상담분야', '상담유형', '상담내용', '기록일시'];
  const rows = records.map(r => [
    r.student_id,
    r.student_name,
    r.counseling_date,
    r.counseling_field,
    r.counseling_types.join(', '),
    `"${r.counseling_content.replace(/"/g, '""')}"`,
    new Date(r.created_at).toLocaleString('ko-KR'),
  ]);

  const csv = BOM + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  saveAs(blob, `전체학생_상담기록_${new Date().toISOString().split('T')[0]}.csv`);
}
