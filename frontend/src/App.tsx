import { useEffect, useState } from 'react';
import './App.css';
import {
  fetchMonitoringMetrics,
  type MonitoringMetrics,
} from './metrics';

type PlatformInfo = {
  projectName?: string;
  status?: string;
  version?: string;
  message?: string;
};

type Endpoint = {
  name: string;
  path: string;
  expectedStatus: number;
};

type EndpointResult = Endpoint & {
  httpResponse: number | null;
  passed: boolean;
  result: string;
};

const endpoints: Endpoint[] = [
  { name: 'GET /hello', path: '/hello', expectedStatus: 200 },
  { name: 'GET /api/platform', path: '/api/platform', expectedStatus: 200 },
  { name: 'GET /actuator/health', path: '/actuator/health', expectedStatus: 200 },
  { name: 'GET /actuator/prometheus', path: '/actuator/prometheus', expectedStatus: 200 },
  { name: 'GET /invalid-endpoint', path: '/invalid-endpoint', expectedStatus: 404 },
];

const buttonStyle = {
  padding: '12px 18px',
  background: '#242c4b',
  color: '#c7d2fe',
  border: '1px solid #3c4770',
  borderRadius: '8px',
  cursor: 'pointer',
};

function formatUptime(seconds: number | null) {
  if (seconds === null) return 'Unavailable';

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  return `${hours}h ${minutes}m`;
}

