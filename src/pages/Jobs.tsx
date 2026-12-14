import { useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { Job, JobSchedule } from "../types";
import { getDDay } from "../utils/date";

type JobFormValues = Pick<
  Job,
  "company" | "position" | "url" | "deadline" | "deadlineType" | "status"
>;

// App에서 호출하여 페이지를 이동해도 검색 및 입력 상태가 유지되도록 관리
export function useJobsPage(
  jobs: Job[],
  setJobs: Dispatch<SetStateAction<Job[]>>,
) {
  // 상세 화면에서 선택한 채용공고의 ID
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);

  // 채용공고 검색 및 필터, 정렬 상태
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("전체");
  const [sortOrder, setSortOrder] = useState("deadline");

  // 공고 등록 및 수정 폼 상태
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);

  // 새 공고 등록 시 입력할 데이터
  const [newJob, setNewJob] = useState<JobFormValues>({
    company: "",
    position: "",
    url: "",
    deadline: "",
    deadlineType: "날짜 지정",
    status: "관심",
  });

  // 일정 등록 폼의 입력값 관리
  const [scheduleType, setScheduleType] =
    useState<JobSchedule["type"]>("서류 발표");
  const [scheduleDate, setScheduleDate] = useState("");
  // 수정 중인 일정의 ID (수정 모드가 아니면 null)
  const [editingScheduleId, setEditingScheduleId] = useState<string | null>(
    null,
  );

  // 선택한 ID와 일치하는 공고를 찾아 상세 화면에 표시
  const selectedJob = jobs.find((job) => job.id === selectedJobId);

  // 검색어와 지원 상태를 기준으로 공고 필터링
  const filteredJobs = jobs.filter((job) => {
    const keyword = searchTerm.toLowerCase();

    const matchesSearch =
      job.company.toLowerCase().includes(keyword) ||
      job.position.toLowerCase().includes(keyword);

    const matchesStatus =
      statusFilter === "전체" || job.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // 선택한 기준에 따라 공고 정렬
  const sortedJobs = [...filteredJobs].sort((a, b) => {
    // 최근 등록 순
    if (sortOrder === "createdAt") {
      return b.createdAt.localeCompare(a.createdAt);
    }

    // 날짜가 지정되지 않은 공고는 날짜 지정 공고 뒤에 배치
    if (a.deadlineType !== "날짜 지정") return 1;
    if (b.deadlineType !== "날짜 지정") return -1;

    if (!a.deadline) return 1;
    if (!b.deadline) return -1;

    // 마감일 빠른 순
    return a.deadline.localeCompare(b.deadline);
  });

  // 채용공고 등록 및 수정
  function handleAddJob() {
    // 회사명과 직무명 필수 입력 검증
    if (!newJob.company.trim() || !newJob.position.trim()) {
      alert("회사명과 직무명은 필수 입력 항목입니다.");
      return;
    }

    // 날짜 지정 공고의 마감일 검증
    if (
      newJob.deadlineType === "날짜 지정" &&
      !newJob.deadline
    ) {
      alert("마감일을 입력해 주세요.");
      return;
    }

    // 공고 URL 형식 검증
    if (newJob.url.trim()) {
      try {
        const url = new URL(newJob.url.trim());

        if (!["http:", "https:"].includes(url.protocol)) {
          throw new Error("Invalid URL");
        }
      } catch {
        alert("올바른 공고 URL을 입력해 주세요.");
        return;
      }
    }

    if (editingJobId) {
      // 수정 모드: 기존 공고의 정보를 입력값으로 변경
      // 기존 메모와 일정 데이터는 그대로 유지
      setJobs(
        jobs.map((job) =>
          job.id === editingJobId ? { ...job, ...newJob } : job,
        ),
      );
    } else {
      // 등록 모드: 새로운 공고 객체 생성
      const job: Job = {
        id: crypto.randomUUID(),
        company: newJob.company,
        position: newJob.position,
        url: newJob.url,
        deadline: newJob.deadline,
        deadlineType: newJob.deadlineType,
        status: newJob.status,
        memo: "",
        schedules: [],
        createdAt: new Date().toISOString().slice(0, 10),
      };

      // 기존 공고 목록에 새 공고 추가
      setJobs([...jobs, job]);
    }

    // 등록 또는 수정이 끝나면 입력 폼 초기화
    setNewJob({
      company: "",
      position: "",
      url: "",
      deadline: "",
      deadlineType: "날짜 지정",
      status: "관심",
    });

    setEditingJobId(null);
    setIsFormOpen(false);
  }

  // 기존 채용공고의 정보를 수정 폼에 불러오기
  function handleEditJob(job: Job) {
    setNewJob({
      company: job.company,
      position: job.position,
      url: job.url,
      deadline: job.deadline,
      deadlineType: job.deadlineType,
      status: job.status,
    });

    setEditingJobId(job.id);
    setIsFormOpen(true);
  }

  // 대시보드에서 공고 상세 화면으로 이동할 때 일정 입력 상태 초기화
  function openFromDashboard(jobId: string) {
    setSelectedJobId(jobId);
    setEditingScheduleId(null);
    setScheduleDate("");
    setScheduleType("서류 발표");
  }

  // 대시보드의 전체 공고 보기에서 검색 및 필터 초기화
  function viewAllFromDashboard() {
    setSelectedJobId(null);
    setSearchTerm("");
    setStatusFilter("전체");
  }

  function clearSelection(jobId: string) {
    if (selectedJobId === jobId) {
      setSelectedJobId(null);
    }
  }

  return {
    selectedJob,
    setSelectedJobId,
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    sortOrder,
    setSortOrder,
    isFormOpen,
    setIsFormOpen,
    editingJobId,
    setEditingJobId,
    newJob,
    setNewJob,
    scheduleType,
    setScheduleType,
    scheduleDate,
    setScheduleDate,
    editingScheduleId,
    setEditingScheduleId,
    sortedJobs,
    handleAddJob,
    handleEditJob,
    openFromDashboard,
    viewAllFromDashboard,
    clearSelection,
  };
}

interface JobsProps {
  jobs: Job[];
  setJobs: Dispatch<SetStateAction<Job[]>>;
  page: ReturnType<typeof useJobsPage>;
  onDeleteJob: (id: string) => void;
}

// 채용공고 목록 및 상세 화면
export default function Jobs({ jobs, setJobs, page, onDeleteJob }: JobsProps) {
  const {
    selectedJob,
    setSelectedJobId,
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    sortOrder,
    setSortOrder,
    isFormOpen,
    setIsFormOpen,
    editingJobId,
    setEditingJobId,
    newJob,
    setNewJob,
    scheduleType,
    setScheduleType,
    scheduleDate,
    setScheduleDate,
    editingScheduleId,
    setEditingScheduleId,
    sortedJobs,
    handleAddJob,
    handleEditJob,
  } = page;

  return (
    <section className="jobs-content">
      <header className="page-header">
        <h1>채용공고 관리</h1>
        <p>등록한 채용공고를 모아 관리하세요.</p>
      </header>

      {/* 선택한 공고가 있으면 상세 화면 표시 */}
      {selectedJob ? (
        <div className="job-detail">
          <button
            className="back-button"
            onClick={() => setSelectedJobId(null)}
          >
            ← 목록으로 돌아가기
          </button>

          <div className="job-detail-header">
            <h2>{selectedJob.company}</h2>
            <p>{selectedJob.position}</p>
          </div>

          <div className="job-detail-body">
            <div className="job-meta">
              <div>
                <span>마감 유형</span>
                <strong>{selectedJob.deadlineType}</strong>
              </div>

              <div>
                <span>마감일</span>
                <strong>{selectedJob.deadline || "날짜 미정"}</strong>
              </div>

              <div>
                <span>남은 기간</span>
                <strong>
                  {getDDay(
                    selectedJob.deadline,
                    selectedJob.deadlineType,
                  )}
                </strong>
              </div>

              <div>
                <span>등록일</span>
                <strong>{selectedJob.createdAt}</strong>
              </div>
            </div>

            {/* 상세 화면에서 지원 상태 변경 */}
            <div className="detail-status">
              <label>지원 상태</label>
              <select
                value={selectedJob.status}
                onChange={(e) => {
                  const newStatus = e.target.value as Job["status"];

                  setJobs(
                    jobs.map((job) =>
                      job.id === selectedJob.id
                        ? { ...job, status: newStatus }
                        : job,
                    ),
                  );
                }}
              >
                <option value="관심">관심</option>
                <option value="작성 중">작성 중</option>
                <option value="지원 완료">지원 완료</option>
                <option value="서류 합격">서류 합격</option>
                <option value="서류 탈락">서류 탈락</option>
                <option value="면접 진행">면접 진행</option>
                <option value="최종 합격">최종 합격</option>
                <option value="불합격">불합격</option>
              </select>
            </div>

            <div className="job-detail-workspace">
              {/* 공고별 메모 입력 및 저장 */}
              <div className="job-memo">
                <div className="detail-section-header">
                  <h3>공고 메모</h3>
                  <span className="autosave-text">자동 저장</span>
                </div>
                <textarea
                  value={selectedJob.memo}
                  onChange={(e) => {
                    setJobs(
                      jobs.map((job) =>
                        job.id === selectedJob.id
                          ? { ...job, memo: e.target.value }
                          : job,
                      ),
                    );
                  }}
                  placeholder="기업 정보, 면접 준비 사항 등을 기록하세요."
                  rows={6}
                />
              </div>

              {/* 공고별 서류 발표 및 면접 일정 관리 */}
              <div className="job-schedules">
                <h3>일정 관리</h3>

                {/* 일정 유형과 날짜 입력 */}
                <div className="schedule-form">
                  <select
                    value={scheduleType}
                    onChange={(e) =>
                      setScheduleType(
                        e.target.value as JobSchedule["type"],
                      )
                    }
                  >
                    <option value="서류 발표">서류 발표</option>
                    <option value="면접">면접</option>
                    <option value="기타">기타</option>
                  </select>

                  <input
                    type="date"
                    value={scheduleDate}
                    onChange={(e) => setScheduleDate(e.target.value)}
                  />

                  {/* 입력한 일정을 현재 공고에 추가 */}
                  <button
                    onClick={() => {
                      if (!scheduleDate) {
                        alert("일정 날짜를 선택해 주세요.");
                        return;
                      }

                      if (editingScheduleId) {
                        // 기존 일정 수정
                        setJobs(
                          jobs.map((job) =>
                            job.id === selectedJob.id
                              ? {
                                  ...job,
                                  schedules: job.schedules.map(
                                    (schedule) =>
                                      schedule.id === editingScheduleId
                                        ? {
                                            ...schedule,
                                            type: scheduleType,
                                            date: scheduleDate,
                                          }
                                        : schedule,
                                  ),
                                }
                              : job,
                          ),
                        );

                        setEditingScheduleId(null);
                      } else {
                        // 새 일정 등록
                        const newSchedule: JobSchedule = {
                          id: crypto.randomUUID(),
                          type: scheduleType,
                          date: scheduleDate,
                          memo: "",
                        };

                        setJobs(
                          jobs.map((job) =>
                            job.id === selectedJob.id
                              ? {
                                  ...job,
                                  schedules: [
                                    ...job.schedules,
                                    newSchedule,
                                  ],
                                }
                              : job,
                          ),
                        );
                      }

                      setScheduleDate("");
                      setScheduleType("서류 발표");
                    }}
                  >
                    {editingScheduleId ? "수정 완료" : "일정 추가"}
                  </button>
                </div>

                {/* 등록된 일정 목록 표시 */}
                <div className="schedule-list">
                  {selectedJob.schedules.length === 0 ? (
                    <p>등록된 일정이 없습니다.</p>
                  ) : (
                    selectedJob.schedules.map((schedule) => (
                      <div className="schedule-item" key={schedule.id}>
                        <span>{schedule.type}</span>
                        <span>{schedule.date}</span>
                        {/* 일정 수정 버튼 */}
                        <button
                          onClick={() => {
                            // 선택한 일정의 정보를 입력창에 불러오기
                            setScheduleType(schedule.type);
                            setScheduleDate(schedule.date);
                            setEditingScheduleId(schedule.id);
                          }}
                        >
                          수정
                        </button>

                        {/* 해당 일정 삭제 버튼 */}
                        <button
                          onClick={() => {
                            const confirmed =
                              window.confirm("이 일정을 삭제할까요?");

                            if (!confirmed) return;

                            setJobs(
                              jobs.map((job) =>
                                job.id === selectedJob.id
                                  ? {
                                      ...job,
                                      schedules: job.schedules.filter(
                                        (item) => item.id !== schedule.id,
                                      ),
                                    }
                                  : job,
                              ),
                            );
                          }}
                        >
                          삭제
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
          {/* 원본 채용공고 링크 */}
          {selectedJob.url && (
            <p>
              <a href={selectedJob.url} target="_blank" rel="noreferrer">
                원본 채용공고 보기 ↗
              </a>
            </p>
          )}
        </div>
      ) : (
        <>
          {/* 채용공고 목록 화면 */}
          <div className="jobs-toolbar">
            <h2>채용공고 목록</h2>
            <button onClick={() => setIsFormOpen(true)}>
              + 공고 등록
            </button>
          </div>

          {/* 검색, 필터, 정렬 영역 */}
          <div className="jobs-controls">
            <div className="jobs-search">
              <input
                type="text"
                placeholder="회사명 또는 직무명 검색"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="jobs-filter">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="전체">전체 상태</option>
                <option value="관심">관심</option>
                <option value="작성 중">작성 중</option>
                <option value="지원 완료">지원 완료</option>
                <option value="서류 합격">서류 합격</option>
                <option value="서류 탈락">서류 탈락</option>
                <option value="면접 진행">면접 진행</option>
                <option value="최종 합격">최종 합격</option>
                <option value="불합격">불합격</option>
              </select>
            </div>

            <div className="jobs-sort">
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
              >
                <option value="deadline">마감일 빠른 순</option>
                <option value="createdAt">최근 등록 순</option>
              </select>
            </div>
          </div>

          {/* 검색 및 필터 결과 개수 */}
          <p className="jobs-count">
            전체 {jobs.length}개 공고 · 검색 결과 {sortedJobs.length}개
          </p>

          {/* 채용공고 등록 및 수정 폼 */}
          {isFormOpen && (
            <div className="job-form">
              <div className="job-form-header">
                <h3>
                  {editingJobId ? "채용공고 수정" : "새 채용공고 등록"}
                </h3>
                <p>관리할 채용공고의 정보를 입력하세요.</p>
              </div>

              <div className="form-field form-half">
                <label>회사명</label>
                <input
                  type="text"
                  value={newJob.company}
                  onChange={(e) =>
                    setNewJob({ ...newJob, company: e.target.value })
                  }
                  placeholder="회사명을 입력하세요"
                />
              </div>

              <div className="form-field form-half">
                <label>직무명</label>
                <input
                  type="text"
                  value={newJob.position}
                  onChange={(e) =>
                    setNewJob({ ...newJob, position: e.target.value })
                  }
                  placeholder="직무명을 입력하세요"
                />
              </div>

              <div className="form-field form-half">
                <label>공고 URL</label>
                <input
                  type="url"
                  value={newJob.url}
                  onChange={(e) =>
                    setNewJob({ ...newJob, url: e.target.value })
                  }
                  placeholder="https://"
                />
              </div>

              {/* 마감 유형 선택 */}
              <div className="form-field form-half">
                <label>마감 유형</label>
                <select
                  value={newJob.deadlineType}
                  onChange={(e) =>
                    setNewJob({
                      ...newJob,
                      deadlineType: e.target.value as Job["deadlineType"],
                      deadline: "",
                    })
                  }
                >
                  <option value="날짜 지정">날짜 지정</option>
                  <option value="상시채용">상시채용</option>
                  <option value="채용 시 마감">채용 시 마감</option>
                </select>
              </div>

              {/* 날짜 지정 채용일 때만 마감일 입력 */}
              {newJob.deadlineType === "날짜 지정" && (
                <div className="form-field form-half">
                  <label>마감일</label>
                  <input
                    type="date"
                    value={newJob.deadline}
                    onChange={(e) =>
                      setNewJob({ ...newJob, deadline: e.target.value })
                    }
                  />
                </div>
              )}

              {/* 등록할 공고의 지원 상태 선택 */}
              {/* 상세 화면에서 지원 상태 변경 */}
              <div className="detail-status">
                <label>지원 상태</label>
                <select
                  value={newJob.status}
                  onChange={(e) =>
                    setNewJob({
                      ...newJob,
                      status: e.target.value as Job["status"],
                    })
                  }
                >
                  <option value="관심">관심</option>
                  <option value="작성 중">작성 중</option>
                  <option value="지원 완료">지원 완료</option>
                  <option value="서류 합격">서류 합격</option>
                  <option value="서류 탈락">서류 탈락</option>
                  <option value="면접 진행">면접 진행</option>
                  <option value="최종 합격">최종 합격</option>
                  <option value="불합격">불합격</option>
                </select>
              </div>

              {/* 등록 취소 또는 저장 */}
              <div className="form-actions">
                <button
                  onClick={() => {
                    setIsFormOpen(false);
                    setEditingJobId(null);
                    setNewJob({
                      company: "",
                      position: "",
                      url: "",
                      deadline: "",
                      deadlineType: "날짜 지정",
                      status: "관심",
                    });
                  }}
                >
                  취소
                </button>

                <button onClick={handleAddJob}>
                  {editingJobId ? "수정 완료" : "등록"}
                </button>
              </div>
            </div>
          )}

          {/* 필터와 정렬 결과를 반영한 공고 목록 */}
          <div className="jobs-list">
            {jobs.length === 0 ? (
              <p>등록된 공고가 없습니다.</p>
            ) : (
              sortedJobs.map((job) => (
                <div className="job-item" key={job.id}>
                  {/* 회사명과 직무명을 클릭하면 상세 화면으로 이동 */}
                  <div
                    className="job-info"
                    onClick={() => setSelectedJobId(job.id)}
                    style={{ cursor: "pointer" }}
                  >
                    <strong>{job.company}</strong>
                    <p>{job.position}</p>
                  </div>

                  {/* 마감일까지 남은 날짜 표시 */}
                  <div className="job-deadline">
                    <span>{getDDay(job.deadline, job.deadlineType)}</span>
                  </div>

                  {/* 목록에서도 지원 상태 변경 가능 */}
                  <div className="job-status">
                    <select
                      value={job.status}
                      onChange={(e) => {
                        const newStatus = e.target.value as Job["status"];

                        setJobs(
                          jobs.map((item) =>
                            item.id === job.id
                              ? { ...item, status: newStatus }
                              : item,
                          ),
                        );
                      }}
                    >
                      <option value="관심">관심</option>
                      <option value="작성 중">작성 중</option>
                      <option value="지원 완료">지원 완료</option>
                      <option value="서류 합격">서류 합격</option>
                      <option value="서류 탈락">서류 탈락</option>
                      <option value="면접 진행">면접 진행</option>
                      <option value="최종 합격">최종 합격</option>
                      <option value="불합격">불합격</option>
                    </select>
                  </div>

                  {/* 공고 수정 및 삭제 */}
                  <button onClick={() => handleEditJob(job)}>수정</button>

                  <button onClick={() => onDeleteJob(job.id)}>
                    삭제
                  </button>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </section>
  );
}
