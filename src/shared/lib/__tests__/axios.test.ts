/**
 * axios 인터셉터 — 401 토큰 갱신 경로 검증
 *
 * 이 저장소에서 가장 복잡하고 회귀 비용이 큰 코드다. 갱신 래치(isRefreshing)·대기열
 * (failedQueue)·재진입 마커(_retry)·외부 오리진 차단이 얽혀 있고, 깨지면 로그인 무한 루프나
 * 영원히 pending 되는 요청으로 나타난다.
 *
 * axios 모듈을 스텁하지 않는다 — 인터셉터 자체가 검증 대상이므로 스텁하면 검증하려던 코드를
 * 그대로 우회하게 된다. 대신 MSW가 네트워크 경계에서 응답을 만든다.
 *
 * jsdom URL을 /login으로 두는 이유: 갱신 실패 경로에서 redirectToLogin()이 호출되는데,
 * 현재 경로가 이미 /login이면 조기 반환한다. jsdom이 지원하지 않는 내비게이션을 피한다.
 *
 * @vitest-environment-options { "url": "http://localhost:3000/login" }
 */
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";

import { API_ENDPOINTS } from "@/shared/constants";
import { axiosInstance } from "@/shared/lib/axios";
import { useAuthStore } from "@/shared/stores";
import { deleteAllAuthCookies, getCookie, setCookie } from "@/shared/utils/cookie.util";

import { apiPath, apiSuccess, mockUser } from "@/mocks/handlers";
import { server } from "@/mocks/node";

const ME_PATH = apiPath(API_ENDPOINTS.AUTH.ME);
const REFRESH_PATH = apiPath(API_ENDPOINTS.AUTH.REFRESH);
const EXTERNAL_URL = "https://files.example.com/upload";

describe("axios 인터셉터 — 401 토큰 갱신", () => {
  beforeEach(() => {
    deleteAllAuthCookies();
    useAuthStore.getState().reset();
    setCookie("webAccessToken", "stale-token");
    setCookie("webRefreshToken", "stale-refresh");
  });

  it("동시에 401을 받은 요청 두 건이 갱신을 한 번만 호출한다", async () => {
    let refreshCount = 0;
    let meCount = 0;

    server.use(
      http.get(ME_PATH, () => {
        meCount += 1;
        // 최초 두 건만 401 — 갱신 후 재시도는 통과시킨다.
        return meCount <= 2 ? new HttpResponse(null, { status: 401 }) : apiSuccess(mockUser);
      }),
      http.post(REFRESH_PATH, () => {
        refreshCount += 1;
        return apiSuccess({ accessToken: "fresh-token", refreshToken: "fresh-refresh" });
      })
    );

    const responses = await Promise.all([
      axiosInstance.get(API_ENDPOINTS.AUTH.ME),
      axiosInstance.get(API_ENDPOINTS.AUTH.ME),
    ]);

    expect(refreshCount).toBe(1);
    expect(responses).toHaveLength(2);
  });

  it("갱신에 성공하면 새 토큰을 쿠키에 저장하고 원래 요청을 새 토큰으로 재시도한다", async () => {
    const seenAuthHeaders: (string | null)[] = [];

    server.use(
      http.get(ME_PATH, ({ request }) => {
        const authorization = request.headers.get("Authorization");
        seenAuthHeaders.push(authorization);
        return authorization === "Bearer fresh-token" ? apiSuccess(mockUser) : new HttpResponse(null, { status: 401 });
      }),
      http.post(REFRESH_PATH, () => apiSuccess({ accessToken: "fresh-token", refreshToken: "fresh-refresh" }))
    );

    const { data } = await axiosInstance.get(API_ENDPOINTS.AUTH.ME);

    expect(data.data).toEqual(mockUser);
    expect(getCookie("webAccessToken")).toBe("fresh-token");
    expect(getCookie("webRefreshToken")).toBe("fresh-refresh");
    expect(seenAuthHeaders).toEqual(["Bearer stale-token", "Bearer fresh-token"]);
  });

  it("갱신에 실패하면 인증 쿠키를 지우고 인증 스토어를 초기화한다", async () => {
    server.use(
      http.get(ME_PATH, () => new HttpResponse(null, { status: 401 })),
      http.post(REFRESH_PATH, () => new HttpResponse(null, { status: 401 }))
    );

    useAuthStore.getState().login();

    // 호출부 분기가 깨지지 않도록 원래 401 AxiosError가 그대로 전파돼야 한다.
    await expect(axiosInstance.get(API_ENDPOINTS.AUTH.ME)).rejects.toMatchObject({
      response: { status: 401 },
    });

    expect(getCookie("webAccessToken")).toBeNull();
    expect(getCookie("webRefreshToken")).toBeNull();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  it("API 오리진 밖 요청에는 토큰을 붙이지 않고 401을 받아도 갱신하지 않는다", async () => {
    let refreshCount = 0;
    let externalAuthHeader: string | null = "미기록";

    server.use(
      http.put(EXTERNAL_URL, ({ request }) => {
        externalAuthHeader = request.headers.get("Authorization");
        return new HttpResponse(null, { status: 401 });
      }),
      http.post(REFRESH_PATH, () => {
        refreshCount += 1;
        return apiSuccess({ accessToken: "fresh-token", refreshToken: "fresh-refresh" });
      })
    );

    // presigned URL 업로드처럼 인스턴스를 재사용해 제3자 호스트를 호출하는 상황.
    await expect(axiosInstance.put(EXTERNAL_URL, { file: "dummy" })).rejects.toMatchObject({
      response: { status: 401 },
    });

    expect(externalAuthHeader).toBeNull();
    expect(refreshCount).toBe(0);
    // 우리 쿠키는 그대로 남아야 한다 — 남의 401로 로그아웃되면 안 된다.
    expect(getCookie("webAccessToken")).toBe("stale-token");
  });
});

describe("axios 인터셉터 — 호출부 Authorization 보존", () => {
  beforeEach(() => {
    deleteAllAuthCookies();
    setCookie("webAccessToken", "cookie-token");
  });

  // AxiosHeaders는 호출부가 쓴 대소문자를 키로 그대로 보존한다. 가드가 `.Authorization`
  // 프로퍼티 접근이면 소문자로 넘긴 헤더를 못 보고 덮어써, 호출부 자격증명이 조용히
  // 사용자 토큰으로 바뀐다(presigned URL·외부 Basic 인증에서 실제로 문제가 된다).
  it.each([
    ["대문자", "Authorization"],
    ["소문자", "authorization"],
  ])("호출부가 %s 표기로 지정한 헤더를 덮어쓰지 않는다", async (_label, headerKey) => {
    let seenAuthorization: string | null = null;

    server.use(
      http.get(ME_PATH, ({ request }) => {
        seenAuthorization = request.headers.get("Authorization");
        return apiSuccess(mockUser);
      })
    );

    await axiosInstance.get(API_ENDPOINTS.AUTH.ME, { headers: { [headerKey]: "Basic CALLER" } });

    expect(seenAuthorization).toBe("Basic CALLER");
  });
});
