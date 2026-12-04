"use client";

import { useEffect, useEffectEvent, useRef } from "react";

/**
 * 전역 모달 스택 - 현재 열린 모달들의 ID를 순서대로 관리
 *
 * @example
 * ["modal-1701234567890-abc123", "modal-1701234590123-def456"]
 *        ↑ 첫 번째 모달              ↑ 두 번째 모달 (최상위)
 *
 * 스택 구조를 사용하여 중첩 모달을 지원:
 * - push: 모달 열릴 때 ID 추가
 * - pop: 뒤로 가기 시 최상위 모달만 제거
 */
const modalStack: string[] = [];

const removeFromModalStack = (modalId: string): void => {
  const index = modalStack.indexOf(modalId);
  if (index > -1) {
    modalStack.splice(index, 1);
  }
};

/**
 * 더미 히스토리 엔트리에 심는 마커 키 - 그 엔트리의 주인이 어느 모달인지 판별하는 데 쓴다
 */
const MODAL_HISTORY_STATE_KEY = "__modalHistoryId";

/**
 * 모달은 닫혔지만 더미 히스토리 엔트리가 아직 남아 있는 모달 ID 집합 (삽입 순서 = 히스토리 순서)
 *
 * 중첩 모달에서 아래쪽 모달이 먼저 닫히면 그 엔트리는 즉시 되돌릴 수 없다 —
 * 위 모달의 엔트리가 최상단이기 때문. 여기에 적어 두었다가 위 엔트리가 회수될 때 이어서 회수한다.
 */
const releasedEntryIds = new Set<string>();

/** 회수 대기 상한 - 회수 기회를 영영 얻지 못한 ID가 무한히 쌓이지 않게 한다 */
const MAX_RELEASED_ENTRIES = 16;

/** popstate가 오지 않는 예외 상황에서 회수 상태가 영구히 잠기지 않도록 두는 상한(ms) */
const RECLAIM_TIMEOUT_MS = 1000;

/**
 * 회수용 history.back()이 진행 중인지 여부
 *
 * 이 사이에 오는 popstate는 사용자의 뒤로 가기가 아니므로 어떤 모달도 닫으면 안 된다.
 */
let isReclaimingEntry = false;

/**
 * 히스토리 최상단 엔트리를 소유한 모달 ID (우리가 심은 엔트리가 아니면 null)
 *
 * Next의 App Router가 pushState를 패치해 내부 state(`__NA`·트리)를 병합해 주므로 마커는 그 위에
 * 얹혀 유지된다. 반대로 `router.push`로 쌓인 엔트리에는 마커가 없고(`preserveCustomHistoryState: false`),
 * `router.replace`처럼 Next가 현재 엔트리를 replaceState로 덮으면 마커가 사라진다.
 */
const readCurrentEntryId = (): string | null => {
  const state = window.history.state as Record<string, unknown> | null;
  const entryId = state?.[MODAL_HISTORY_STATE_KEY];
  return typeof entryId === "string" ? entryId : null;
};

/**
 * 최상단이 이미 닫힌 모달의 더미 엔트리면 되돌려 회수하고, 그 아래로 이어서 반복
 *
 * 매 단계마다 최상단 엔트리의 마커를 다시 확인하므로 우리가 심지 않은 엔트리는 절대 건드리지 않는다.
 * 모달이 열린 사이 `router.push` 등으로 새 엔트리가 쌓였다면 마커가 없어 아무 일도 하지 않는다 —
 * 사용자가 방금 이동한 화면에서 되튕기는 것보다 엔트리가 남는 쪽이 안전하다.
 */
const reclaimReleasedEntries = (): void => {
  if (isReclaimingEntry) return;

  const entryId = readCurrentEntryId();
  if (!entryId || !releasedEntryIds.has(entryId)) return;

  isReclaimingEntry = true;

  const settle = () => {
    isReclaimingEntry = false;
    releasedEntryIds.delete(entryId);
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
    settle();
  }, RECLAIM_TIMEOUT_MS);

  window.addEventListener(
    "popstate",
    () => {
      clearTimeout(timeoutId);
      settle();
      // 그 아래 엔트리도 이미 닫힌 모달의 것이면 이어서 회수
      reclaimReleasedEntries();
    },
    { once: true, signal: controller.signal }
  );

  window.history.back();
};

