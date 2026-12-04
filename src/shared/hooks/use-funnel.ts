"use client";

import { useCallback, useMemo, useState } from "react";

/**
 * 퍼널 훅 반환 타입
 */
export interface UseFunnelReturn<T extends string> {
  /** 현재 스텝 */
  currentStep: T;
  /** 다음 스텝으로 이동 */
  nextStep: () => void;
  /** 이전 스텝으로 이동 */
  prevStep: () => void;
  /** 특정 스텝으로 이동 */
  goToStep: (step: T) => void;
  /** 첫 번째 스텝인지 여부 */
  isFirstStep: boolean;
  /** 마지막 스텝인지 여부 */
  isLastStep: boolean;
  /** 현재 스텝 인덱스 (0부터 시작) */
  currentIndex: number;
  /** 전체 스텝 수 */
  totalSteps: number;
  /** 진행률 (0~100) */
  progress: number;
}

/**
 * 퍼널(단계별 UI) 관리 훅 (Funnel Hook)
 *
 * 회원가입, 온보딩, 결제 등의 단계별 UI를 관리합니다.
 *
 * ## 핵심 기능
 * 1. 스텝 이동: nextStep, prevStep, goToStep
 * 2. 상태 감지: isFirstStep, isLastStep
 * 3. 진행률 계산: progress (0~100)
 * 4. 타입 안전: 제네릭으로 스텝 이름 제한
 *
 * ## 사용 시나리오
 * - 회원가입: 약관 동의 → 정보 입력 → 인증 → 완료
 * - 온보딩: 소개 → 관심사 선택 → 프로필 설정
 * - 결제: 배송지 입력 → 결제 수단 → 최종 확인
 *
 * ## 설계 원칙
 * - 스텝 순서는 steps 배열의 순서를 따릅니다.
 * - nextStep은 마지막 스텝에서 호출해도 안전합니다 (이동하지 않음).
 * - prevStep은 첫 번째 스텝에서 호출해도 안전합니다 (이동하지 않음).
 * - steps가 비어 있으면 렌더할 스텝이 없으므로 Error를 던집니다.
 *   (아무것도 렌더되지 않는 빈 화면으로 조용히 넘어가지 않게 하기 위함)
 *
 * @param steps - 스텝 이름 배열 (순서대로, 최소 1개)
 * @param initialStep - 초기 스텝 (기본값: 첫 번째 스텝, steps에 없는 값이면 첫 번째 스텝으로 폴백)
 * @returns 퍼널 상태 및 제어 함수
 * @throws steps가 빈 배열일 때
 *
 * @example
 * // 회원가입 퍼널
 * type RegisterStep = "terms" | "info" | "verify" | "complete";
 *
 * const {
 *   currentStep,
 *   nextStep,
 *   prevStep,
 *   progress,
 *   isFirstStep,
 *   isLastStep,
 * } = useFunnel<RegisterStep>(["terms", "info", "verify", "complete"]);
 *
 * return (
 *   <div>
 *     <ProgressBar value={progress} />
 *
 *     {currentStep === "terms" && (
 *       <TermsForm onNext={nextStep} />
 *     )}
 *     {currentStep === "info" && (
 *       <InfoForm onNext={nextStep} onPrev={prevStep} />
 *     )}
 *     {currentStep === "verify" && (
 *       <VerifyForm onNext={nextStep} onPrev={prevStep} />
 *     )}
 *     {currentStep === "complete" && (
 *       <Complete />
 *     )}
 *
 *     <div>
 *       {!isFirstStep && <button onClick={prevStep}>이전</button>}
 *       {!isLastStep && <button onClick={nextStep}>다음</button>}
 *     </div>
 *   </div>
 * );
 *
 * @example
 * // 특정 스텝으로 점프
 * const { goToStep } = useFunnel(["step1", "step2", "step3"]);
 * goToStep("step3"); // step2를 건너뛰고 step3로 이동
 */
export const useFunnel = <T extends string>(steps: readonly T[], initialStep?: T): UseFunnelReturn<T> => {
  const [firstStep] = steps;
  // goToStep과 동일한 멤버십 검증 — steps에 없는 initialStep을 그대로 채택하면 currentIndex가
  // -1이 되어 음수 progress·isFirstStep/isLastStep 동시 false로 새기 때문에 firstStep으로 폴백한다.
  const [currentStep, setCurrentStep] = useState<T | undefined>(
    initialStep !== undefined && steps.includes(initialStep) ? initialStep : firstStep
  );

  // 현재 인덱스 계산
  const currentIndex = currentStep === undefined ? -1 : steps.indexOf(currentStep);

  // 다음 스텝으로 이동
  // 마지막 스텝이면 이동하지 않음 (안전)
  const nextStep = useCallback(() => {
    setCurrentStep((step) => {
      if (step === undefined) return step;
      return steps[steps.indexOf(step) + 1] ?? step;
    });
  }, [steps]);

  // 이전 스텝으로 이동
  // 첫 번째 스텝이면 이동하지 않음 (안전)
  const prevStep = useCallback(() => {
    setCurrentStep((step) => {
      if (step === undefined) return step;
      const prevIndex = steps.indexOf(step) - 1;
      return prevIndex < 0 ? step : (steps[prevIndex] ?? step);
    });
  }, [steps]);

  // 특정 스텝으로 이동
  const goToStep = useCallback(
    (step: T) => {
      if (steps.includes(step)) {
        setCurrentStep(step);
      }
    },
    [steps]
  );

  // 파생 상태 (메모이제이션)
  const derived = useMemo(
    () => ({
      isFirstStep: currentIndex === 0,
      isLastStep: currentIndex === steps.length - 1,
      totalSteps: steps.length,
      // 진행률: 0%(첫 스텝) ~ 100%(마지막 스텝)
      progress: steps.length <= 1 ? 100 : Math.round((currentIndex / (steps.length - 1)) * 100),
    }),
    [currentIndex, steps.length]
  );

  // 빈 steps는 호출 측 실수다 — 아무 스텝도 렌더되지 않는 빈 화면 대신 즉시 드러낸다.
  // 길이로 판정해야 마운트 후 steps가 비워지는 경우까지 덮는다(그때 currentStep에는
  // 직전 값이 남아 있어 undefined 검사로는 통과해 버린다).
  // 훅을 모두 호출한 뒤에 던져 훅 호출 순서를 깨지 않는다.
  if (steps.length === 0 || currentStep === undefined) {
    throw new Error("useFunnel: steps는 최소 한 개의 스텝을 포함해야 합니다.");
  }

  return {
    currentStep,
    nextStep,
    prevStep,
    goToStep,
    currentIndex,
    ...derived,
  };
};
