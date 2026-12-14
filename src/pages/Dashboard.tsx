import type { Job } from "../types";
import { getDDay } from "../utils/date";

interface DashboardProps {
  jobs: Job[];
  onOpenJob: (jobId: string) => void;
  onViewAll: () => void;
}

// 지원 현황 및 다가오는 일정 표시
export default function Dashboard({ jobs, onOpenJob, onViewAll }: DashboardProps) {
  // 대시보드에 표시할 지원 현황 계산
  const totalJobs = jobs.length;

  // 자기소개서 및 지원서 작성 중인 공고
  const writingJobs = jobs.filter(
    (job) => job.status === "작성 중",
  ).length;

  // 지원서를 제출하고 결과를 기다리는 공고
  const submittedJobs = jobs.filter(
    (job) => job.status === "지원 완료",
  ).length;

  // 서류 합격 또는 면접 진행 중인 공고
  const activeJobs = jobs.filter(
    (job) =>
      job.status === "서류 합격" ||
      job.status === "면접 진행",
  ).length;

  // 오늘 날짜를 로컬 시간 기준으로 계산
  const today = new Date();
  const todayDate = `${today.getFullYear()}-${String(
    today.getMonth() + 1,
  ).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  // 아직 지원하지 않은 공고 중 다가오는 마감 일정
  const upcomingJobs = [...jobs]
    .filter(
      (job) =>
        job.deadlineType === "날짜 지정" &&
        job.deadline &&
        job.deadline >= todayDate &&
        ["관심", "작성 중"].includes(job.status),
    )
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
    .slice(0, 5);

  // 모든 채용공고의 전형 일정을 하나의 목록으로 통합
  const upcomingSchedules = jobs
    .filter(
      (job) =>
        !["서류 탈락", "최종 합격", "불합격"].includes(job.status),
    )
    .flatMap((job) =>
      job.schedules.map((schedule) => ({
        ...schedule,
        jobId: job.id,
        company: job.company,
        position: job.position,
      })),
    )
    .filter((schedule) => schedule.date >= todayDate)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5);

  // 최근 등록한 채용공고 최대 5개
  const recentJobs = [...jobs]
    .reverse()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);

  return (
<>
            <header className="page-header">
              <h1>취업 준비 현황</h1>
              <p>나의 지원 현황과 다가오는 일정을 확인하세요.</p>
            </header>

            
<section className="dashboard-content">
  <h2>지원 현황</h2>

  {/* 전체 지원 현황 요약 */}
  <div className="summary-grid">
    <div className="summary-item">
      <p>전체 공고</p>
      <strong>{totalJobs}</strong>
    </div>

    <div className="summary-item">
      <p>작성 중</p>
      <strong>{writingJobs}</strong>
    </div>

    <div className="summary-item">
      <p>지원 완료</p>
      <strong>{submittedJobs}</strong>
    </div>

    <div className="summary-item">
      <p>전형 진행 중</p>
      <strong>{activeJobs}</strong>
    </div>
  </div>

  {/* 마감 일정 및 전형 일정 */}
  <div className="dashboard-schedule-grid">
    <section className="dashboard-panel">
      <div className="dashboard-panel-header">
        <h2>다가오는 마감 일정</h2>
        <span>최대 5개</span>
      </div>

      {upcomingJobs.length === 0 ? (
        <p className="empty-text">
          다가오는 마감 일정이 없습니다.
        </p>
      ) : (
        upcomingJobs.map((job) => {
          const dDay = getDDay(
            job.deadline,
            job.deadlineType,
          );

          // 마감일까지 3일 이하인 공고 강조
          const isUrgent = [
            "D-3",
            "D-2",
            "D-1",
            "D-Day",
            "D-DAY",
            "D-0",
          ].includes(dDay);

          return (
            <button
              className="dashboard-row"
              key={job.id}
              onClick={() => onOpenJob(job.id)}
            >
              <div className="dashboard-job-info">
                <strong>{job.company}</strong>
                <p>{job.position}</p>
                <span>{job.deadline}</span>
              </div>

              <span
                className={`dashboard-dday ${
                  isUrgent ? "urgent" : ""
                }`}
              >
                {dDay}
              </span>
            </button>
          );
        })
      )}
    </section>

    {/* 공고별 전형 일정 통합 표시 */}
    <section className="dashboard-panel">
      <div className="dashboard-panel-header">
        <h2>다가오는 전형 일정</h2>
        <span>최대 5개</span>
      </div>

      {upcomingSchedules.length === 0 ? (
        <p className="empty-text">
          다가오는 전형 일정이 없습니다.
        </p>
      ) : (
        upcomingSchedules.map((schedule) => (
          <button
            className="dashboard-row"
            key={`${schedule.jobId}-${schedule.id}`}
            onClick={() => onOpenJob(schedule.jobId)}
          >
            <div className="dashboard-date">
              <strong>
                {schedule.date.slice(5).replace("-", ".")}
              </strong>
              <span>{schedule.date.slice(0, 4)}</span>
            </div>

            <div className="dashboard-job-info">
              <strong>{schedule.company}</strong>
              <p>{schedule.position}</p>
            </div>

            <span className="dashboard-schedule-type">
              {schedule.type}
            </span>
          </button>
        ))
      )}
    </section>
  </div>

  {/* 최근 등록한 채용공고 */}
  <section className="dashboard-panel dashboard-recent">
    <div className="dashboard-panel-header">
      <h2>최근 등록한 공고</h2>

      <button
        className="dashboard-view-all"
        onClick={onViewAll}
      >
        전체 보기 →
      </button>
    </div>

    {recentJobs.length === 0 ? (
      <p className="empty-text">
        등록된 채용공고가 없습니다.
      </p>
    ) : (
      recentJobs.map((job) => (
        <button
          className="dashboard-row"
          key={job.id}
          onClick={() => onOpenJob(job.id)}
        >
          <div className="dashboard-job-info">
            <strong>{job.company}</strong>
            <p>{job.position}</p>
          </div>

          <span className="dashboard-registered-date">
            {job.createdAt.slice(0, 10)}
          </span>

          <span className="dashboard-status">
            {job.status}
          </span>

          <span className="dashboard-arrow">›</span>
        </button>
      ))
    )}
  </section>
</section>

          </>
  );
}
