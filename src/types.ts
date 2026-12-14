export type ApplicationStatus =
  | "관심"
  | "작성 중"
  | "지원 완료"
  | "서류 합격"
  | "서류 탈락"
  | "면접 진행"
  | "최종 합격"
  | "불합격";

export type DeadlineType =
  | "날짜 지정"
  | "상시채용"
  | "채용 시 마감";

export type ScheduleType =
  | "서류 발표"
  | "면접"
  | "기타";

export interface JobSchedule {
  id: string;
  type: ScheduleType;
  date: string;
  memo: string;
}

export interface Job {
  id: string;
  company: string;
  position: string;
  url: string;
  deadline: string;
  deadlineType: DeadlineType;
  status: ApplicationStatus;
  memo: string;
  schedules: JobSchedule[];
  createdAt: string;
}

// 답변 보관함에 저장하는 재사용 답변
export interface AnswerLibraryItem {
  id: string;
  title: string;
  category: string;
  content: string;
  createdAt: string;
}

// 기업별 자기소개서 문항
export interface EssayQuestion {
  id: string;
  question: string;
  answer: string;
  linkedAnswerId: string | null;
}

// 채용공고와 연결되는 기업별 자기소개서
export interface CompanyEssay {
  id: string;
  jobId: string;
  questions: EssayQuestion[];
  createdAt: string;
}

// 백업 파일에 포함되는 공통 데이터 및 버전 정보
export interface BackupData {
  version: 1;
  exportedAt: string;
  jobs: Job[];
  answerLibrary: AnswerLibraryItem[];
  companyEssays: CompanyEssay[];
}
