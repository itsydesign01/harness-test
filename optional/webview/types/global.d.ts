/**
 * 웹뷰 전역 타입 정의
 *
 * @description
 * Android/iOS 웹뷰 환경의 브릿지 인터페이스를 Window 객체에 추가합니다.
 * 이 파일은 TypeScript 컴파일러가 자동으로 인식합니다.
 *
 * 프로젝트에 맞게 브릿지 메서드를 추가/수정하세요.
 */

/**
 * Android 브릿지 인터페이스
 */
interface AndroidBridge {
  /** 액세스 토큰 가져오기 */
  getToken: () => string;

  /** 리프레시 토큰 가져오기 */
  getRefreshToken: () => string;

  /** 웹뷰 닫기 */
  closeWebView: () => void;

  /**
   * 네이티브 화면 이동
   * @param screenCode - 이동할 화면 코드
   */
  navigateToScreen: (screenCode: string) => void;

  /**
   * 외부 링크 열기
   * @param url - 열 URL
   */
  openExternal: (url: string) => void;

  /**
   * 소셜 채널 이동 (인스타그램, 유튜브 등)
   * @param url - 이동할 URL
   */
  socialChannelMove: (url: string) => void;

  /**
   * 네이티브 앱 내 페이지 이동
   * @param url - 이동할 URL
   */
  pageMove: (url: string) => void;

  /** 개인정보처리방침 페이지 이동 */
  privacyPolicyMove: () => void;

  /** 이용약관 페이지 이동 */
  termsServiceMove: () => void;
}

/**
 * iOS 브릿지 인터페이스 (Promise 기반)
 */
interface IOSBridge {
  /** 액세스 토큰 가져오기 */
  getToken: () => Promise<string | null>;

  /** 리프레시 토큰 가져오기 */
  getRefreshToken: () => Promise<string | null>;

  /** 웹뷰 닫기 */
  closeWebView: () => void;

  /**
   * 네이티브 화면 이동
   * @param screenCode - 이동할 화면 코드
   */
  navigateToScreen: (screenCode: string) => void;

  /**
   * 외부 링크 열기
   * @param url - 열 URL
   */
  openExternal: (url: string) => void;

  /**
   * 소셜 채널 이동 (인스타그램, 유튜브 등)
   * @param url - 이동할 URL
   */
  socialChannelMove: (url: string) => void;

  /**
   * 네이티브 앱 내 페이지 이동
   * @param url - 이동할 URL
   */
  pageMove: (url: string) => void;

  /** 개인정보처리방침 페이지 이동 */
  privacyPolicyMove: () => void;

  /** 이용약관 페이지 이동 */
  termsServiceMove: () => void;
}

/**
 * iOS WebKit 메시지 핸들러 인터페이스
 */
interface WebKitMessageHandlers {
  /** iOS 브릿지 메시지 핸들러 */
  iosBridge?: {
    postMessage: (message: unknown) => void;
  };

  /** 외부 링크 열기 메시지 핸들러 (레거시) */
  openExternal?: {
    postMessage: (message: unknown) => void;
  };
}

/**
 * iOS WebKit 인터페이스
 */
interface WebKit {
  messageHandlers: WebKitMessageHandlers;
}

/**
 * Android 레거시 브릿지 인터페이스 (하위 호환성)
 */
interface Android {
  /**
   * 외부 링크 열기 (레거시)
   * @param url - 열 URL
   */
  openExternal: (url: string) => void;
}

/**
 * Window 인터페이스 확장
 */
declare global {
  interface Window {
    /** Android 브릿지 (동기 방식) */
    AndroidBridge?: AndroidBridge;

    /** iOS 브릿지 래퍼 (Promise 방식) - ios-bridge-wrapper.util.ts에서 생성 */
    IOSBridge?: IOSBridge;

    /** iOS WebKit 메시지 핸들러 */
    webkit?: WebKit;

    /** Android 레거시 브릿지 (하위 호환성) */
    Android?: Android;

    /** 카카오 SDK (선택적) */
    Kakao?: {
      init: (appKey: string) => void;
      isInitialized: () => boolean;
      Share: {
        sendDefault: (settings: unknown) => void;
      };
    };
  }
}

export {};
