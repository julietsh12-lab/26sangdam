import * as XLSX from 'xlsx';

export interface StudentRecord {
  studentId: string;
  studentName: string;
  combined: string; // "학번 이름" 형식
  photoUrl?: string; // PDF 사진 URL
}

/**
 * 엑셀 또는 CSV 파일에서 학생 명렬표를 파싱합니다.
 * 두 가지 형식 지원:
 * 1. "학번", "이름" 컬럼
 * 2. "학년", "반", "번호", "성명" 컬럼 (학번 자동 생성)
 * @param file 업로드된 파일
 * @returns 학생 정보 배열
 */
export async function parseStudentList(file: File): Promise<StudentRecord[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        
        // 첫 번째 시트 읽기
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        
        // JSON으로 변환
        const jsonData = XLSX.utils.sheet_to_json(worksheet);
        
        // 첫 번째 행으로 컬럼 형식 확인
        const firstRow = jsonData[0] as any;
        const hasGradeFormat = firstRow && ('학년' in firstRow || '반' in firstRow || '번호' in firstRow);
        
        // 학생 정보 추출
        const students: StudentRecord[] = jsonData
          .map((row: any) => {
            let studentId: string;
            let studentName: string;
            
            if (hasGradeFormat) {
              // "학년", "반", "번호", "성명" 형식
              const grade = String(row['학년'] || '').trim();
              const classNum = String(row['반'] || '').trim();
              const number = String(row['번호'] || '').trim().padStart(2, '0');
              studentName = String(row['성명'] || '').trim();
              
              // 학번 생성: 3학년 1반 5번 → 30105
              studentId = `${grade}${classNum.padStart(2, '0')}${number}`;
            } else {
              // "학번", "이름" 형식
              studentId = String(row['학번'] || '').trim();
              studentName = String(row['이름'] || '').trim();
            }
            
            if (studentId && studentName) {
              return {
                studentId,
                studentName,
                combined: `${studentId} ${studentName}`,
              };
            }
            return null;
          })
          .filter((student): student is StudentRecord => student !== null);

        resolve(students);
      } catch (error) {
        reject(new Error('파일 파싱 중 오류가 발생했습니다. "학번/이름" 또는 "학년/반/번호/성명" 컬럼이 있는지 확인해주세요.'));
      }
    };

    reader.onerror = () => {
      reject(new Error('파일을 읽는 중 오류가 발생했습니다.'));
    };

    reader.readAsBinaryString(file);
  });
}
