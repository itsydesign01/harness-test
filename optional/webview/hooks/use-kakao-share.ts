/**
 * 카카오톡 공유 커스텀 훅
 *
 * @description
 * 웹/웹뷰 환경에서 카카오톡 공유 기능을 제공합니다.
 * - 웹 환경: Kakao SDK 사용
 * - 웹뷰 환경: 네이티브 공유 기능 사용 (개발 필요시)
 *
 * @usage
 * ```tsx
 * import { useKakaoShare } from "@/shared/hooks/use-kakao-share";
 *
 * function ShareButton() {
 *   const { shareKakao, isKakaoReady } = useKakaoShare();
 *
 *   const handleShare = () => {
 *     shareKakao({
 *       title: "공유 제목",
 *       description: "공유 설명",
 *       imageUrl: "https://example.com/image.jpg",
 *       link: {
 *         mobileWebUrl: "https://example.com",
 *         webUrl: "https://example.com",
 *       },
 *     });
 *   };
 *
 *   return (
 *     <button onClick={handleShare} disabled={!isKakaoReady}>
 *       카카오톡 공유
 *     </button>
 *   );
 * }
 * ```
 */

"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

import { isWebView } from "@/shared/utils/webview/is-web-view.util";

// 네이티브 브릿지는 문서 로드 전에 주입되어 런타임 중 바뀌지 않으므로 변경 통지가 없다.
// useSyncExternalStore를 쓰는 이유는 구독이 아니라, 서버/hydration 첫 렌더를 false로 고정해
// 클라이언트 전용 값을 mismatch 없이 읽기 위해서다.
const subscribeToWebViewEnv = (): (() => void) => () => void 0;

const getServerWebViewSnapshot = (): boolean => false;

/**
 * 카카오 공유 링크 설정
 */
interface KakaoShareLink {
  /**
   * 모바일 웹 URL
   */
  mobileWebUrl: string;

  /**
   * PC 웹 URL
   */
  webUrl: string;
}

/**
 * 카카오 공유 설정
 */
interface KakaoShareSettings {
  /**
   * 공유 제목
   */
  title: string;

  /**
   * 공유 설명
   */
  description: string;

  /**
   * 공유 이미지 URL
   */
  imageUrl: string;

  /**
   * 공유 링크
   */
  link: KakaoShareLink;

  /**
   * 버튼 제목 (선택)
   */
  buttonTitle?: string;
}

/**
 * 카카오 SDK 초기화
 *
 * @param appKey - 카카오 JavaScript 앱 키
 */
const initializeKakaoSDK = (appKey: string): void => {
  if (typeof window === "undefined") {
    return;
  }

  // 이미 초기화되었으면 스킵
  if (window.Kakao?.isInitialized()) {
    console.info("[useKakaoShare] Kakao SDK 이미 초기화됨");
    return;
  }

  // Kakao SDK가 로드되지 않았으면 경고
  if (!window.Kakao) {
    console.warn("[useKakaoShare] Kakao SDK가 로드되지 않았습니다.");
    return;
  }

  try {
    window.Kakao.init(appKey);
    console.info("[useKakaoShare] Kakao SDK 초기화 완료");
  } catch (error) {
    console.error("[useKakaoShare] Kakao SDK 초기화 실패:", error);
  }
};

/**
 * 카카오톡 공유 훅
 *
 * @param appKey - 카카오 JavaScript 앱 키 (선택, 환경변수 사용 권장)
 * @returns 카카오 공유 함수 및 상태
 */
