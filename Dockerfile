# syntax=docker/dockerfile:1.7
#
# Next.js 16 standalone 이미지.
#
# .github/workflows/deploy.yaml이 이 파일을 빌드한다. standalone 산출물(.next/standalone)은
# NEXT_OUTPUT=standalone일 때만 생성되므로(next.config.mjs 참고) build 단계에 그 값을 넘긴다.
#
# @itandsy/design-system은 GitHub Packages의 비공개 패키지다. 정본 인증 경로는
# 패키지 설정(Package settings → Manage Actions access)에서 저장소에 Read 권한을 주는 것이고,
# 그게 어려운 경우에만 read:packages 토큰을 BuildKit secret(ghcr_token)으로 넘긴다.
#
#   docker build --secret id=ghcr_token,env=GHCR_TOKEN \
#     --build-arg NEXT_OUTPUT=standalone \
#     --build-arg NEXT_PUBLIC_API_BASE_URL=https://api.example.com/api/v1 .

FROM node:22-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
# packageManager 필드(pnpm@11.9.0)를 그대로 따르게 한다 — 버전을 여기서 고정하지 않는다.
RUN corepack enable

# ─── 의존성 설치 ───────────────────────────────────────────────
FROM base AS deps
WORKDIR /app

# lockfile·workspace 설정까지 함께 복사해야 --frozen-lockfile과 allowBuilds가 동작한다.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./

RUN --mount=type=secret,id=ghcr_token \
    if [ -s /run/secrets/ghcr_token ]; then \
      echo "//npm.pkg.github.com/:_authToken=$(cat /run/secrets/ghcr_token)" >> /root/.npmrc; \
    fi && \
    pnpm install --frozen-lockfile && \
    rm -f /root/.npmrc

# ─── 빌드 ──────────────────────────────────────────────────────
FROM base AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# NEXT_PUBLIC_* 는 빌드 타임에 번들로 인라인된다 — 런타임 환경변수로는 바꿀 수 없다.
ARG NEXT_PUBLIC_API_BASE_URL
ARG NEXT_PUBLIC_BASE_PATH=""
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_OUTPUT=standalone
ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_BASE_URL \
    NEXT_PUBLIC_BASE_PATH=$NEXT_PUBLIC_BASE_PATH \
    NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_OUTPUT=$NEXT_OUTPUT \
    NEXT_TELEMETRY_DISABLED=1

RUN pnpm build

# ─── 실행 ──────────────────────────────────────────────────────
FROM base AS runner
WORKDIR /app

ARG NEXT_PUBLIC_BASE_PATH=""
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    NEXT_PUBLIC_BASE_PATH=$NEXT_PUBLIC_BASE_PATH

# root로 서비스하지 않는다.
RUN addgroup -g 1001 -S nodejs && adduser -S nextjs -u 1001

# standalone은 server.js와 추적된 node_modules만 담는다. public/과 .next/static은 별도로 복사해야 한다.
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000

# src/app/api/health/route.ts — 프로세스 생존만 확인한다(외부 의존성 상태는 넣지 않는다).
HEALTHCHECK --interval=30s --timeout=3s --start-period=20s --retries=3 \
  CMD ["node", "-e", "const p=process.env.NEXT_PUBLIC_BASE_PATH||'';const port=process.env.PORT||3000;fetch('http://127.0.0.1:'+port+p+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]

CMD ["node", "server.js"]
