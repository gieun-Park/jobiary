import { useState } from "react";
import { useLocalStorage } from "./hooks/useLocalStorage";
import Sidebar from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import Jobs, { useJobsPage } from "./pages/Jobs";
import Essays, { useEssaysPage } from "./pages/Essays";
import DataManagement from "./pages/DataManagement";
import { saveRestoredData } from "./utils/backup";
import type { Job, AnswerLibraryItem, CompanyEssay, BackupData } from "./types";

function App() {
  // 여러 페이지에서 사용하는 데이터는 App에서 관리하고 자동 저장
  const [jobs, setJobs] = useLocalStorage<Job[]>(
    "jobiary-jobs",
    [],
    (savedJobs) =>
      savedJobs.map((job) => ({
        ...job,
        schedules: job.schedules ?? [],
      })),
  );

  const [answerLibrary, setAnswerLibrary] = useLocalStorage<AnswerLibraryItem[]>(
    "jobiary-answer-library",
    [],
  );

  const [companyEssays, setCompanyEssays] = useLocalStorage<CompanyEssay[]>(
    "jobiary-company-essays",
    [],
  );

  const [currentPage, setCurrentPage] = useState("dashboard");

  // 페이지별 상태를 App에서 유지하여 메뉴 이동 시 기존 입력 상태 보존
  const jobsPage = useJobsPage(jobs, setJobs);
  const essaysPage = useEssaysPage(
    jobs,
    answerLibrary,
    setAnswerLibrary,
    companyEssays,
    setCompanyEssays,
  );

  // 저장하지 않은 자기소개서가 있다면 페이지 이동 전에 확인
  function handlePageChange(page: string) {
    if (page === currentPage) return;
    if (currentPage === "essays" && !essaysPage.discardEssayForms()) return;
    setCurrentPage(page);
  }

  function handleOpenDashboardJob(jobId: string) {
    jobsPage.openFromDashboard(jobId);
    setCurrentPage("jobs");
  }

  function handleViewAllJobs() {
    jobsPage.viewAllFromDashboard();
    setCurrentPage("jobs");
  }

  // 공고를 삭제할 때 연결된 기업별 자기소개서도 함께 삭제
  function handleDeleteJob(id: string) {
    const hasCompanyEssay = companyEssays.some((essay) => essay.jobId === id);

    const message = hasCompanyEssay
      ? "이 공고에 연결된 기업별 자기소개서도 함께 삭제됩니다.\n정말 삭제할까요?"
      : "이 공고를 삭제할까요?";

    if (!window.confirm(message)) return;

    setJobs((prev) => prev.filter((job) => job.id !== id));
    setCompanyEssays((prev) => prev.filter((essay) => essay.jobId !== id));

    jobsPage.clearSelection(id);
    essaysPage.clearSelection(id);
  }

  // 복원 성공 후 화면 상태를 초기화해 이전 데이터의 수정 폼이 남지 않게 함
  function handleRestoreData(backup: BackupData) {
    // 저장 실패 시 예외가 발생하므로 기존 React 상태를 변경하지 않음
    saveRestoredData(backup, localStorage);

    setJobs(backup.jobs);
    setAnswerLibrary(backup.answerLibrary);
    setCompanyEssays(backup.companyEssays);

    jobsPage.viewAllFromDashboard();
    jobsPage.setSortOrder("deadline");
    jobsPage.setIsFormOpen(false);
    jobsPage.setEditingJobId(null);
    jobsPage.setNewJob({
      company: "",
      position: "",
      url: "",
      deadline: "",
      deadlineType: "날짜 지정",
      status: "관심",
    });
    jobsPage.setEditingScheduleId(null);
    jobsPage.setScheduleDate("");
    jobsPage.setScheduleType("서류 발표");

    essaysPage.resetAnswerForm();
    essaysPage.resetQuestionForm();
    essaysPage.setSelectedAnswerId(null);
    essaysPage.setAnswerSearchTerm("");
    essaysPage.clearSelection(essaysPage.selectedEssayJobId);
  }

  return (
    <div className="app-layout">
      <Sidebar currentPage={currentPage} onPageChange={handlePageChange} />

      <main className="main-content">
        {currentPage === "dashboard" && (
          <Dashboard
            jobs={jobs}
            onOpenJob={handleOpenDashboardJob}
            onViewAll={handleViewAllJobs}
          />
        )}

        {currentPage === "jobs" && (
          <Jobs
            jobs={jobs}
            setJobs={setJobs}
            page={jobsPage}
            onDeleteJob={handleDeleteJob}
          />
        )}

        {currentPage === "essays" && (
          <Essays
            jobs={jobs}
            answerLibrary={answerLibrary}
            companyEssays={companyEssays}
            page={essaysPage}
          />
        )}
        {currentPage === "data-management" && (
          <DataManagement
            jobs={jobs}
            answerLibrary={answerLibrary}
            companyEssays={companyEssays}
            onRestore={handleRestoreData}
          />
        )}
      </main>
    </div>
  );
}

export default App;