/**
 * 모달이 점유한 자원(스택 · sessionStorage · 히스토리 더미 엔트리)을 회수
 *
 * 모달이 열린 채 언마운트되는 경로에서도 반드시 호출되어야 히스토리 엔트리가 누수되지 않는다.
 * 더미 엔트리가 최상단이 아니면 즉시 되돌리지 않고 회수 대기 목록에 넣는다 (엔트리 누수 < 오내비게이션).
 *
 * @param modalId - 회수할 모달 ID
 * @param skipHistoryBack - true면 히스토리는 건드리지 않고 스택·sessionStorage만 정리
 */
const releaseModalEntry = (modalId: string, skipHistoryBack: boolean): void => {
  const hasPushedEntry = sessionStorage.getItem(`modal_${modalId}`) !== null;

  removeFromModalStack(modalId);
  sessionStorage.removeItem(`modal_${modalId}`);

  // 이미 정리됐거나(뒤로 가기로 소비됨) 되돌리기를 건너뛰는 모달은 히스토리를 건드리지 않는다
  if (!hasPushedEntry || skipHistoryBack) return;

  // 최상단이 아니면서 나중에 회수해 줄 주체(위에 남은 모달 · 진행 중인 회수 체인)도 없으면 포기한다
  const isOnTop = readCurrentEntryId() === modalId;
  if (!isOnTop && modalStack.length === 0 && !isReclaimingEntry) return;

  releasedEntryIds.add(modalId);
  if (releasedEntryIds.size > MAX_RELEASED_ENTRIES) {
    const oldestEntryId = releasedEntryIds.values().next().value;
    if (oldestEntryId !== undefined) releasedEntryIds.delete(oldestEntryId);
  }

  reclaimReleasedEntries();
};

/**
 * 모달 히스토리 관리 훅
 *
 * 브라우저의 "뒤로 가기" 버튼으로 모달을 닫을 수 있게 만드는 훅입니다.
 * 모바일 앱의 UX를 웹에서 구현합니다.
 *
 * ## 핵심 동작 원리
 *
 * 1. **모달 열림**: `window.history.pushState()`로 히스토리 항목 추가
 * 2. **뒤로 가기**: `popstate` 이벤트를 감지하여 모달만 닫기 (페이지 이동 X)
 * 3. **모달 직접 닫기**: `history.back()`으로 히스토리 정리
 *
 * ## 주요 기능
 *
 * - ✅ 중첩 모달 지원 (모달 위에 모달) — 아래 모달이 먼저 닫혀도 엔트리는 위 엔트리와 함께 회수된다
 * - ✅ sessionStorage로 새로고침에도 안전
 * - ✅ React Strict Mode 호환
 * - ✅ 메모리 누수 방지 (cleanup) — 모달이 열린 채 언마운트돼도 히스토리 엔트리를 회수
 *   (단, 모달 안에서 `router.push` 등으로 새 엔트리가 쌓인 뒤라면 되돌리기를 포기하고
 *    스택·sessionStorage만 정리한다 — 사용자가 방금 이동한 화면에서 되튕기지 않도록)
 *
 * @param isOpen - 모달이 열려있는지 여부
 * @param onClose - 모달을 닫는 콜백 함수
 * @param options - 옵션 객체
 * @param options.enabled - 히스토리 관리 활성화 여부 (기본값: true)
 * @param options.skipPushState - 모달이 열릴 때 pushState를 하지 않음 (기본값: false)
 *   → 사용 예: 뒤로 가기 감지만 필요한 Drawer 컴포넌트
 * @param options.skipHistoryBack - 모달이 닫힐 때 history.back()을 하지 않음 (기본값: false)
 *   → boolean 또는 함수로 전달 가능 (동적 제어)
 * @param options.cleanupPreviousModalHistory - skipPushState가 true인 경우, 이전 모달의 히스토리 항목을 정리할지 여부 (기본값: false)
 *   → 현재 미사용 (향후 확장용)
 *
 * @example
 * // 기본 사용법
 * const [isOpen, setIsOpen] = useState(false);
 * useModalHistory(isOpen, () => setIsOpen(false));
 *
 * @example
 * // Drawer 컴포넌트 (pushState 없이 뒤로 가기만 감지)
 * useModalHistory(isDrawerOpen, closeDrawer, {
 *   skipPushState: true
 * });
 *
 * @example
 * // 조건부 히스토리 관리
 * useModalHistory(isOpen, onClose, {
 *   skipHistoryBack: () => someCondition
 * });
 */
