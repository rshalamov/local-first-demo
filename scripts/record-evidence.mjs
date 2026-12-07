import { readFile, writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'
const report = JSON.parse(await readFile('test-results/results.json', 'utf8'))
const tests = []
function walk(suites) {
  for (const suite of suites) {
    for (const spec of suite.specs ?? []) for (const test of spec.tests) {
      tests.push({ title: spec.title, status: test.status, repeatEachIndex: test.repeatEachIndex,
        attempts: test.results.map(result => ({ status: result.status, retry: result.retry, durationMs: result.duration })) })
    }
    walk(suite.suites ?? [])
  }
}
walk(report.suites)
const evidence = { platform: process.platform, architecture: process.arch, node: process.version,
  browser: 'Chromium', browserExecutable: chromium.executablePath().split(/[\\/]/).at(-1), stats: report.stats, tests }
await writeFile('docs/evidence/e2e-summary.json', JSON.stringify(evidence, null, 2) + '\n')
console.log(`Recorded ${tests.length} browser executions; expected=${report.stats.expected}, unexpected=${report.stats.unexpected}, flaky=${report.stats.flaky}`)
