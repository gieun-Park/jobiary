import type {
  AnswerLibraryItem,
  ApplicationStatus,
  BackupData,
  CompanyEssay,
  DeadlineType,
  EssayQuestion,
  Job,
  JobSchedule,
  ScheduleType,
} from "../types";

const BACKUP_VERSION = 1;
const STORAGE_KEYS = [
  "jobiary-jobs",
  "jobiary-answer-library",
  "jobiary-company-essays",
] as const;

const applicationStatuses: readonly ApplicationStatus[] = [
  "관심", "작성 중", "지원 완료", "서류 합격",
  "서류 탈락", "면접 진행", "최종 합격", "불합격",
];
const deadlineTypes: readonly DeadlineType[] = [
  "날짜 지정", "상시채용", "채용 시 마감",
];
const scheduleTypes: readonly ScheduleType[] = ["서류 발표", "면접", "기타"];

type Data = Pick<BackupData, "jobs" | "answerLibrary" | "companyEssays">;
type BackupStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isOneOf<T extends string>(
  value: unknown,
  options: readonly T[],
): value is T {
  return typeof value === "string" && options.some((option) => option === value);
}

function isDate(value: unknown): boolean {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isTimestamp(value: unknown): value is string {
  if (typeof value !== "string") return false;
  // 기존 데이터는 날짜 또는 ISO 형식의 생성 시각을 사용함
  if (isDate(value)) return true;
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/.test(value)
    && isDate(value.slice(0, 10))
    && !Number.isNaN(Date.parse(value));
}

function isSafeUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  if (!value.trim()) return true;
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function hasUniqueIds(items: readonly { id: string }[]): boolean {
  return new Set(items.map((item) => item.id)).size === items.length;
}

function isJobSchedule(value: unknown): value is JobSchedule {
  return isRecord(value)
    && isNonEmptyString(value.id)
    && isOneOf(value.type, scheduleTypes)
    && isDate(value.date)
    && typeof value.memo === "string";
}

function isJob(value: unknown): value is Job {
  return isRecord(value)
    && isNonEmptyString(value.id)
    && isNonEmptyString(value.company)
    && isNonEmptyString(value.position)
    && isSafeUrl(value.url)
    // 날짜 미정인 기존 공고도 복원할 수 있도록 빈 날짜 허용
    && (value.deadline === "" || isDate(value.deadline))
    && isOneOf(value.deadlineType, deadlineTypes)
    && isOneOf(value.status, applicationStatuses)
    && typeof value.memo === "string"
    && isTimestamp(value.createdAt)
    && Array.isArray(value.schedules)
    && value.schedules.every(isJobSchedule)
    && hasUniqueIds(value.schedules);
}

function isAnswer(value: unknown): value is AnswerLibraryItem {
  return isRecord(value)
    && isNonEmptyString(value.id)
    && isNonEmptyString(value.title)
    && typeof value.category === "string"
    && isNonEmptyString(value.content)
    && isTimestamp(value.createdAt);
}

function isQuestion(value: unknown): value is EssayQuestion {
  return isRecord(value)
    && isNonEmptyString(value.id)
    && isNonEmptyString(value.question)
    && typeof value.answer === "string"
    && (value.linkedAnswerId === null || isNonEmptyString(value.linkedAnswerId));
}

function isCompanyEssay(value: unknown): value is CompanyEssay {
  return isRecord(value)
    && isNonEmptyString(value.id)
    && isNonEmptyString(value.jobId)
    && isTimestamp(value.createdAt)
    && Array.isArray(value.questions)
    && value.questions.every(isQuestion)
    && hasUniqueIds(value.questions);
}

// JSON 내용과 데이터 간 연결 관계를 검증한 뒤에만 복원 허용
export function parseBackup(text: string): BackupData {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error("올바른 JSON 파일이 아닙니다.");
  }

  if (!isRecord(value)) {
    throw new Error("Jobiary 백업 파일 형식이 아닙니다.");
  }
  if (value.version !== BACKUP_VERSION) {
    throw new Error("지원하지 않는 백업 버전입니다.");
  }
  if (!isTimestamp(value.exportedAt)) {
    throw new Error("백업 생성 일시가 올바르지 않습니다.");
  }
  if (!Array.isArray(value.jobs) || !value.jobs.every(isJob)) {
    throw new Error("채용공고 또는 일정 데이터 형식이 올바르지 않습니다.");
  }
  if (!Array.isArray(value.answerLibrary) || !value.answerLibrary.every(isAnswer)) {
    throw new Error("답변 보관함 데이터 형식이 올바르지 않습니다.");
  }
  if (!Array.isArray(value.companyEssays) || !value.companyEssays.every(isCompanyEssay)) {
    throw new Error("기업별 자기소개서 데이터 형식이 올바르지 않습니다.");
  }

  const jobs: Job[] = value.jobs;
  const answerLibrary: AnswerLibraryItem[] = value.answerLibrary;
  const companyEssays: CompanyEssay[] = value.companyEssays;

  if (!hasUniqueIds(jobs) || !hasUniqueIds(answerLibrary) || !hasUniqueIds(companyEssays)
    || !hasUniqueIds(companyEssays.flatMap((essay) => essay.questions))) {
    throw new Error("백업 데이터에 중복된 ID가 있습니다.");
  }

  const jobIds = new Set(jobs.map((job) => job.id));
  const answerIds = new Set(answerLibrary.map((answer) => answer.id));
  const essayJobIds = new Set<string>();

  for (const essay of companyEssays) {
    if (!jobIds.has(essay.jobId) || essayJobIds.has(essay.jobId)) {
      throw new Error("자기소개서와 채용공고의 연결 관계가 올바르지 않습니다.");
    }
    essayJobIds.add(essay.jobId);

    for (const question of essay.questions) {
      if (question.linkedAnswerId !== null && !answerIds.has(question.linkedAnswerId)) {
        throw new Error("자기소개서와 답변 보관함의 연결 관계가 올바르지 않습니다.");
      }
    }
  }

  return {
    version: BACKUP_VERSION,
    exportedAt: value.exportedAt,
    jobs,
    answerLibrary,
    companyEssays,
  };
}