export function useKakaoShare(appKey?: string) {
  const isWebViewEnv = useSyncExternalStore(subscribeToWebViewEnv, isWebView, getServerWebViewSnapshot);
  const [isSdkReady, setIsSdkReady] = useState(false);

  // 웹뷰에서는 SDK 없이 네이티브 공유(Web Share API)를 쓰므로 SDK 로드를 기다릴 필요가 없다
  const isKakaoReady = isWebViewEnv || isSdkReady;

  useEffect(() => {
    // 웹뷰 환경에서는 Kakao SDK 사용하지 않음
    if (isWebViewEnv) {
      console.info("[useKakaoShare] 웹뷰 환경 감지, Kakao SDK 초기화 생략");
      return;
    }

    // 앱 키 가져오기 (파라미터 > 환경변수)
    const kakaoAppKey = appKey || process.env.NEXT_PUBLIC_KAKAO_APP_KEY;

    if (!kakaoAppKey) {
      console.warn(
        "[useKakaoShare] Kakao 앱 키가 설정되지 않았습니다. NEXT_PUBLIC_KAKAO_APP_KEY 환경변수를 확인하세요."
      );
      return;
    }

    // Kakao SDK 로드 대기
    const checkKakaoSDK = setInterval(() => {
      if (window.Kakao) {
        clearInterval(checkKakaoSDK);
        initializeKakaoSDK(kakaoAppKey);
        setIsSdkReady(true);
      }
    }, 100);

    // 10초 타임아웃
    const timeout = setTimeout(() => {
      clearInterval(checkKakaoSDK);
      if (!window.Kakao) {
        console.error("[useKakaoShare] Kakao SDK 로드 실패 (타임아웃)");
      }
    }, 10000);

    return () => {
      clearInterval(checkKakaoSDK);
      clearTimeout(timeout);
    };
  }, [appKey, isWebViewEnv]);

  /**
   * 카카오톡 공유하기
   *
   * @param settings - 공유 설정
   */
  const shareKakao = (settings: KakaoShareSettings): void => {
    if (!isKakaoReady) {
      console.warn("[useKakaoShare] Kakao SDK가 준비되지 않았습니다.");
      return;
    }

    // 웹뷰 환경에서는 Web Share API 또는 네이티브 브릿지 사용
    if (isWebViewEnv) {
      console.info("[useKakaoShare] 웹뷰 환경에서 카카오 공유 요청:", settings);

      // TODO: 네이티브 앱에서 카카오 공유 브릿지를 제공하는 경우 여기에 호출 추가
      // if (window.AndroidBridge?.shareKakao) {
      //   window.AndroidBridge.shareKakao(JSON.stringify(settings));
      //   return;
      // }

      // Web Share API fallback (대부분의 모바일 브라우저/웹뷰에서 지원)
      if (navigator.share) {
        navigator
          .share({
            title: settings.title,
            text: settings.description,
            url: settings.link.mobileWebUrl,
          })
          .catch((error) => {
            // 사용자가 공유를 취소한 경우 (AbortError)는 무시
            if (error.name !== "AbortError") {
              console.error("[useKakaoShare] Web Share API 실패:", error);
            }
          });
        return;
      }

      console.warn("[useKakaoShare] 웹뷰 환경에서 공유 기능을 사용할 수 없습니다.");
      return;
    }

    // 웹 환경에서 Kakao SDK 사용
    if (!window.Kakao?.Share) {
      console.error("[useKakaoShare] Kakao Share 기능을 사용할 수 없습니다.");
      return;
    }

    try {
      window.Kakao.Share.sendDefault({
        objectType: "feed",
        content: {
          title: settings.title,
          description: settings.description,
          imageUrl: settings.imageUrl,
          link: {
            mobileWebUrl: settings.link.mobileWebUrl,
            webUrl: settings.link.webUrl,
          },
        },
        buttons: [
          {
            title: settings.buttonTitle || "자세히 보기",
            link: {
              mobileWebUrl: settings.link.mobileWebUrl,
              webUrl: settings.link.webUrl,
            },
          },
        ],
      });

      console.info("[useKakaoShare] 카카오톡 공유 성공");
    } catch (error) {
      console.error("[useKakaoShare] 카카오톡 공유 실패:", error);
    }
  };

  return {
    /**
     * 카카오톡 공유 함수
     */
    shareKakao,

    /**
     * Kakao SDK 준비 여부
     */
    isKakaoReady,
  };
}
