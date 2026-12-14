
import type { Job } from "../types";

// 채용공고 마감일까지 남은 날짜 계산
export function getDDay(
  deadline: string,
  deadlineType: Job["deadlineType"],
) {
  // 날짜가 지정되지 않는 채용 유형 처리
  if (deadlineType === "상시채용") {
    return "상시채용";
  }

  if (deadlineType === "채용 시 마감") {
    return "채용 시 마감";
  }

  if (!deadline) {
    return "마감일 미정";
  }

  // 오늘 날짜와 마감일의 차이를 일수로 계산
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const deadlineDate = new Date(`${deadline}T00:00:00`);

  const diffTime = deadlineDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays > 0) {
    return `D-${diffDays}`;
  }

  if (diffDays === 0) {
    return "D-DAY";
  }

  return "마감";
}