function App() {
  const [health, setHealth] = useState('Checking...');
  const [platform, setPlatform] = useState<PlatformInfo>({});
  const [results, setResults] = useState<EndpointResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [runningTests, setRunningTests] = useState(false);
  const [activePage, setActivePage] = useState('Overview');

  const [metrics, setMetrics] = useState<MonitoringMetrics | null>(null);
  const [metricsError, setMetricsError] = useState('');
  const [metricsLoading, setMetricsLoading] = useState(false);

  const passedCount = results.filter((item) => item.passed).length;
  const failedCount = results.length - passedCount;
  const applicationRunning = health === 'UP';

  // Run live API endpoint checks
  const runEndpointChecks = async () => {
    setRunningTests(true);

    const endpointResults = await Promise.all(
      endpoints.map(async (endpoint): Promise<EndpointResult> => {
        try {
          const response = await fetch(endpoint.path);
          const passed = response.status === endpoint.expectedStatus;

          return {
            ...endpoint,
            httpResponse: response.status,
            passed,
            result: passed
              ? endpoint.expectedStatus === 404
                ? 'Expected'
                : 'Healthy'
              : 'Failed',
          };
        } catch {
          return {
            ...endpoint,
            httpResponse: null,
            passed: false,
            result: 'Unavailable',
          };
        }
      })
    );

    setResults(endpointResults);
    setRunningTests(false);
    setLoading(false);
  };

  // Load real Prometheus metrics
  const loadMonitoringMetrics = async () => {
    setMetricsLoading(true);
    setMetricsError('');

    try {
      const data = await fetchMonitoringMetrics();
      setMetrics(data);
    } catch (error) {
      setMetricsError(
        error instanceof Error ? error.message : 'Unable to load metrics'
      );
    } finally {
      setMetricsLoading(false);
    }
  };

  // Load backend information
  const loadDashboard = async () => {
    setLoading(true);

    try {
      const response = await fetch('/actuator/health');
      const data = await response.json();
      setHealth(data.status || 'Unknown');
    } catch {
      setHealth('Unavailable');
    }

    try {
      const response = await fetch('/api/platform');

      if (!response.ok) {
        throw new Error('Platform API unavailable');
      }

      const data: PlatformInfo = await response.json();
      setPlatform(data);
    } catch {
      setPlatform({});
    }

    await runEndpointChecks();
    await loadMonitoringMetrics();

    setLoading(false);
  };

  useEffect(() => {
    loadDashboard();
    // Load initial dashboard data once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Overview page
  const renderOverview = () => (
    <>
      <div className="welcome">
        <div>
          <span className="eyebrow">ENTERPRISE TESTING & MONITORING</span>
          <h1>Platform Overview</h1>
          <p>Monitor your application health, API tests and infrastructure.</p>
        </div>

        <button
          onClick={loadDashboard}
          disabled={loading || runningTests}
          style={buttonStyle}
        >
          {loading ? 'Refreshing...' : '↻ Refresh Data'}
        </button>
      </div>

      <div className="section-heading">Application Overview</div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">APPLICATION STATUS</span>
          <h2 className={applicationRunning ? 'green' : ''}>
            {health === 'UP' ? '● Running' : health}
          </h2>
          <span className="stat-note">Spring Boot application</span>
        </div>

        <div className="stat-card">
          <span className="stat-label">API CHECKS PASSED</span>
          <h2>{loading ? '...' : passedCount} <small>/ 5</small></h2>
          <span className="stat-note">Live endpoint verification</span>
        </div>

        <div className="stat-card">
          <span className="stat-label">API CHECKS FAILED</span>
          <h2>{loading ? '...' : failedCount}</h2>
          <span className="stat-note">Unexpected responses or connection errors</span>
        </div>

        <div className="stat-card">
          <span className="stat-label">APPLICATION VERSION</span>
          <h2>{platform.version || '—'}</h2>
          <span className="stat-note">
            {platform.projectName || 'Waiting for backend'}
          </span>
        </div>
      </div>

      <div className="section-heading">API Endpoint Status</div>

      <div className="panel">
        <div className="panel-header">
          <div>
            <h3>Backend Services</h3>
            <p>Live API endpoint verification</p>
          </div>

          <span className="status-pill">
            {loading ? 'CHECKING...' : `${results.length} ENDPOINTS CHECKED`}
          </span>
        </div>

        <div className="endpoint-header">
          <span>ENDPOINT</span>
          <span>HTTP RESPONSE</span>
          <span>RESULT</span>
        </div>

        {results.map((endpoint) => (
          <div className="endpoint-row" key={endpoint.path}>
            <strong>{endpoint.name}</strong>
            <span>
              {endpoint.httpResponse === null
                ? 'No response'
                : `${endpoint.httpResponse} ${
                    endpoint.httpResponse === 404 ? 'Expected' : 'OK'
                  }`}
            </span>
            <span className={endpoint.passed ? 'healthy' : 'failed'}>
              ● {endpoint.result}
            </span>
          </div>
        ))}
      </div>

      <div className="bottom-grid">
        <div className="panel">
          <h3>Monitoring</h3>
          <p>Application metrics through Spring Boot Actuator</p>

          <div className="monitor-placeholder">
            <span>◉</span>
            <strong>Prometheus metrics endpoint</strong>
            <small>
              {metrics
                ? 'Metrics successfully retrieved'
                : 'Waiting for metrics endpoint'}
            </small>
          </div>
        </div>

        <div className="panel">
          <h3>CI / CD Pipeline</h3>
          <p>Automated build and deployment</p>

          <div className="monitor-placeholder">
            <span>⇄</span>
            <strong>Jenkins pipeline configured</strong>
            <small>View build execution and console output in Jenkins</small>
          </div>
        </div>
      </div>
    </>
  );

  // API Testing page
  const renderApiTesting = () => (
    <>
      <div className="welcome">
        <div>
          <span className="eyebrow">AUTOMATED API VALIDATION</span>
          <h1>API Testing</h1>
          <p>Execute live HTTP checks against your Spring Boot backend.</p>
        </div>

        <button
          onClick={runEndpointChecks}
          disabled={runningTests}
          style={buttonStyle}
        >
          {runningTests ? 'Running checks...' : '▶ Run Tests'}
        </button>
      </div>

      <div className="section-heading">Test Execution Summary</div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">TOTAL CHECKS</span>
          <h2>5</h2>
          <span className="stat-note">Configured API endpoints</span>
        </div>

        <div className="stat-card">
          <span className="stat-label">PASSED</span>
          <h2 className="green">{passedCount}</h2>
          <span className="stat-note">Expected HTTP responses</span>
        </div>

        <div className="stat-card">
          <span className="stat-label">FAILED</span>
          <h2>{failedCount}</h2>
          <span className="stat-note">Unexpected responses</span>
        </div>

        <div className="stat-card">
          <span className="stat-label">EXECUTION STATUS</span>
          <h2>{runningTests ? 'Running' : loading ? 'Loading' : 'Completed'}</h2>
          <span className="stat-note">Live HTTP checks</span>
        </div>
      </div>

      <div className="section-heading">Endpoint Test Results</div>

      <div className="panel">
        <div className="panel-header">
          <div>
            <h3>API Test Execution</h3>
            <p>Actual HTTP responses from the backend</p>
          </div>

          <span className="status-pill">
            {runningTests ? 'RUNNING...' : `${passedCount}/5 PASSED`}
          </span>
        </div>

        <div className="endpoint-header">
          <span>ENDPOINT</span>
          <span>HTTP RESPONSE</span>
          <span>RESULT</span>
        </div>

        {results.map((endpoint) => (
          <div className="endpoint-row" key={endpoint.path}>
            <strong>{endpoint.name}</strong>
            <span>
              {endpoint.httpResponse === null
                ? 'No response'
                : `${endpoint.httpResponse} ${
                    endpoint.httpResponse === 404 ? 'Expected' : 'OK'
                  }`}
            </span>
            <span className={endpoint.passed ? 'healthy' : 'failed'}>
              ● {endpoint.result}
            </span>
          </div>
        ))}
      </div>

      <div className="panel">
        <h3>About this execution</h3>
        <p>
          This page performs five live HTTP endpoint checks. The invalid
          endpoint is expected to return HTTP 404. These checks are separate
          from the Playwright automated test suite.
        </p>
      </div>
    </>
  );

  // Monitoring page
  const renderMonitoring = () => {
    const heapUsedMB =
      metrics?.heapUsedBytes !== null && metrics?.heapUsedBytes !== undefined
        ? (metrics.heapUsedBytes / (1024 * 1024)).toFixed(2)
        : 'Unavailable';

    const gcPauseMs = metrics
      ? (metrics.gcPauseSeconds * 1000).toFixed(2)
      : 'Unavailable';

    return (
      <>
        <div className="welcome">
          <div>
            <span className="eyebrow">APPLICATION PERFORMANCE</span>
            <h1>Monitoring</h1>
            <p>Real JVM and application metrics from Spring Boot Actuator.</p>
          </div>

          <button
            onClick={loadMonitoringMetrics}
            disabled={metricsLoading}
            style={buttonStyle}
          >
            {metricsLoading ? 'Loading...' : '↻ Refresh Metrics'}
          </button>
        </div>

        <div className="section-heading">JVM Performance Overview</div>

        {metricsError && (
          <div className="panel">
            <span className="failed">{metricsError}</span>
          </div>
        )}

        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-label">HEAP MEMORY USED</span>
            <h2>{metricsLoading ? '...' : heapUsedMB}</h2>
            <span className="stat-note">Megabytes (MB)</span>
          </div>

          <div className="stat-card">
            <span className="stat-label">APPLICATION UPTIME</span>
            <h2>
              {metricsLoading
                ? '...'
                : formatUptime(metrics?.uptimeSeconds ?? null)}
            </h2>
            <span className="stat-note">Java virtual machine uptime</span>
          </div>

          <div className="stat-card">
            <span className="stat-label">GC PAUSE COUNT</span>
            <h2>{metricsLoading ? '...' : metrics?.gcPauseCount ?? 'Unavailable'}</h2>
            <span className="stat-note">Garbage collection events</span>
          </div>

          <div className="stat-card">
            <span className="stat-label">TOTAL GC PAUSE</span>
            <h2>{metricsLoading ? '...' : gcPauseMs}</h2>
            <span className="stat-note">Milliseconds</span>
          </div>
        </div>

        <div className="section-heading">Monitoring Information</div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <h3>Prometheus Metrics</h3>
              <p>Metrics retrieved directly from Spring Boot Actuator</p>
            </div>

            <span className="status-pill">
              {metrics ? 'CONNECTED' : 'NOT CONNECTED'}
            </span>
          </div>

          <div className="endpoint-row">
            <strong>Metrics endpoint</strong>
            <span>/actuator/prometheus</span>
            <span className={metrics ? 'healthy' : 'failed'}>
              ● {metrics ? 'Available' : 'Unavailable'}
            </span>
          </div>

          <div className="endpoint-row">
            <strong>Heap memory data</strong>
            <span>JVM memory pools</span>
            <span className={metrics?.heapUsedBytes !== null && metrics?.heapUsedBytes !== undefined ? 'healthy' : 'failed'}>
              ● {metrics?.heapUsedBytes !== null && metrics?.heapUsedBytes !== undefined ? 'Available' : 'Unavailable'}
            </span>
          </div>

          <div className="endpoint-row">
            <strong>Garbage collection</strong>
            <span>GC pause metrics</span>
            <span className={metrics ? 'healthy' : 'failed'}>
              ● {metrics ? 'Available' : 'Unavailable'}
            </span>
          </div>
        </div>

        <div className="panel">
          <h3>Monitoring Architecture</h3>
          <p>
            Spring Boot Actuator exposes JVM metrics in Prometheus format.
            Prometheus scrapes the backend metrics endpoint, and Grafana
            visualizes application and JVM performance information.
          </p>
        </div>
      </>
    );
  };

  // CI/CD Pipeline page
  const renderCICD = () => (
    <>
      <div className="welcome">
        <div>
          <span className="eyebrow">CONTINUOUS INTEGRATION & DELIVERY</span>
          <h1>CI / CD Pipeline</h1>
          <p>Automated build, testing and deployment using Jenkins.</p>
        </div>
        <button
          onClick={() => window.open('http://localhost:8081', '_blank')}
          style={buttonStyle}
        >
          Open Jenkins ↗
        </button>
      </div>

      <div className="section-heading">Pipeline Configuration</div>

      <div className="stats-grid">
        {[
          ['CI/CD TOOL', 'Jenkins', 'Automation server'],
          ['SOURCE CONTROL', 'GitHub', 'Main branch'],
          ['BUILD TOOL', 'Maven', 'Spring Boot build'],
          ['TEST AUTOMATION', 'Playwright', 'TypeScript API tests'],
        ].map(([label, value, note]) => (
          <div className="stat-card" key={label}>
            <span className="stat-label">{label}</span>
            <h2>{value}</h2>
            <span className="stat-note">{note}</span>
          </div>
        ))}
      </div>

      <div className="section-heading">Pipeline Execution Stages</div>

      <div className="panel">
        <div className="panel-header">
          <div>
            <h3>Jenkins Pipeline Workflow</h3>
            <p>Stages defined in the repository Jenkinsfile</p>
          </div>
          <span className="status-pill">6 STAGES CONFIGURED</span>
        </div>

        {[
          ['01', 'Source Code Checkout', 'GitHub repository · main branch'],
          ['02', 'Build & Unit Tests', 'Maven · clean verify'],
          ['03', 'Docker Image Build', 'Backend container image'],
          ['04', 'Application Deployment', 'Docker Compose'],
          ['05', 'Health Check', 'Spring Boot Actuator'],
          ['06', 'API Automation Tests', 'Playwright · TypeScript'],
        ].map(([number, name, detail]) => (
          <div className="endpoint-row" key={number}>
            <strong>{number} · {name}</strong>
            <span>{detail}</span>
            <span className="healthy">Configured</span>
          </div>
        ))}
      </div>

      <div className="panel">
        <h3>Continuous Integration Workflow</h3>
        <p>
          Source code changes are retrieved from GitHub. Jenkins executes
          the Maven build and verification, builds the backend Docker image,
          deploys the application, checks backend health and runs
          Playwright API automation tests.
        </p>
        <p>
          For the latest build result, execution history and console logs,
          open the Jenkins dashboard.
        </p>
      </div>
    </>
  );

  // Infrastructure page
  const renderInfrastructure = () => (
    <>
      <div className="welcome">
        <div>
          <span className="eyebrow">DOCKER & MONITORING ECOSYSTEM</span>
          <h1>Infrastructure</h1>
          <p>
            Overview of the services powering the Enterprise Testing Platform.
          </p>
        </div>
        <button
          onClick={() => window.open('http://localhost:9090/targets', '_blank')}
          style={buttonStyle}
        >
          View Prometheus ↗
        </button>
      </div>

      <div className="section-heading">Infrastructure Services</div>

      <div className="stats-grid">
        {[
          {
            name: 'Spring Boot Backend',
            port: '8080',
            detail: 'REST APIs & Actuator',
            url: 'http://localhost:8080',
          },
          {
            name: 'Jenkins',
            port: '8081',
            detail: 'CI/CD Automation',
            url: 'http://localhost:8081',
          },
          {
            name: 'Prometheus',
            port: '9090',
            detail: 'Metrics Collection',
            url: 'http://localhost:9090',
          },
          {
            name: 'Grafana',
            port: '3000',
            detail: 'Monitoring Dashboards',
            url: 'http://localhost:3000',
          },
        ].map((service) => (
          <div className="stat-card" key={service.name}>
            <span className="stat-label">DOCKER SERVICE</span>
            <h2>{service.name}</h2>
            <span className="stat-note">
              Port {service.port} · {service.detail}
            </span>
            <a href={service.url} target="_blank" rel="noreferrer">
              Open service ↗
            </a>
          </div>
        ))}
      </div>

      <div className="section-heading">Monitoring Architecture</div>

      <div className="panel">
        <div className="panel-header">
          <div>
            <h3>Application Monitoring Flow</h3>
            <p>Metrics collection and visualization</p>
          </div>
          <span className="status-pill">CONFIGURED</span>
        </div>

        <div className="endpoint-row">
          <strong>Spring Boot Actuator</strong>
          <span>/actuator/prometheus</span>
          <span className="healthy">● Exposes Metrics</span>
        </div>

        <div className="endpoint-row">
          <strong>Prometheus</strong>
          <span>Backend metrics scraping</span>
          <span className="healthy">● Target UP</span>
        </div>

        <div className="endpoint-row">
          <strong>Grafana</strong>
          <span>Prometheus data source</span>
          <span className="healthy">● Dashboard Available</span>
        </div>
      </div>

      <div className="section-heading">Container Architecture</div>

      <div className="panel">
        <h3>Docker Compose Environment</h3>
        <p>
          Docker Compose manages four platform services: Spring Boot
          backend, Jenkins, Prometheus and Grafana. The services communicate
          through the platform Docker network.
        </p>
        <p>
          Prometheus collects application metrics, while Grafana
          visualizes JVM and application performance information.
        </p>
      </div>
    </>
  );

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">N</div>
          <div>
            <h2>CloudTest</h2>
            <span>ENTERPRISE PLATFORM</span>
          </div>
        </div>

        <div className="nav-label">WORKSPACE</div>

        <nav>
          {[
            'Overview',
            'API Testing',
            'Monitoring',
            'CI / CD Pipeline',
            'Infrastructure',
          ].map((page) => (
            <a
              key={page}
              href="#"
              className={`nav-item ${activePage === page ? 'active' : ''}`}
              onClick={(event) => {
                event.preventDefault();
                setActivePage(page);

                if (page === 'Monitoring') {
                  loadMonitoringMetrics();
                }
              }}
            >
              {page === 'Overview' && '▦'}
              {page === 'API Testing' && '⌘'}
              {page === 'Monitoring' && '◉'}
              {page === 'CI / CD Pipeline' && '⇄'}
              {page === 'Infrastructure' && '▤'}
              <span>{page}</span>
            </a>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="user-avatar">SV</div>
          <div>
            <strong>Project Admin</strong>
            <span>Administrator</span>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <span className="breadcrumb">Workspace /</span>
            <strong> {activePage}</strong>
          </div>

          <div className="top-status">
            <span className={`live-dot ${applicationRunning ? '' : 'offline'}`}></span>
            Local Environment
          </div>
        </header>

        <section className="content">
          {activePage === 'Overview' && renderOverview()}
          {activePage === 'API Testing' && renderApiTesting()}
          {activePage === 'Monitoring' && renderMonitoring()}
          {activePage === 'CI / CD Pipeline' && renderCICD()}
          {activePage === 'Infrastructure' && renderInfrastructure()}

          <footer>
            CloudTest Enterprise Platform · Development Environment
          </footer>
        </section>
      </main>
    </div>
  );
}

export default App;