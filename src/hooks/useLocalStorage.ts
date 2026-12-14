
import { useEffect, useState } from "react";

// LocalStorage 데이터 조회 및 자동 저장을 관리하는 커스텀 훅
export function useLocalStorage<T>(
  key: string,
  initialValue: T,
  normalize?: (value: T) => T,
) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(key);

      if (saved === null) {
        return initialValue;
      }

      const parsed = JSON.parse(saved) as T;

      // 배열 데이터의 기본 형식 검증
      if (Array.isArray(initialValue) && !Array.isArray(parsed)) {
        throw new Error("Invalid data format");
      }

      return normalize ? normalize(parsed) : parsed;
    } catch (error) {
      console.error(`데이터 불러오기 실패: ${key}`, error);
      return initialValue;
    }
  });

  // 데이터가 변경될 때마다 자동 저장
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error(`데이터 저장 실패: ${key}`, error);
      alert("데이터를 저장하지 못했습니다.");
    }
  }, [key, value]);

  return [value, setValue] as const;
}
