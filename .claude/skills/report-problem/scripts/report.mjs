#!/usr/bin/env node
// 하네스·디자인 시스템 문제 한 건을 OpenTelemetry 수집기로 보낸다. 지표 대시보드의 "보고된 문제" 표에 쌓인다.
// 사용: node report.mjs --by agent|user --target ds|harness --skill <스킬|none> --kind <종류> --summary "<한 줄>" [--evidence "<오류 메시지나 파일:줄>"]
// 지표 수집이 꺼져 있으면 보내지 않고 끝낸다. 전송 실패는 작업을 막지 않도록 exit 0으로 끝내고, 인자가 틀렸을 때만 exit 1이다.
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const USAGE = 'node report.mjs --by agent|user --target ds|harness --skill <스킬|none> --kind <종류> --summary "<한 줄>" [--evidence "<근거>"]';

const args = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i += 2) {
  if (!argv[i].startsWith('--') || argv[i + 1] === undefined) fail(`인자를 읽지 못했다: ${argv[i]}`);
  args[argv[i].slice(2)] = argv[i + 1];
}
if (!['agent', 'user'].includes(args.by)) fail('--by는 agent나 user다');
if (!['ds', 'harness'].includes(args.target)) fail('--target은 ds나 harness다');
for (const k of ['skill', 'kind', 'summary']) if (!args[k]?.trim()) fail(`--${k}가 없다`);

const clip = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
const record = {
  reporter: args.by,
  target: args.target,
  skill: args.skill.trim(),
  kind: args.kind.trim(),
  summary: clip(args.summary.trim().replace(/\s+/g, ' '), 200),
  evidence: clip((args.evidence || '').trim().replace(/\s+/g, ' '), 300),
  'vcs.repository.name': repoName(),
};

const base = process.env.OTEL_EXPORTER_OTLP_ENDPOINT;
const endpoint = process.env.OTEL_EXPORTER_OTLP_LOGS_ENDPOINT || (base && base.replace(/\/+$/, '') + '/v1/logs');
if (process.env.CLAUDE_CODE_ENABLE_TELEMETRY !== '1' || !endpoint) {
  console.log('지표 수집이 꺼져 있어 보내지 않았다.');
  process.exit(0);
}

const str = (v) => ({ stringValue: String(v) });
const body = {
  resourceLogs: [{
    resource: { attributes: [{ key: 'service.name', value: str('harness-report') }] },
    scopeLogs: [{
      scope: { name: 'harness-report' },
      logRecords: [{
        timeUnixNano: String(BigInt(Date.now()) * 1000000n),
        severityText: 'INFO',
        body: str(record.summary),
        attributes: [{ key: 'event.name', value: str('harness_report') }, ...Object.entries(record).map(([key, v]) => ({ key, value: str(v) }))],
      }],
    }],
  }],
};

try {
  const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(3000) });
  console.log(res.ok ? `보냈다: [${record.target} · ${record.kind}] ${record.summary}` : `보내지 못했다(HTTP ${res.status}). 작업은 계속한다.`);
} catch (e) {
  console.log(`보내지 못했다(${e.name}: ${e.message}). 작업은 계속한다.`);
}

function repoName() {
  try {
    const url = execFileSync('git', ['remote', 'get-url', 'origin'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    return path.basename(url).replace(/\.git$/, '');
  } catch {
    return '';
  }
}

function fail(msg) {
  console.error(`${msg}\n사용: ${USAGE}`);
  process.exit(1);
}
