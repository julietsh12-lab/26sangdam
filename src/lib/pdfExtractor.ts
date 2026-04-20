import * as pdfjsLib from 'pdfjs-dist';

// Configure worker using bundled version
if (typeof window !== 'undefined' && 'Worker' in window) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).toString();
}

export interface ExtractedPage {
  pageNumber: number;
  imageBlob: Blob;
}

/**
 * PDF 파일에서 모든 페이지를 이미지로 추출합니다.
 * @param file PDF 파일
 * @returns 추출된 페이지 이미지 배열
 */
export async function extractPagesFromPDF(file: File): Promise<ExtractedPage[]> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  
  const pages: ExtractedPage[] = [];
  
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    
    // 고해상도로 페이지 렌더링 (3배 스케일)
    const viewport = page.getViewport({ scale: 3.0 });
    
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    
    if (!context) {
      throw new Error('Canvas context를 생성할 수 없습니다.');
    }
    
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    
    await page.render({
      canvasContext: context,
      viewport: viewport,
    } as any).promise;
    
    // Canvas를 Blob으로 변환
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error('Blob 생성 실패'));
          }
        },
        'image/jpeg',
        0.95
      );
    });
    
    pages.push({
      pageNumber: pageNum,
      imageBlob: blob,
    });
  }
  
  return pages;
}

/**
 * 한 페이지에 여러 학생 사진이 격자로 있는 경우, 개별 사진으로 분리합니다.
 * @param imageBlob 전체 페이지 이미지
 * @param rows 행 개수 (기본값: 3)
 * @param cols 열 개수 (기본값: 8)
 * @returns 분리된 개별 사진 배열
 */
export async function splitGridImage(
  imageBlob: Blob,
  rows: number = 3,
  cols: number = 8
): Promise<Blob[]> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(imageBlob);
    
    img.onload = async () => {
      try {
        const individualPhotos: Blob[] = [];
        
        const cellWidth = img.width / cols;
        const cellHeight = img.height / rows;
        
        // 각 셀을 순서대로 추출 (좌->우, 위->아래)
        for (let row = 0; row < rows; row++) {
          for (let col = 0; col < cols; col++) {
            const canvas = document.createElement('canvas');
            canvas.width = cellWidth;
            canvas.height = cellHeight;
            
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              reject(new Error('Canvas context 생성 실패'));
              return;
            }
            
            // 해당 셀 영역만 잘라내기
            ctx.drawImage(
              img,
              col * cellWidth,
              row * cellHeight,
              cellWidth,
              cellHeight,
              0,
              0,
              cellWidth,
              cellHeight
            );
            
            // Canvas를 Blob으로 변환
            const blob = await new Promise<Blob>((resolveBlob, rejectBlob) => {
              canvas.toBlob(
                (blob) => {
                  if (blob) {
                    resolveBlob(blob);
                  } else {
                    rejectBlob(new Error('Blob 생성 실패'));
                  }
                },
                'image/jpeg',
                0.95
              );
            });
            
            individualPhotos.push(blob);
          }
        }
        
        URL.revokeObjectURL(url);
        resolve(individualPhotos);
      } catch (error) {
        URL.revokeObjectURL(url);
        reject(error);
      }
    };
    
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('이미지 로드 실패'));
    };
    
    img.src = url;
  });
}

/**
 * 파일명에서 학년과 반 정보를 추출합니다.
 * @param filename 파일명 (예: "3학년1반.pdf", "3-1.pdf")
 * @returns {grade: number, class: number} 또는 null
 */
export function extractGradeAndClass(filename: string): { grade: number; classNum: number } | null {
  // 확장자 제거
  const nameWithoutExt = filename.replace(/\.(pdf|jpg|jpeg|png)$/i, '');
  
  // 패턴 1: "3학년1반" 형식
  let match = nameWithoutExt.match(/(\d+)학년(\d+)반/);
  if (match) {
    return { grade: parseInt(match[1]), classNum: parseInt(match[2]) };
  }
  
  // 패턴 2: "3-1" 또는 "3_1" 형식
  match = nameWithoutExt.match(/(\d+)[-_](\d+)/);
  if (match) {
    return { grade: parseInt(match[1]), classNum: parseInt(match[2]) };
  }
  
  return null;
}
