import { useEffect, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import type {
  Job,
  AnswerLibraryItem,
  CompanyEssay,
  EssayQuestion,
} from "../types";

// 자기소개서 입력 상태와 저장·수정·삭제 로직 관리
// App에서 호출하여 페이지 이동 시 작성 내용 보호와 선택 상태를 유지
export function useEssaysPage(
  jobs: Job[],
  answerLibrary: AnswerLibraryItem[],
  setAnswerLibrary: Dispatch<SetStateAction<AnswerLibraryItem[]>>,
  companyEssays: CompanyEssay[],
  setCompanyEssays: Dispatch<SetStateAction<CompanyEssay[]>>,
) {
  // 자기소개서 화면에서 현재 선택한 탭
  const [essayTab, setEssayTab] = useState<"library" | "company">("library");

  // 답변 보관함 검색 및 선택 상태
  const [answerSearchTerm, setAnswerSearchTerm] = useState("");
  const [selectedAnswerId, setSelectedAnswerId] = useState<string | null>(null);

  // 기업별 자기소개서 문항 입력 폼 표시 여부
  const [isQuestionFormOpen, setIsQuestionFormOpen] = useState(false);

  // 답변 보관함 등록 폼 표시 여부
  const [isAnswerFormOpen, setIsAnswerFormOpen] = useState(false);

  // 새 답변 입력값
  const [newAnswer, setNewAnswer] = useState({
    title: "",
    category: "지원 동기",
    content: "",
  });

  // 수정 중인 답변의 ID
  const [editingAnswerId, setEditingAnswerId] = useState<string | null>(null);

  // 기업별 자기소개서 등록 대상 채용공고
  const [selectedEssayJobId, setSelectedEssayJobId] = useState("");

  // 새 자기소개서 문항 입력값
  const [newQuestion, setNewQuestion] = useState({
    question: "",
    answer: "",
  });

  // 수정 중인 자기소개서 문항 ID
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(
    null,
  );

  // 답변 보관함에서 선택한 답변
  const [selectedLibraryAnswerId, setSelectedLibraryAnswerId] = useState("");

  // 저장된 원본과 현재 입력값을 비교하여 변경 사항 확인
  const originalAnswer = answerLibrary.find((item) => item.id === editingAnswerId);
  const originalQuestion = companyEssays.flatMap((essay) => essay.questions)
    .find((question) => question.id === editingQuestionId);

  const isAnswerDirty = isAnswerFormOpen && (
    newAnswer.title !== (originalAnswer?.title ?? "") ||
    newAnswer.category !== (originalAnswer?.category ?? "지원 동기") ||
    newAnswer.content !== (originalAnswer?.content ?? "")
  );
  const isQuestionDirty = isQuestionFormOpen && (
    newQuestion.question !== (originalQuestion?.question ?? "") ||
    newQuestion.answer !== (originalQuestion?.answer ?? "")
  );
  const hasUnsavedEssay = isAnswerDirty || isQuestionDirty;

  // 새로고침 및 브라우저 종료 시 작성 내용 보호
  useEffect(() => {
    if (!hasUnsavedEssay) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedEssay]);

  function confirmDiscardEssay() {
    return !hasUnsavedEssay || window.confirm("저장하지 않은 내용이 있습니다. 그래도 진행하시겠습니까?");
  }

  function resetAnswerForm() {
    setIsAnswerFormOpen(false);
    setEditingAnswerId(null);
    setNewAnswer({ title: "", category: "지원 동기", content: "" });
  }

  function resetQuestionForm() {
    setIsQuestionFormOpen(false);
    setEditingQuestionId(null);
    setSelectedLibraryAnswerId("");
    setNewQuestion({ question: "", answer: "" });
  }

  function discardEssayForms() {
    if (!confirmDiscardEssay()) return false;
    resetAnswerForm();
    resetQuestionForm();
    return true;
  }

  function handleEssayTabChange(tab: "library" | "company") {
    if (tab === essayTab || !discardEssayForms()) return;
    setEssayTab(tab);
  }

  function handleEssayJobChange(jobId: string) {
    if (jobId === selectedEssayJobId || !discardEssayForms()) return;
    setSelectedEssayJobId(jobId);
  }

  // 제목, 분류, 본문을 기준으로 답변 검색
  const filteredAnswers = answerLibrary.filter((item) =>
    `${item.title} ${item.category} ${item.content}`
      .toLowerCase()
      .includes(answerSearchTerm.trim().toLowerCase())
  );

  // 선택한 답변이 없으면 검색 결과의 첫 번째 답변 표시
  const selectedAnswer =
    filteredAnswers.find((item) => item.id === selectedAnswerId) ??
    filteredAnswers[0];

  // 선택한 채용공고와 연결된 자기소개서
  const activeCompanyEssay = companyEssays.find(
    (essay) => essay.jobId === selectedEssayJobId
  );

  const activeEssayJob = jobs.find(
    (job) => job.id === selectedEssayJobId
  );

  // 기존 답변을 수정 폼에 불러오기
  function handleEditAnswer(answer: AnswerLibraryItem) {
    if (!confirmDiscardEssay()) return;
    setEditingAnswerId(answer.id);

    setNewAnswer({
      title: answer.title,
      category: answer.category,
      content: answer.content,
    });

    setIsAnswerFormOpen(true);
  }

  // 답변 수정 또는 새 답변 등록
  function handleSaveAnswer() {
    if (!newAnswer.title.trim() || !newAnswer.content.trim()) {
      alert("답변 제목과 내용을 입력해 주세요.");
      return;
    }

    if (editingAnswerId) {
      setAnswerLibrary((prev) =>
        prev.map((item) =>
          item.id === editingAnswerId ? { ...item, ...newAnswer } : item,
        ),
      );
    } else {
      const answer: AnswerLibraryItem = {
        id: crypto.randomUUID(),
        title: newAnswer.title,
        category: newAnswer.category,
        content: newAnswer.content,
        createdAt: new Date().toISOString(),
      };

      setAnswerLibrary((prev) => [...prev, answer]);
    }

    // 저장 후 폼 초기화
    setNewAnswer({
      title: "",
      category: "지원 동기",
      content: "",
    });

    setEditingAnswerId(null);
    setIsAnswerFormOpen(false);
  }

  // 답변 삭제
  function handleDeleteAnswer(id: string) {
    if (editingAnswerId === id && isAnswerDirty && !confirmDiscardEssay()) return;
    if (!window.confirm("이 답변을 삭제할까요?")) return;

    setAnswerLibrary((prev) => prev.filter((item) => item.id !== id));

    if (editingAnswerId === id) {
      setEditingAnswerId(null);
      setIsAnswerFormOpen(false);
      setNewAnswer({
        title: "",
        category: "지원 동기",
        content: "",
      });
    }
  }

  // 선택한 채용공고에 자기소개서 생성
  function handleCreateCompanyEssay() {
    if (!selectedEssayJobId) {
      alert("채용공고를 선택해 주세요.");
      return;
    }

    const existingEssay = companyEssays.find(
      (essay) => essay.jobId === selectedEssayJobId,
    );

    if (existingEssay) {
      alert("이미 자기소개서가 등록된 채용공고입니다.");
      return;
    }

    const newEssay: CompanyEssay = {
      id: crypto.randomUUID(),
      jobId: selectedEssayJobId,
      questions: [],
      createdAt: new Date().toISOString(),
    };

    setCompanyEssays((prev) => [...prev, newEssay]);
  }

  // 선택한 기업의 자기소개서에 문항 추가
  function handleAddQuestion() {
    if (!selectedEssayJobId) {
      alert("채용공고를 먼저 선택해 주세요.");
      return;
    }

    if (!newQuestion.question.trim()) {
      alert("자기소개서 문항을 입력해 주세요.");
      return;
    }

    const existingEssay = companyEssays.find(
      (essay) => essay.jobId === selectedEssayJobId,
    );

    const question = {
      id: crypto.randomUUID(),
      question: newQuestion.question,
      answer: newQuestion.answer,
      linkedAnswerId: null,
    };

    if (existingEssay) {
      setCompanyEssays((prev) =>
        prev.map((essay) =>
          essay.jobId === selectedEssayJobId
            ? { ...essay, questions: [...essay.questions, question] }
            : essay,
        ),
      );
    } else {
      const newEssay: CompanyEssay = {
        id: crypto.randomUUID(),
        jobId: selectedEssayJobId,
        questions: [question],
        createdAt: new Date().toISOString(),
      };

      setCompanyEssays((prev) => [...prev, newEssay]);
    }

    setNewQuestion({
      question: "",
      answer: "",
    });
  }
  // 기존 문항을 수정 폼에 불러오기
  function handleEditQuestion(essayId: string, question: EssayQuestion) {
    setSelectedEssayJobId(
      companyEssays.find((essay) => essay.id === essayId)?.jobId ?? "",
    );

    setEditingQuestionId(question.id);

    setNewQuestion({
      question: question.question,
      answer: question.answer,
    });
  }

  // 문항 수정 또는 새 문항 저장
  function handleSaveQuestion() {
    if (!newQuestion.question.trim()) {
      alert("자기소개서 문항을 입력해 주세요.");
      return;
    }

    if (!editingQuestionId) {
      if (!selectedEssayJobId) {
        alert("채용공고를 먼저 선택해 주세요.");
        return;
      }
      handleAddQuestion();
      resetQuestionForm();
      return;
    }

    setCompanyEssays((prev) =>
      prev.map((essay) => ({
        ...essay,
        questions: essay.questions.map((question) =>
          question.id === editingQuestionId
            ? {
                ...question,
                question: newQuestion.question,
                answer: newQuestion.answer,
                linkedAnswerId: null,
              }
            : question,
        ),
      })),
    );

    resetQuestionForm();
  }

  // 문항 삭제
  function handleDeleteQuestion(essayId: string, questionId: string) {
    if (editingQuestionId === questionId && isQuestionDirty && !confirmDiscardEssay()) return;
    if (!window.confirm("이 자기소개서 문항을 삭제할까요?")) return;

    setCompanyEssays((prev) =>
      prev.map((essay) =>
        essay.id === essayId
          ? {
              ...essay,
              questions: essay.questions.filter(
                (question) => question.id !== questionId,
              ),
            }
          : essay,
      ),
    );

    if (editingQuestionId === questionId) {
      setEditingQuestionId(null);
      setNewQuestion({ question: "", answer: "" });
      setIsQuestionFormOpen(false);
      setSelectedLibraryAnswerId("");
    }
  }
  // 답변 보관함의 내용을 현재 문항에 복사
  function handleCopyLibraryAnswer() {
    if (!selectedLibraryAnswerId) {
      alert("불러올 답변을 선택해 주세요.");
      return;
    }

    const selectedAnswer = answerLibrary.find(
      (item) => item.id === selectedLibraryAnswerId,
    );

    if (!selectedAnswer) {
      alert("선택한 답변을 찾을 수 없습니다.");
      return;
    }

    if (newQuestion.answer && newQuestion.answer !== selectedAnswer.content &&
        !window.confirm("현재 답변을 보관함의 답변으로 바꿀까요?")) return;
    setNewQuestion((prev) => ({
      ...prev,
      answer: selectedAnswer.content,
    }));
  }

  // 연결된 채용공고가 삭제되면 선택 상태 초기화
  function clearSelection(jobId: string) {
    if (selectedEssayJobId === jobId) {
      setSelectedEssayJobId("");
    }
  }

  return {
    essayTab,
    handleEssayTabChange,
    answerSearchTerm,
    setAnswerSearchTerm,
    setSelectedAnswerId,
    isQuestionFormOpen,
    setIsQuestionFormOpen,
    isAnswerFormOpen,
    setIsAnswerFormOpen,
    newAnswer,
    setNewAnswer,
    editingAnswerId,
    setEditingAnswerId,
    selectedEssayJobId,
    newQuestion,
    setNewQuestion,
    editingQuestionId,
    setEditingQuestionId,
    selectedLibraryAnswerId,
    setSelectedLibraryAnswerId,
    confirmDiscardEssay,
    resetAnswerForm,
    resetQuestionForm,
    handleEssayJobChange,
    filteredAnswers,
    selectedAnswer,
    activeCompanyEssay,
    activeEssayJob,
    handleEditAnswer,
    handleSaveAnswer,
    handleDeleteAnswer,
    handleCreateCompanyEssay,
    handleEditQuestion,
    handleSaveQuestion,
    handleDeleteQuestion,
    handleCopyLibraryAnswer,
    discardEssayForms,
    clearSelection,
  };
}

interface EssaysProps {
  jobs: Job[];
  answerLibrary: AnswerLibraryItem[];
  companyEssays: CompanyEssay[];
  page: ReturnType<typeof useEssaysPage>;
}

// 답변 보관함 및 기업별 자기소개서 화면
export default function Essays({
  jobs,
  answerLibrary,
  companyEssays,
  page,
}: EssaysProps) {
  const {
    essayTab,
    handleEssayTabChange,
    answerSearchTerm,
    setAnswerSearchTerm,
    setSelectedAnswerId,
    isQuestionFormOpen,
    setIsQuestionFormOpen,
    isAnswerFormOpen,
    setIsAnswerFormOpen,
    newAnswer,
    setNewAnswer,
    editingAnswerId,
    setEditingAnswerId,
    selectedEssayJobId,
    newQuestion,
    setNewQuestion,
    editingQuestionId,
    setEditingQuestionId,
    selectedLibraryAnswerId,
    setSelectedLibraryAnswerId,
    confirmDiscardEssay,
    resetAnswerForm,
    resetQuestionForm,
    handleEssayJobChange,
    filteredAnswers,
    selectedAnswer,
    activeCompanyEssay,
    activeEssayJob,
    handleEditAnswer,
    handleSaveAnswer,
    handleDeleteAnswer,
    handleCreateCompanyEssay,
    handleEditQuestion,
    handleSaveQuestion,
    handleDeleteQuestion,
    handleCopyLibraryAnswer,
  } = page;

  return (
    <section className="essays-content">
      <header className="page-header">
        <h1>자기소개서 관리</h1>
        <p>자기소개서 답변을 저장하고 기업별 문항을 관리하세요.</p>
      </header>

      <div className="essay-tabs">
        <button
          className={essayTab === "library" ? "active" : ""}
          onClick={() => handleEssayTabChange("library")}
        >
          답변 보관함
        </button>

        <button
          className={essayTab === "company" ? "active" : ""}
          onClick={() => handleEssayTabChange("company")}
        >
          기업별 자기소개서
        </button>
      </div>

      {/* 선택한 탭에 따라 다른 화면 표시 */}
      {essayTab === "library" ? (
        <div className="essay-library">
          {/* 답변 보관함 상단 */}
          <div className="essay-toolbar">
            <div>
              <h2>답변 보관함</h2>
              <p>여러 기업에 재사용할 자기소개서 답변을 관리하세요.</p>
            </div>

            <button
              className="primary-button"
              onClick={() => {
                if (!confirmDiscardEssay()) return;
                setEditingAnswerId(null);
                setNewAnswer({
                  title: "",
                  category: "지원 동기",
                  content: "",
                });
                setIsAnswerFormOpen(true);
              }}
            >
              + 답변 등록
            </button>
          </div>

          {/* 답변 등록 및 수정 폼 */}
          {isAnswerFormOpen && (
            <div className="answer-form">
              <h3>
                {editingAnswerId ? "답변 수정" : "새 답변 등록"}
              </h3>

              <div className="form-field form-half">
                <label>답변 제목</label>
                <input
                  type="text"
                  value={newAnswer.title}
                  onChange={(e) =>
                    setNewAnswer({ ...newAnswer, title: e.target.value })
                  }
                  placeholder="예: 개발 직무 지원 동기"
                />
              </div>

              <div className="form-field form-half">
                <label>답변 분류</label>
                <select
                  value={newAnswer.category}
                  onChange={(e) =>
                    setNewAnswer({ ...newAnswer, category: e.target.value })
                  }
                >
                  <option value="지원 동기">지원 동기</option>
                  <option value="직무 역량">직무 역량</option>
                  <option value="성격 및 장단점">성격 및 장단점</option>
                  <option value="경험 및 프로젝트">경험 및 프로젝트</option>
                  <option value="입사 후 포부">입사 후 포부</option>
                  <option value="기타">기타</option>
                </select>
              </div>

              <div className="form-field form-full">
                <label>답변 내용</label>
                <textarea
                  value={newAnswer.content}
                  onChange={(e) =>
                    setNewAnswer({ ...newAnswer, content: e.target.value })
                  }
                  placeholder="자기소개서 답변을 입력하세요."
                  rows={8}
                />

                <span className="character-count">
                  공백 포함 {newAnswer.content.length}자 · 공백 제외{" "}
                  {newAnswer.content.replace(/\s/g, "").length}자
                </span>
              </div>

              <div className="form-actions">
                <button
                  onClick={() => {
                    if (confirmDiscardEssay()) resetAnswerForm();
                  }}
                >
                  취소
                </button>

                <button onClick={handleSaveAnswer}>
                  {editingAnswerId ? "수정 완료" : "저장"}
                </button>
              </div>
            </div>
          )}

          {/* 답변 목록과 상세 내용 */}
          <div className="answer-workspace">
            <div className="answer-sidebar">
              <input
                type="text"
                placeholder="답변 검색"
                value={answerSearchTerm}
                onChange={(e) => setAnswerSearchTerm(e.target.value)}
              />

              <p className="answer-count">
                전체 {answerLibrary.length}개 · 검색 결과 {filteredAnswers.length}개
              </p>

              <div className="answer-list">
                {filteredAnswers.length === 0 ? (
                  <p className="empty-text">표시할 답변이 없습니다.</p>
                ) : (
                  filteredAnswers.map((item) => (
                    <button
                      key={item.id}
                      className={`answer-list-item ${
                        selectedAnswer?.id === item.id ? "active" : ""
                      }`}
                      onClick={() => setSelectedAnswerId(item.id)}
                    >
                      <strong>{item.title}</strong>
                      <span>{item.category}</span>
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* 선택한 답변 상세 보기 */}
            <div className="answer-detail">
              {selectedAnswer ? (
                <>
                  <div className="answer-detail-header">
                    <span>{selectedAnswer.category}</span>
                    <h3>{selectedAnswer.title}</h3>
                    <p>{selectedAnswer.createdAt.slice(0, 10)} 등록</p>
                  </div>

                  <div className="answer-body">
                    {selectedAnswer.content}
                  </div>

                  <div className="answer-detail-footer">
                    <span className="character-count">
                      공백 포함 {selectedAnswer.content.length}자 · 공백 제외{" "}
                      {selectedAnswer.content.replace(/\s/g, "").length}자
                    </span>

                    <div className="answer-actions">
                      <button
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(
                              selectedAnswer.content
                            );
                            alert("답변이 복사되었습니다.");
                          } catch {
                            alert("답변을 복사하지 못했습니다.");
                          }
                        }}
                      >
                        복사
                      </button>

                      <button onClick={() => handleEditAnswer(selectedAnswer)}>
                        수정
                      </button>

                      <button onClick={() => handleDeleteAnswer(selectedAnswer.id)}>
                        삭제
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <p className="empty-text">
                  답변을 등록하거나 목록에서 선택해 주세요.
                </p>
              )}
            </div>
          </div>
        </div>

      ) : (
        <div className="company-essays">
          <div className="essay-toolbar">
            <div>
              <h2>기업별 자기소개서</h2>
              <p>채용공고를 선택하고 자기소개서 문항을 관리하세요.</p>
            </div>
          </div>

          {/* 자기소개서를 생성할 채용공고 선택 */}
          <div className="company-create-form">
            <select
              value={selectedEssayJobId}
              onChange={(e) => handleEssayJobChange(e.target.value)}
            >
              <option value="">채용공고를 선택하세요.</option>

              {jobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.company} - {job.position}
                </option>
              ))}
            </select>

            <button
              className="primary-button"
              onClick={handleCreateCompanyEssay}
              disabled={!selectedEssayJobId || !!activeCompanyEssay}
            >
              + 자기소개서 생성
            </button>
          </div>

          <div className="answer-workspace">
            {/* 왼쪽 기업별 자기소개서 목록 */}
            <div className="answer-sidebar">
              <p className="answer-count">
                등록된 자기소개서 · {companyEssays.length}개
              </p>

              <div className="answer-list">
                {companyEssays.length === 0 ? (
                  <p className="empty-text">
                    등록된 자기소개서가 없습니다.
                  </p>
                ) : (
                  companyEssays.map((essay) => {
                    const job = jobs.find(
                      (item) => item.id === essay.jobId
                    );

                    return (
                      <button
                        key={essay.id}
                        className={`answer-list-item ${
                          selectedEssayJobId === essay.jobId
                            ? "active"
                            : ""
                        }`}
                        onClick={() => handleEssayJobChange(essay.jobId)}
                      >
                        <strong>
                          {job?.company ?? "삭제된 채용공고"}
                        </strong>
                        <span>{job?.position}</span>
                        <span>{essay.questions.length}개 문항</span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* 오른쪽 기업별 자기소개서 상세 */}
            <div className="answer-detail">
              {activeCompanyEssay ? (
                <>
                  <div className="company-detail-header">
                    <div>
                      <h3>
                        {activeEssayJob?.company ?? "삭제된 채용공고"}
                      </h3>
                      <p>{activeEssayJob?.position}</p>
                      <span className="character-count">
                        전체 {activeCompanyEssay.questions.length}개 문항
                      </span>
                    </div>

                    <button
                      className="primary-button"
                      onClick={() => {
                        if (!confirmDiscardEssay()) return;
                        setEditingQuestionId(null);
                        setSelectedLibraryAnswerId("");
                        setNewQuestion({
                          question: "",
                          answer: "",
                        });
                        setIsQuestionFormOpen(true);
                      }}
                    >
                      + 문항 추가
                    </button>
                  </div>

                  {/* 문항 등록 및 수정 폼 */}
                  {isQuestionFormOpen && (
                    <div className="question-form">
                      <h4>
                        {editingQuestionId ? "문항 수정" : "새 문항 추가"}
                      </h4>

                      <div className="form-field">
                        <label>자기소개서 문항</label>
                        <textarea
                          value={newQuestion.question}
                          onChange={(e) =>
                            setNewQuestion({
                              ...newQuestion,
                              question: e.target.value,
                            })
                          }
                          placeholder="자기소개서 문항을 입력하세요."
                          rows={3}
                        />
                      </div>

                      <div className="form-field">
                        <label>답변 보관함에서 불러오기</label>

                        <div className="library-import">
                          <select
                            value={selectedLibraryAnswerId}
                            onChange={(e) =>
                              setSelectedLibraryAnswerId(e.target.value)
                            }
                          >
                            <option value="">
                              답변을 선택하세요.
                            </option>

                            {answerLibrary.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.title} ({item.category})
                              </option>
                            ))}
                          </select>

                          <button
                            onClick={handleCopyLibraryAnswer}
                            disabled={!selectedLibraryAnswerId}
                          >
                            불러오기
                          </button>
                        </div>
                      </div>

                      <div className="form-field">
                        <label>답변</label>
                        <textarea
                          value={newQuestion.answer}
                          onChange={(e) =>
                            setNewQuestion({
                              ...newQuestion,
                              answer: e.target.value,
                            })
                          }
                          placeholder="답변을 입력하세요."
                          rows={8}
                        />

                        <span className="character-count">
                          공백 포함 {newQuestion.answer.length}자 ·
                          공백 제외{" "}
                          {newQuestion.answer.replace(/\s/g, "").length}자
                        </span>
                      </div>

                      <div className="form-actions">
                        <button
                          onClick={() => {
                            if (confirmDiscardEssay()) resetQuestionForm();
                          }}
                        >
                          취소
                        </button>

                        <button onClick={handleSaveQuestion}>
                          {editingQuestionId ? "수정 완료" : "문항 저장"}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 등록된 자기소개서 문항 */}
                  <div className="question-list">
                    {activeCompanyEssay.questions.length === 0 ? (
                      <p className="empty-text">
                        등록된 문항이 없습니다.
                      </p>
                    ) : (
                      activeCompanyEssay.questions.map((question, index) => (
                        <div className="question-item" key={question.id}>
                          <div className="question-title">
                            <span>
                              {String(index + 1).padStart(2, "0")}
                            </span>
                            <h4>{question.question}</h4>
                          </div>

                          <div className="question-body">
                            {question.answer || "작성된 답변이 없습니다."}
                          </div>

                          <div className="answer-detail-footer">
                            <span className="character-count">
                              공백 포함 {question.answer.length}자 ·
                              공백 제외{" "}
                              {question.answer.replace(/\s/g, "").length}자
                            </span>

                            <div className="answer-actions">
                              <button
                                onClick={async () => {
                                  try {
                                    await navigator.clipboard.writeText(
                                      question.answer
                                    );
                                    alert("답변이 복사되었습니다.");
                                  } catch {
                                    alert("답변을 복사하지 못했습니다.");
                                  }
                                }}
                              >
                                복사
                              </button>

                              <button
                                onClick={() => {
                                  if (!confirmDiscardEssay()) return;
                                  handleEditQuestion(
                                    activeCompanyEssay.id,
                                    question
                                  );
                                  setSelectedLibraryAnswerId("");
                                  setIsQuestionFormOpen(true);
                                }}
                              >
                                수정
                              </button>

                              <button
                                onClick={() =>
                                  handleDeleteQuestion(
                                    activeCompanyEssay.id,
                                    question.id
                                  )
                                }
                              >
                                삭제
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </>
              ) : (
                <p className="empty-text">
                  자기소개서를 생성하거나 왼쪽 목록에서 선택해 주세요.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