export const useModalHistory = (
  isOpen: boolean,
  onClose: () => void,
  options?: {
    enabled?: boolean;
    skipPushState?: boolean;
    skipHistoryBack?: boolean | (() => boolean);
    cleanupPreviousModalHistory?: boolean;
  }
) => {
  // 옵션 기본값 설정
  const enabled = options?.enabled ?? true;
  const skipPushState = options?.skipPushState ?? false;

  /**
   * 뒤로 가기 버튼으로 닫혔는지 여부를 추적
   *
   * 용도: 모달 닫힐 때 history.back()을 호출할지 결정
   * - true: 뒤로 가기로 닫힘 → history.back() 불필요
   * - false: X 버튼 등으로 직접 닫힘 → history.back() 호출 필요
   */
  const isClosingByBackButton = useRef(false);

  /**
   * 현재 모달의 고유 ID를 저장하는 ref
   *
   * 형식: "modal-{타임스탬프}-{랜덤문자열}"
   * 예: "modal-1701234567890-5k3j2x9a1"
   *
   * 용도:
   * - modalStack에서 현재 모달 식별
   * - sessionStorage 키로 사용
   */
  const modalIdRef = useRef<string | null>(null);

  /**
   * '열린 채 언마운트' 경로에서 예약한 정리가 아직 대기 중인지 여부
   *
   * isOpen이 유지된 재실행(Strict Mode 재마운트 · enabled/skipPushState 변경)과
   * 실제 닫힘·언마운트를 구분하는 데 사용 —
   * effect가 다시 실행되면 false로 꺼져 예약된 정리가 취소된다.
   */
  const hasPendingRelease = useRef(false);

  // onClose·skipHistoryBack은 비반응형(Effect Event) — 최신 값을 쓰되 effect를 재실행시키지 않는다
  const handleClose = useEffectEvent(() => {
    onClose();
  });
  const resolveSkipHistoryBack = useEffectEvent((): boolean => {
    const skipHistoryBack = options?.skipHistoryBack;
    return typeof skipHistoryBack === "function" ? skipHistoryBack() : (skipHistoryBack ?? false);
  });

  useEffect(() => {
    // 모달이 여전히 열려 있다면 직전 cleanup은 실제 닫힘이 아니다 (Strict Mode 재마운트 ·
    // enabled/skipPushState 변경에 의한 재실행) → 예약된 회수를 취소하고 기존 등록을 재사용한다.
    // enabled 가드보다 먼저 실행해야 enabled가 꺼지는 재실행에서도 취소가 도달해,
    // 화면에 열려 있는 모달의 엔트리를 history.back()으로 회수해 버리지 않는다.
    if (isOpen) {
      hasPendingRelease.current = false;
    }

    // 훅이 비활성화되면 아무것도 하지 않음
    if (!enabled) {
      return;
    }

    // ========================================
    // 모달 열림 처리
    // ========================================
    if (isOpen) {
      // skipPushState가 false일 때만 히스토리 추가
      if (!skipPushState) {
        // React Strict Mode 대응: 중복 등록 방지
        if (modalIdRef.current && modalStack.includes(modalIdRef.current)) {
          // 이미 등록된 모달 → 아무것도 하지 않음
          // Strict Mode에서는 useEffect가 2번 실행되므로 필요
        } else {
          // ========================================
          // 신규 모달 등록 프로세스
          // ========================================

          // 1. 고유 ID 생성 (타임스탬프 + 랜덤 문자열)
          const modalId = `modal-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
          modalIdRef.current = modalId;

          // 2. 전역 스택에 추가 (중첩 모달 관리용)
          modalStack.push(modalId);

          // 3. sessionStorage에 저장 (새로고침에도 안전)
          // 브라우저 새로고침 시에도 모달 상태를 추적할 수 있음
          sessionStorage.setItem(`modal_${modalId}`, "open");

          // 4. 브라우저 히스토리에 가짜 항목 추가
          // state에 모달 ID 마커를 심어, 나중에 이 엔트리가 아직 최상단인지 판별한다.
          // 기존 state를 펼쳐 Next 내부 키(__NA 등)를 보존해야 한다 — 초기 마운트부터 열린
          // 모달은 AppRouter의 pushState 패치가 설치되기 전에 실행되어 병합을 못 받고,
          // __NA가 없는 엔트리로 돌아오면 Next가 전체 페이지를 리로드한다.
          window.history.pushState({ ...window.history.state, [MODAL_HISTORY_STATE_KEY]: modalId }, "");
        }
      }

      // 뒤로 가기 플래그 초기화 (모달이 열린 상태에서는 항상 false)
      isClosingByBackButton.current = false;
    }

    /**
     * popstate 이벤트 핸들러
     *
     * 브라우저의 뒤로 가기/앞으로 가기 버튼을 누르면 발생
     *
     * 주요 역할:
     * 1. 페이지 이동 대신 모달만 닫기
     * 2. 중첩 모달 중 최상위만 닫기
     * 3. sessionStorage 정리
     */
    const handlePopState = () => {
      // 회수용 되돌리기가 만든 popstate는 사용자의 뒤로 가기가 아니다 → 어떤 모달도 닫지 않는다
      if (isReclaimingEntry) return;

      // ========================================
      // Case 1: skipPushState 모드
      // ========================================
      // pushState를 하지 않았으므로 단순히 모달만 닫기
      if (skipPushState) {
        if (isOpen) {
          isClosingByBackButton.current = true;
          handleClose();
        }
        return;
      }

      // ========================================
      // Case 2: 일반 모드 (pushState 사용)
      // ========================================
      const modalId = modalIdRef.current;
      if (!modalId) return;

      // 최상위가 아니면 무시 (하위 모달은 뒤로 가기로 닫히지 않음)
      if (modalStack[modalStack.length - 1] !== modalId) return;

      // sessionStorage에서 모달 상태 확인
      if (!sessionStorage.getItem(`modal_${modalId}`)) return;

      // ========================================
      // 모달 닫기 프로세스
      // ========================================

      // 1. 스택에서 제거
      removeFromModalStack(modalId);

      // 2. 모달이 열려있다면 닫기
      if (isOpen) {
        isClosingByBackButton.current = true; // 뒤로 가기로 닫힘을 표시
        sessionStorage.removeItem(`modal_${modalId}`); // 저장소 정리
        modalIdRef.current = null; // ID 초기화
        handleClose(); // 실제 모달 닫기 (부모 컴포넌트의 setState 호출)
      }

      // 이 뒤로 가기로 최상단이 된 엔트리가 이미 닫힌 모달의 것이면 이어서 회수
      reclaimReleasedEntries();
    };

    // popstate 이벤트 리스너 등록
    window.addEventListener("popstate", handlePopState);

    // ========================================
    // Cleanup 함수 (useEffect 종료 시 실행)
    // ========================================
    return () => {
      // 1. 이벤트 리스너 제거 (메모리 누수 방지)
      window.removeEventListener("popstate", handlePopState);

      const modalId = modalIdRef.current;

      // 등록된 모달이 없거나, 뒤로 가기로 닫혀 popstate 핸들러가 이미 정리한 경우 → 할 일 없음
      if (!modalId || isClosingByBackButton.current) {
        return;
      }

      const skipHistoryBack = resolveSkipHistoryBack();

      // ========================================
      // 자원 회수 (X 버튼으로 닫힘 · 열린 채 언마운트 모두 포함)
      // ========================================
      // 회수를 마이크로태스크로 미루는 이유: '열린 채 언마운트'와 Strict Mode의 즉시 재마운트가
      // cleanup → effect로 모양이 같아 cleanup 시점에는 구분할 수 없다.
      // 재마운트라면 effect 본문이 예약을 취소한다.
      // (modalIdRef를 여기서 비우지 않는 것도 같은 이유 — 재마운트 시 같은 ID를 재사용해야
      //  중복 등록·중복 pushState가 생기지 않는다)
      hasPendingRelease.current = true;

      queueMicrotask(() => {
        if (!hasPendingRelease.current) return;

        hasPendingRelease.current = false;
        modalIdRef.current = null;
        releaseModalEntry(modalId, skipHistoryBack);
      });
    };
  }, [isOpen, enabled, skipPushState]);
};
