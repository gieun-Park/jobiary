import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import type { AnswerLibraryItem, BackupData, CompanyEssay, Job } from "../types";
import { downloadBackup, parseBackup } from "../utils/backup";
import "./DataManagement.css";

interface DataManagementProps {
  jobs: Job[];
  answerLibrary: AnswerLibraryItem[];
  companyEssays: CompanyEssay[];
  onRestore: (backup: BackupData) => void;
}

interface Feedback {
  type: "success" | "error" | "info";
  text: string;
}

function getCounts(data: Pick<BackupData, "jobs" | "answerLibrary" | "companyEssays">) {
  return [
    { label: "채용공고", count: data.jobs.length },
    { label: "등록 일정", count: data.jobs.reduce((sum, job) => sum + job.schedules.length, 0) },
    { label: "보관 답변", count: data.answerLibrary.length },
    { label: "기업별 자기소개서", count: data.companyEssays.length },
    { label: "자기소개서 문항", count: data.companyEssays.reduce((sum, essay) => sum + essay.questions.length, 0) },
  ];
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

// 데이터 백업 및 복원 화면
export default function DataManagement({
  jobs,
  answerLibrary,
  companyEssays,
  onRestore,
}: DataManagementProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [selectedBackup, setSelectedBackup] = useState<BackupData | null>(null);
  const [fileName, setFileName] = useState("");
  const [isReading, setIsReading] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [backupFeedback, setBackupFeedback] = useState<Feedback | null>(null);

  const currentData = { jobs, answerLibrary, companyEssays };

  function handleDownload() {
    try {
      downloadBackup(currentData);
      setBackupFeedback({
        type: "success",
        text: "백업 다운로드를 시작했습니다. 다운로드 폴더를 확인해 주세요.",
      });
    } catch {
      setBackupFeedback({ type: "error", text: "백업 파일을 만들지 못했습니다." });
    }
  }

  // 파일 선택 단계에서는 검사 및 미리보기만 수행하고 현재 데이터는 유지
  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setSelectedBackup(null);
    setFileName("");
    setFeedback(null);
    setIsReading(true);

    try {
      const backup = parseBackup(await file.text());
      setSelectedBackup(backup);
      setFileName(file.name);
      setFeedback({ type: "info", text: "백업 파일 검증이 완료되었습니다. 복원할 내용을 확인해 주세요." });
    } catch (error) {
      setFeedback({
        type: "error",
        text: getErrorMessage(error, "백업 파일을 읽지 못했습니다."),
      });
    } finally {
      setIsReading(false);
    }
  }

  function handleRestore() {
    if (!selectedBackup) return;

    const confirmed = window.confirm(
      "현재 채용공고, 일정 및 자기소개서 데이터가 백업 파일의 데이터로 모두 교체됩니다.\n기존 데이터와 저장하지 않은 공고 입력 내용은 사라질 수 있습니다.\n복원하시겠습니까?",
    );
    if (!confirmed) {
      setFeedback({ type: "info", text: "복원을 취소했습니다. 현재 데이터는 변경되지 않았습니다." });
      return;
    }

    try {
      onRestore(selectedBackup);
      setSelectedBackup(null);
      setFileName("");
      setFeedback({ type: "success", text: "데이터 복원이 완료되었습니다." });
    } catch (error) {
      setFeedback({
        type: "error",
        text: getErrorMessage(error, "데이터를 복원하지 못했습니다."),
      });
    }
  }

  return (
    <section className="data-management">
      <header className="page-header">
        <h1>데이터 관리</h1>
        <p>취업 준비 기록을 백업하거나 다른 브라우저에서 복원하세요.</p>
      </header>

      <div className="data-management-body">
        <section className="data-management-section">
          <h2>현재 저장된 데이터</h2>
          <dl className="data-counts">
            {getCounts(currentData).map(({ label, count }) => (
              <div className="data-count-item" key={label}>
                <dt>{label}</dt>
                <dd>{count}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="data-management-section">
          <h2>데이터 백업</h2>
          <p>채용공고, 일정, 메모, 답변 보관함 및 기업별 자기소개서를 하나의 JSON 파일로 저장합니다.</p>
          <p className="data-management-note">백업 파일에는 자기소개서 등 개인적인 기록이 포함되므로 외부에 공유하지 않도록 주의하세요.</p>
          <button className="primary-button data-management-button" type="button" onClick={handleDownload}>
            백업 다운로드
          </button>
          {backupFeedback && (
            <p className={`data-feedback ${backupFeedback.type}`} role="status">{backupFeedback.text}</p>
          )}
        </section>

        <section className="data-management-section">
          <h2>데이터 복원</h2>
          <p>Jobiary에서 다운로드한 백업 파일을 선택해 현재 기록을 복원합니다.</p>
          <p className="data-management-warning">
            복원하면 기존 데이터 전체가 교체됩니다. 먼저 현재 데이터를 백업하는 것을 권장합니다.
          </p>

          <input
            ref={fileInput}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            aria-label="복원할 JSON 백업 파일"
            hidden
          />
          <button
            className="data-management-button data-management-secondary"
            type="button"
            disabled={isReading}
            onClick={() => fileInput.current?.click()}
          >
            {isReading ? "파일 확인 중..." : "백업 파일 선택"}
          </button>

          {selectedBackup && (
            <div className="data-preview">
              <h3>복원할 데이터</h3>
              <p className="data-file-name">{fileName}</p>
              <p className="data-management-note">
                백업 시각: {new Date(selectedBackup.exportedAt).toLocaleString("ko-KR")}
              </p>
              <dl className="data-counts">
                {getCounts(selectedBackup).map(({ label, count }) => (
                  <div className="data-count-item" key={label}>
                    <dt>{label}</dt>
                    <dd>{count}</dd>
                  </div>
                ))}
              </dl>
              <div className="data-preview-actions">
                <button
                  className="data-management-button data-management-secondary"
                  type="button"
                  onClick={() => {
                    setSelectedBackup(null);
                    setFileName("");
                    setFeedback(null);
                  }}
                >
                  취소
                </button>
                <button className="primary-button data-management-button" type="button" onClick={handleRestore}>
                  데이터 복원
                </button>
              </div>
            </div>
          )}

          {feedback && (
            <p className={`data-feedback ${feedback.type}`} role={feedback.type === "error" ? "alert" : "status"}>
              {feedback.text}
            </p>
          )}
        </section>
      </div>
    </section>
  );
}
