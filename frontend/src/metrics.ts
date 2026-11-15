
export type MonitoringMetrics = {
  heapUsedBytes: number | null;
  uptimeSeconds: number | null;
  gcPauseSeconds: number;
  gcPauseCount: number;
};

export async function fetchMonitoringMetrics(): Promise<MonitoringMetrics> {
  const response = await fetch('/actuator/prometheus');

  if (!response.ok) {
    throw new Error('Unable to retrieve Prometheus metrics');
  }

  const prometheusText = await response.text();

  let heapUsedBytes = 0;
  let uptimeSeconds: number | null = null;
  let gcPauseSeconds = 0;
  let gcPauseCount = 0;
  let foundHeapMetric = false;

  const lines = prometheusText.split('\n');

  for (const line of lines) {
    const trimmedLine = line.trim();

    if (!trimmedLine || trimmedLine.startsWith('#')) {
      continue;
    }

    // Extract the numeric value from the END of the line.
    // This handles labels containing spaces, such as "G1 Eden Space".
    const valueMatch = trimmedLine.match(
      /\s+([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)$/
    );

    if (!valueMatch) {
      continue;
    }

    const value = Number(valueMatch[1]);

    if (!Number.isFinite(value)) {
      continue;
    }

    const metricName = trimmedLine.substring(
      0,
      valueMatch.index
    ).trim();

    // Aggregate all JVM heap memory pool usage
    if (
      metricName.startsWith('jvm_memory_used_bytes{') &&
      metricName.includes('area="heap"')
    ) {
      heapUsedBytes += value;
      foundHeapMetric = true;
    }

    // JVM uptime
    if (metricName === 'process_uptime_seconds') {
      uptimeSeconds = value;
    }

    // Total garbage collection pause duration
    if (metricName.startsWith('jvm_gc_pause_seconds_sum{')) {
      gcPauseSeconds += value;
    }

    // Total garbage collection pause count
    if (metricName.startsWith('jvm_gc_pause_seconds_count{')) {
      gcPauseCount += value;
    }
  }

  return {
    heapUsedBytes: foundHeapMetric ? heapUsedBytes : null,
    uptimeSeconds,
    gcPauseSeconds,
    gcPauseCount,
  };
}