export function createBackup(data: Data): BackupData {
  return {
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    jobs: data.jobs,
    answerLibrary: data.answerLibrary,
    companyEssays: data.companyEssays,
  };
}

// 현재 저장된 데이터로 백업 파일을 생성하고 다운로드 요청
export function downloadBackup(data: Data): void {
  const backup = createBackup(data);
  const json = JSON.stringify(backup, null, 2);
  const blob = new Blob([json], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `jobiary-backup-${backup.exportedAt.replace(/[:.]/g, "-")}.json`;

  try {
    document.body.appendChild(link);
    link.click();
  } finally {
    link.remove();
    // 다운로드가 시작되기 전에 URL이 해제되지 않도록 지연
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

// 기존 저장값을 보관하고 세 데이터 묶음을 함께 복원하는 저장 처리
export function saveRestoredData(backup: BackupData, storage: BackupStorage): void {
  // 모든 값을 미리 검증·직렬화하여 실패 시 저장소에 접근하지 않음
  const verified = parseBackup(JSON.stringify(backup));
  const values = {
    "jobiary-jobs": JSON.stringify(verified.jobs),
    "jobiary-answer-library": JSON.stringify(verified.answerLibrary),
    "jobiary-company-essays": JSON.stringify(verified.companyEssays),
  };
  const entries = STORAGE_KEYS.map((key) => ({
    key,
    value: values[key],
    previous: storage.getItem(key),
  }));
  const written: typeof entries = [];

  try {
    for (const entry of entries) {
      storage.setItem(entry.key, entry.value);
      written.push(entry);
    }
  } catch {
    // 중간 저장 실패 시 이미 변경한 항목을 역순으로 되돌림
    let rollbackFailed = false;
    for (const entry of written.reverse()) {
      try {
        if (entry.previous === null) storage.removeItem(entry.key);
        else storage.setItem(entry.key, entry.previous);
      } catch {
        rollbackFailed = true;
      }
    }

    if (rollbackFailed) {
      throw new Error("저장소 오류로 일부 데이터를 되돌리지 못했습니다. 현재 화면을 닫기 전에 데이터를 백업해 주세요.");
    }
    throw new Error("백업을 저장하지 못했습니다. 기존 데이터는 유지되었습니다. 브라우저 저장공간과 설정을 확인해 주세요.");
  }
}
