# 웹뷰 템플릿 가이드

이 폴더에는 **네이티브 앱 웹뷰 환경**을 지원하기 위한 템플릿 파일들이 포함되어 있습니다.

> **이 폴더도 검사 대상입니다.** `optional/`는 `pnpm lint`(ESLint)와 `pnpm type-check`(내부적으로 `type-check:optional`)가 함께 도는 검증 대상입니다.
>
> 여기 파일들은 **복사된 뒤의 경로**(`@/shared/utils/webview/…` 등)로 서로를 참조하도록 작성돼 있어 제자리에서는 경로가 해석되지 않습니다. [`optional/tsconfig.json`](../tsconfig.json)의 `paths`가 그 복사 대상 경로를 현재 위치로 되돌려 매핑해 검사를 가능하게 합니다. 매핑 항목은 아래 [사용 방법](#사용-방법)의 복사 절차와 1:1로 대응합니다.
>
> 아래 절차대로 `src/` 아래에 복사하고 나면 import가 실제 위치와 맞으므로 **그 매핑은 더 이상 필요 없습니다** — 프로젝트로 옮기는 것은 이 폴더의 소스뿐이고, `optional/tsconfig.json`은 보일러플레이트에 그대로 둡니다. 웹뷰를 쓰지 않는 프로젝트는 `optional/`를 통째로 지우면 됩니다(남겨 두면 CI가 계속 검사합니다).

## 포함된 템플릿

### 1. utils/ - 웹뷰 유틸리티

| 파일명                              | 설명                                               |
| ----------------------------------- | -------------------------------------------------- |
| `webview-config.util.ts`            | 웹뷰 설정 상수 (타임아웃, 채널명 등)               |
| `is-web-view.util.ts`               | 웹뷰 환경 감지                                     |
| `ios-bridge-common.util.ts`         | iOS 브릿지 핵심 로직 (메시지 전송, 토큰 수신)      |
| `ios-bridge-wrapper.util.ts`        | iOS 브릿지 래퍼 (Android와 동일한 인터페이스 제공) |
| `webview-token.util.ts`             | 토큰 관리 (Android/iOS 통합)                       |
| `webview-navigation.util.ts`        | 웹뷰 네비게이션 (닫기, 네이티브 화면 이동)         |
| `open-external-link.util.ts`        | 외부 링크/소셜 채널/페이지 이동 처리               |
| `native-search.util.ts`             | 네이티브 앱 검색 기능 연동                         |
| `webview-broadcast-channel.util.ts` | 웹뷰 간 데이터 동기화 (BroadcastChannel)           |

### 2. lib/ - 라이브러리 확장

| 파일명             | 설명                                                                                         |
| ------------------ | -------------------------------------------------------------------------------------------- |
| `axios-webview.ts` | 웹뷰 토큰 전략(`webViewTokenStrategy`) + 환경별 전략 선택자 — 인터셉터·웹 전략은 정본에 있다 |

### 3. providers/ - 프로바이더

| 파일명                | 설명                                                 |
| --------------------- | ---------------------------------------------------- |
| `WebViewProvider.tsx` | 웹뷰 초기화 프로바이더 (Context, 브릿지, CSS 클래스) |

### 4. hooks/ - 커스텀 훅

| 파일명                        | 설명                                            |
| ----------------------------- | ----------------------------------------------- |
| `use-kakao-share.ts`          | 카카오톡 공유 (웹뷰에서 Web Share API fallback) |
| `use-network-status.ts`       | 네트워크 상태 감지 (online/offline)             |
| `use-webview-back-handler.ts` | Android 뒤로가기 버튼 핸들링                    |
| `use-webview-broadcast.ts`    | BroadcastChannel 메시지 수신 훅                 |

### 5. types/ - 타입 정의

| 파일명        | 설명                                                |
| ------------- | --------------------------------------------------- |
| `global.d.ts` | 웹뷰 전역 타입 정의 (Android/iOS 브릿지 인터페이스) |

---

## 사용 방법

### 필수 파일 (기본 웹뷰 기능)

#### 1단계: 웹뷰 유틸리티 복사

```bash
# optional/webview/utils/ 전체를 src/shared/utils/webview/로 복사
mkdir -p src/shared/utils/webview
cp -r optional/webview/utils/* src/shared/utils/webview/
```

#### 2단계: 타입 정의 복사

```bash
# optional/webview/types/global.d.ts를 src/shared/types/webview.d.ts로 복사
# (이 저장소는 글로벌 src/types/를 두지 않는다 — docs/02-architecture/폴더-구조.md)
cp optional/webview/types/global.d.ts src/shared/types/webview.d.ts
```

#### 3단계: 프로바이더 복사

```bash
# optional/webview/providers/ 전체를 src/app/providers/webview/로 복사
# (전역 Provider는 src/app/providers/ 아래에 둔다)
mkdir -p src/app/providers/webview
cp -r optional/webview/providers/* src/app/providers/webview/
```

#### 4단계: 프로바이더 적용

기존 [`src/app/providers/Providers.tsx`](../../src/app/providers/Providers.tsx)를 **통째로 바꾸지 말고** `WebViewProvider`만 가장 바깥에 덧댑니다. 실물에는 MswProvider·QueryProvider·ThemeProvider·Toaster와 auth 스토어 복원 effect가 이미 들어 있고, 이걸 잃으면 브랜드 컬러·토스트·목킹·로그인 상태 복원이 한꺼번에 사라집니다.

```diff
+ import { WebViewProvider } from "@/app/providers/webview";

  export const Providers = ({ children }: ProvidersProps) => {
    useEffect(() => {
      useAuthStore.persist.rehydrate();
    }, []);

    return (
+     <WebViewProvider>
        <MswProvider>
          <QueryProvider>
            <ThemeProvider customTokens={customThemeTokens} storageKey={THEME_STORAGE_KEY}>
              {children}
              <Toaster />
            </ThemeProvider>
          </QueryProvider>
        </MswProvider>
+     </WebViewProvider>
    );
  };
```

> `WebViewProvider`를 가장 바깥에 두는 이유: 브릿지 초기화와 웹뷰 CSS 클래스 부착이 하위 트리의 첫 렌더보다 앞서야 합니다.

#### 5단계: Axios 웹뷰 토큰 전략 연결

```bash
# 웹뷰 토큰 전략 복사
cp optional/webview/lib/axios-webview.ts src/shared/lib/
```

`src/shared/lib/axios.ts`는 **새로 만들지 말고 기존 파일을 유지**합니다.
인터셉터 배선(`setupAuthInterceptor`)·웹 전략(`webTokenStrategy`)·401 갱신 로직은 이미 정본에
있고, 복사한 파일은 거기에 **웹뷰 전략만 더합니다.** `axiosInstance`(named export)는
`src/entities`·`src/features`가 그대로 참조하므로 이름과 export 형태를 바꾸면 안 됩니다.

정본 맨 아래 배선 한 줄만 바꾸면 끝입니다.

```diff
  // src/shared/lib/axios.ts
+ import { getTokenStrategy } from "@/shared/lib/axios-webview";

- setupAuthInterceptor(axiosInstance, webTokenStrategy);
+ setupAuthInterceptor(axiosInstance, getTokenStrategy(webTokenStrategy));
```

`getTokenStrategy()`가 `isWebView()` 결과에 따라 웹뷰/웹 전략을 고릅니다.
웹 환경에서는 정본의 `webTokenStrategy`가 그대로 쓰이므로 웹 동작은 달라지지 않습니다.

> **웹 전략을 인자로 넘기는 이유** — `axios-webview.ts`가 정본에서 `webTokenStrategy`를 값으로 import하면
> 두 모듈이 런타임에 순환합니다. 정본이 모듈 평가 시점에 `getTokenStrategy(...)`를 호출하므로,
> 어떤 모듈이든 `axios-webview`를 정본보다 먼저 평가하면 부팅이 TDZ `ReferenceError`로 죽습니다.
> 인자로 받으면 웹뷰 파일은 정본에서 **타입만** 가져오면 되므로 순환 자체가 생기지 않습니다.

> 추가한 import의 위치는 `pnpm lint:fix`가 정렬합니다(simple-import-sort). 직접 맞추지 않아도 됩니다.

> **중요:** `webViewTokenStrategy.refreshAccessToken()`은 기본적으로 에러를 throw합니다.
> 반드시 프로젝트의 토큰 갱신 API에 맞게 구현하세요.

#### 6단계: 훅 복사 (선택)

```bash
# 필요한 훅만 개별 복사한다.
cp optional/webview/hooks/use-kakao-share.ts src/shared/hooks/
cp optional/webview/hooks/use-network-status.ts src/shared/hooks/
cp optional/webview/hooks/use-webview-back-handler.ts src/shared/hooks/
cp optional/webview/hooks/use-webview-broadcast.ts src/shared/hooks/
```

복사한 훅은 기존 `src/shared/hooks/index.ts`에 아래 export를 추가합니다. 정렬(알파벳 순)은
`pnpm lint:fix`가 맞춰 주므로 끝에 붙여 넣고 한 번 돌리면 됩니다.

(이 폴더에는 훅 배럴도 lib 배럴도 두지 않습니다 — `index.ts`를 함께 복사하면 `src/shared/hooks/index.ts`·
`src/shared/lib/index.ts` 같은 공용 배럴을 덮어써 빌드가 깨지기 때문입니다. 아래 스니펫이 그 자리를 대신합니다.)

```typescript
export { useKakaoShare } from "./use-kakao-share";
export { useNetworkStatus } from "./use-network-status";
export { useWebViewBackHandler } from "./use-webview-back-handler";
export { useWebViewBroadcast } from "./use-webview-broadcast";
```

---

## 주요 기능 사용 예시

### 웹뷰 환경 감지 (Context)

```tsx
import { useWebView } from "@/app/providers/webview";

function MyComponent() {
  const { isWebView, platform, isBridgeReady } = useWebView();

  if (!isWebView) {
    return <p>웹 환경입니다</p>;
  }

  return (
    <div>
      <p>플랫폼: {platform}</p>
      <p>브릿지 준비: {isBridgeReady ? "완료" : "대기중"}</p>
    </div>
  );
}
```

### 외부 링크 열기

```typescript
import { openExternalLink } from "@/shared/utils/webview";

const handleLink = () => {
  openExternalLink("https://example.com");
};
```

### 네이티브 화면 이동

```typescript
import { navigateToNativeScreen } from "@/shared/utils/webview";

// 네이티브 앱의 화면 코드를 전달
navigateToNativeScreen("AD00401");
```

### 웹뷰 닫기

```typescript
import { closeWebView } from "@/shared/utils/webview";

const handleClose = () => {
  closeWebView();
};
```

### 네이티브 검색 연동

```tsx
import { setupNativeSearchBridge } from "@/shared/utils/webview";
import { useRouter } from "next/navigation";

function SearchPage() {
  const router = useRouter();

  useEffect(() => {
    // 콜백으로 Next.js 라우터 사용 (풀 페이지 리로드 방지)
    const cleanup = setupNativeSearchBridge((keyword) => {
      router.push(`/search?q=${encodeURIComponent(keyword)}`);
    });
    return cleanup;
  }, [router]);
}
```

### 웹뷰 간 메시지 동기화

```tsx
import { useWebViewBroadcast } from "@/shared/hooks/use-webview-broadcast";
import { broadcastToOtherWebViews } from "@/shared/utils/webview";

function MyComponent() {
  // 메시지 수신
  useWebViewBroadcast((message) => {
    if (message.type === "post:create") {
      queryClient.invalidateQueries(["posts"]);
    }
  });

  // 메시지 전송
  const handleCreate = () => {
    broadcastToOtherWebViews({
      type: "post:create",
      timestamp: Date.now(),
      postId: 123,
    });
  };
}
```

### Android 뒤로가기 핸들링

```tsx
import { useWebViewBackHandler } from "@/shared/hooks/use-webview-back-handler";

function ModalPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  useWebViewBackHandler(() => {
    if (isModalOpen) {
      setIsModalOpen(false);
      return true; // 이벤트 소비됨
    }
    return false; // 기본 동작 (웹뷰 닫기)
  });
}
```

### 네트워크 상태 감지

```tsx
import { useNetworkStatus } from "@/shared/hooks/use-network-status";

function App() {
  const { isOnline } = useNetworkStatus();

  if (!isOnline) {
    return <p>인터넷 연결을 확인해주세요</p>;
  }
}
```

### 카카오톡 공유

```tsx
import { useKakaoShare } from "@/shared/hooks/use-kakao-share";

function ShareButton() {
  const { shareKakao, isKakaoReady } = useKakaoShare();

  const handleShare = () => {
    shareKakao({
      title: "공유 제목",
      description: "공유 설명",
      imageUrl: "https://example.com/image.jpg",
      link: {
        mobileWebUrl: "https://example.com",
        webUrl: "https://example.com",
      },
    });
    // 웹뷰 환경에서는 자동으로 Web Share API fallback
  };

  return (
    <button onClick={handleShare} disabled={!isKakaoReady}>
      카카오톡 공유
    </button>
  );
}
```

---

## 설정 커스터마이징

`webview-config.util.ts`에서 기본 설정을 변경할 수 있습니다:

```typescript
export const WEBVIEW_CONFIG = {
  /** iOS 브릿지 응답 타임아웃 (ms) */
  IOS_BRIDGE_TIMEOUT_MS: 8000,
  /** 카카오 SDK 초기화 타임아웃 (ms) */
  KAKAO_SDK_TIMEOUT_MS: 10000,
  /** BroadcastChannel 채널명 */
  BROADCAST_CHANNEL_NAME: "app-webview-sync",
} as const;
```

---

## 토큰 전략 패턴

`axios-webview.ts`는 `TokenStrategy` 인터페이스를 통해 웹뷰/웹 환경을 통합 관리합니다:

```typescript
interface TokenStrategy {
  getAccessToken: () => Promise<string | null>;
  refreshAccessToken: () => Promise<string | null>;
  onRefreshFailure: () => void;
}
```

| 전략                   | 환경         | 토큰 소스                                 |
| ---------------------- | ------------ | ----------------------------------------- |
| `webViewTokenStrategy` | 웹뷰 (앱 내) | 네이티브 브릿지                           |
| `webTokenStrategy`     | 웹 브라우저  | 쿠키 (`webAccessToken`/`webRefreshToken`) |

> 웹 브라우저 전략은 `src/proxy.ts`·`src/features/auth`와 동일한 쿠키를 씁니다.
> 다른 저장소(localStorage 등)로 바꾸면 프록시는 쿠키를 보고 인증됨으로 판단하는데
> 요청에는 토큰이 실리지 않아 `/login` ↔ `/` 리다이렉트 루프가 발생합니다.

`getTokenStrategy()`가 `isWebView()` 결과에 따라 자동 선택합니다.

> **필수 구현:** `webViewTokenStrategy.refreshAccessToken()`은 기본적으로 에러를 throw합니다. 프로젝트의 토큰 갱신 API 엔드포인트에 맞게 구현하세요.

---

## 트러블슈팅

### TypeScript 에러: "Property 'webkit' does not exist"

**해결:** `tsconfig.json`의 `include`가 `**/*.ts`를 포함하므로 `src/shared/types/webview.d.ts`는 별도 설정 없이 인식됩니다.
인식되지 않으면 include에 명시적으로 추가하세요.

```json
{
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", "src/shared/types/**/*.d.ts"]
}
```

### iOS 브릿지 타임아웃 에러 (BridgeTimeoutError)

iOS 브릿지 응답이 지정 시간 내에 도착하지 않으면 `BridgeTimeoutError`가 발생합니다.
앱 백그라운드 전환, 콜드 스타트 지연 등의 상황에서 발생할 수 있습니다.

```typescript
import { BridgeTimeoutError } from "@/shared/utils/webview";

try {
  const token = await getWebViewToken();
} catch (error) {
  if (error instanceof BridgeTimeoutError) {
    // 사용자에게 재시도 안내
  }
}
```

### ESLint 에러: 상대경로 사용 금지

이 저장소는 ESLint 9 flat config를 씁니다. `optional/**`는 `eslint.config.mjs`의 `ignores`에서 빠져 **린트 대상**이므로, 이 폴더의 파일도 상대경로(`../`) 금지 규칙을 그대로 적용받습니다.

템플릿 파일은 **복사 후 최종 위치**(`src/shared/utils/webview/`, `src/shared/lib/`, `src/shared/hooks/`, `src/app/providers/webview/`) 기준의
절대경로(`@/`)로 작성되어 있습니다. 다른 위치로 복사한다면 import 경로를 함께 바꿔야 하고, 새 경로를 `optional/tsconfig.json`의 `paths`에도 반영해야 타입체크가 통과합니다.

### 웹뷰에서 토큰을 받아오지 못함

1. 네이티브 앱 브릿지 구현 확인
2. Android: `window.AndroidBridge.getToken()` 존재 여부
3. iOS: `window.webkit.messageHandlers.iosBridge` 존재 여부

---

## 상세 문서

웹뷰 설정의 정본 가이드는 이 문서입니다. API별 사용법은 위의
[사용 방법](#사용-방법)·[주요 기능 사용 예시](#주요-기능-사용-예시) 섹션을 참고하세요.

프로젝트 전반의 구성(설치, 환경 변수, 폴더 구조 등)은 저장소
[README](../../README.md)를 참고하세요.
