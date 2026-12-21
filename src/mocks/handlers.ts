import { http, HttpResponse } from 'msw';
import { config } from '../config';
import type { AvailableRegistry, CategoryResponse, CreateGraphRunRequest, RegistryDetails, ScenarioRunStatusResponse } from '../types/api';
import { krknAiHandlers } from './krknAiHandlers';
import { krknAiDownloadHandlers } from './krknAiDownloadHandlers';
import { visualizeHandlers } from './visualizeHandlers';
import { listPreviewAiChildren } from './krknAiState';

const BASE = config.apiBaseUrl;
const V2_BASE = config.apiV2BaseUrl;

// ─── SCENARIO RUNS ───

const mockScenarioRuns = [
  {
    scenarioRunName: 'pod-disruption-run-01',
    categories: [] as string[],
    scenarioName: 'pod-disruption',
    phase: 'Succeeded',
    totalTargets: 2,
    successfulJobs: 2,
    failedJobs: 0,
    runningJobs: 0,
    clusterJobs: [
      {
        providerName: 'aws',
        clusterName: 'staging-us-east-1',
        jobId: 'job-abc-001',
        podName: 'krkn-pod-disruption-abc',
        phase: 'Succeeded',
        startTime: '2026-07-02T10:00:00Z',
        completionTime: '2026-07-02T10:05:30Z',
        containerImage: 'quay.io/krkn-chaos/krkn-hub:latest',
      },
      {
        providerName: 'aws',
        clusterName: 'staging-eu-west-1',
        jobId: 'job-abc-002',
        podName: 'krkn-pod-disruption-def',
        phase: 'Succeeded',
        startTime: '2026-07-02T10:00:00Z',
        completionTime: '2026-07-02T10:04:45Z',
        containerImage: 'quay.io/krkn-chaos/krkn-hub:latest',
      },
    ],
    createdAt: '2026-07-02T10:00:00Z',
    ownerUserId: 'admin@preview.local',
    registryName: 'default',
    resiliencyScoreEnabled: true,
    resiliencyScores: [
      { clusterName: 'staging-us-east-1', score: 92.3 },
      { clusterName: 'staging-eu-west-1', score: 88.7 },
    ],
  },
  {
    scenarioRunName: 'node-cpu-hog-run-02',
    categories: [] as string[],
    scenarioName: 'node-cpu-hog',
    phase: 'Failed',
    totalTargets: 1,
    successfulJobs: 0,
    failedJobs: 1,
    runningJobs: 0,
    clusterJobs: [
      {
        providerName: 'gcp',
        clusterName: 'prod-us-central1',
        jobId: 'job-def-001',
        podName: 'krkn-node-cpu-hog-ghi',
        phase: 'Failed',
        startTime: '2026-07-02T09:30:00Z',
        completionTime: '2026-07-02T09:32:10Z',
        message: 'OOMKilled',
        containerImage: 'quay.io/krkn-chaos/krkn-hub:latest',
      },
    ],
    createdAt: '2026-07-02T09:30:00Z',
    ownerUserId: 'admin@preview.local',
    registryName: 'default',
    resiliencyScoreEnabled: true,
    resiliencyScores: [
      { clusterName: 'prod-us-central1', score: 62.1 },
    ],
  },
  {
    scenarioRunName: 'network-chaos-run-03',
    categories: [] as string[],
    scenarioName: 'network-chaos',
    phase: 'Running',
    totalTargets: 1,
    successfulJobs: 0,
    failedJobs: 0,
    runningJobs: 1,
    clusterJobs: [
      {
        providerName: 'aws',
        clusterName: 'staging-us-east-1',
        jobId: 'job-ghi-001',
        podName: 'krkn-network-chaos-jkl',
        phase: 'Running',
        startTime: '2026-07-02T10:10:00Z',
        containerImage: 'quay.io/krkn-chaos/krkn-hub:latest',
      },
    ],
    createdAt: '2026-07-02T10:10:00Z',
    ownerUserId: 'admin@preview.local',
    registryName: 'default',
    resiliencyScoreEnabled: true,
    resiliencyScores: [
      { clusterName: 'staging-us-east-1', score: 85.2 },
    ],
  },
];

// ─── GRAPH RUNS (list view — GraphRunState) ───

const mockGraphRuns = [
  {
    name: 'chaos-workflow-daily',
    categories: [] as string[],
    namespace: 'krkn-operator-system',
    creationTimestamp: '2026-07-02T08:00:00Z',
    phase: 'Completed',
    ownerUserId: 'admin@preview.local',
    targetRequestId: 'target-001',
    summary: { totalNodes: 4, completedNodes: 4, runningNodes: 0, failedNodes: 0, pendingNodes: 0 },
    startTime: '2026-07-02T08:00:00Z',
    completionTime: '2026-07-02T08:25:00Z',
    resiliencyScoreEnabled: true,
    resiliencyScoreBaseline: 80.0,
    resiliencyScores: [
      {
        clusterName: 'staging-us-east-1',
        calculated: 87.5,
        baseline: 80.0,
        status: 'pass',
        message: 'Score 87.5 meets baseline 80.0',
        nodeContributions: { 'pod-kill': 95.0, 'net-chaos': 72.3, 'cpu-hog': 88.1, 'time-skew': 94.5 },
      },
    ],
  },
  {
    name: 'resilience-test-staging',
    categories: [] as string[],
    namespace: 'krkn-operator-system',
    creationTimestamp: '2026-07-02T10:05:00Z',
    phase: 'Running',
    ownerUserId: 'admin@preview.local',
    targetRequestId: 'target-002',
    summary: { totalNodes: 3, completedNodes: 3, runningNodes: 0, failedNodes: 0, pendingNodes: 0 },
    startTime: '2026-07-02T10:05:00Z',
    completionTime: '2026-07-02T10:25:00Z',
    resiliencyScoreEnabled: true,
    resiliencyScoreBaseline: 90.0,
    resiliencyScores: [
      { clusterName: 'staging-eu-west-1', calculated: -1, baseline: 90.0, status: 'pass', message: '' },
    ],
  },
  {
    name: 'multi-cluster-resilience',
    categories: [] as string[],
    namespace: 'krkn-operator-system',
    creationTimestamp: '2026-07-02T11:00:00Z',
    phase: 'Completed',
    ownerUserId: 'admin@preview.local',
    targetRequestId: 'target-003',
    summary: { totalNodes: 2, completedNodes: 2, runningNodes: 0, failedNodes: 0, pendingNodes: 0 },
    startTime: '2026-07-02T11:00:00Z',
    completionTime: '2026-07-02T11:20:00Z',
    resiliencyScoreEnabled: true,
    resiliencyScoreBaseline: 85.0,
    resiliencyScores: [
      { clusterName: 'staging-us-east-1', calculated: 91.2, baseline: 85.0, status: 'pass', message: 'Meets baseline', nodeContributions: { 'pod-kill-mc': 93.0, 'net-chaos-mc': 89.4 } },
      { clusterName: 'staging-eu-west-1', calculated: 78.5, baseline: 85.0, status: 'fail', message: 'Below baseline', nodeContributions: { 'pod-kill-mc': 85.0, 'net-chaos-mc': 72.0 } },
    ],
  },
  {
    name: 'large-fleet-resilience',
    categories: [] as string[],
    namespace: 'krkn-operator-system',
    creationTimestamp: '2026-07-02T12:00:00Z',
    phase: 'Completed',
    ownerUserId: 'admin@preview.local',
    targetRequestId: 'target-003',
    summary: { totalNodes: 3, completedNodes: 3, runningNodes: 0, failedNodes: 0, pendingNodes: 0 },
    startTime: '2026-07-02T12:00:00Z',
    completionTime: '2026-07-02T12:30:00Z',
    resiliencyScoreEnabled: true,
    resiliencyScoreBaseline: 80.0,
    resiliencyScores: [
      { clusterName: 'prod-us-east-1', calculated: 95.2, baseline: 80.0, status: 'pass', message: 'Excellent', nodeContributions: { 'pod-kill-lg': 97.0, 'net-chaos-lg': 93.0, 'cpu-hog-lg': 95.5 } },
      { clusterName: 'prod-us-west-2', calculated: 88.1, baseline: 80.0, status: 'pass', message: 'Meets baseline', nodeContributions: { 'pod-kill-lg': 91.0, 'net-chaos-lg': 85.0, 'cpu-hog-lg': 88.2 } },
      { clusterName: 'prod-eu-central-1', calculated: 72.4, baseline: 80.0, status: 'fail', message: 'Below baseline', nodeContributions: { 'pod-kill-lg': 78.0, 'net-chaos-lg': 65.0, 'cpu-hog-lg': 74.2 } },
      { clusterName: 'prod-eu-west-1', calculated: 91.0, baseline: 80.0, status: 'pass', message: 'Meets baseline', nodeContributions: { 'pod-kill-lg': 94.0, 'net-chaos-lg': 88.0, 'cpu-hog-lg': 91.0 } },
      { clusterName: 'prod-ap-southeast-1', calculated: 66.3, baseline: 80.0, status: 'fail', message: 'Below baseline', nodeContributions: { 'pod-kill-lg': 72.0, 'net-chaos-lg': 58.0, 'cpu-hog-lg': 69.0 } },
      { clusterName: 'prod-ap-northeast-1', calculated: 84.7, baseline: 80.0, status: 'pass', message: 'Meets baseline', nodeContributions: { 'pod-kill-lg': 88.0, 'net-chaos-lg': 80.0, 'cpu-hog-lg': 86.0 } },
      { clusterName: 'staging-us-east-1', calculated: 78.9, baseline: 80.0, status: 'fail', message: 'Below baseline', nodeContributions: { 'pod-kill-lg': 82.0, 'net-chaos-lg': 74.0, 'cpu-hog-lg': 80.8 } },
      { clusterName: 'staging-eu-west-1', calculated: 93.5, baseline: 80.0, status: 'pass', message: 'Excellent', nodeContributions: { 'pod-kill-lg': 96.0, 'net-chaos-lg': 91.0, 'cpu-hog-lg': 93.5 } },
    ],
  },
];

// ─── GRAPH RUNS (detail view — GraphRunDetail with spec/status) ───

const mockGraphRunDetails: Record<string, object> = {
  'chaos-workflow-daily': {
    name: 'chaos-workflow-daily',
    namespace: 'krkn-operator-system',
    creationTimestamp: '2026-07-02T08:00:00Z',
    spec: {
      graph: {
        'pod-kill': { name: 'pod-kill', image: 'quay.io/krkn-chaos/krkn-hub:pod-scenarios' },
        'net-chaos': { name: 'net-chaos', image: 'quay.io/krkn-chaos/krkn-hub:network-chaos', depends_on: 'pod-kill' },
        'cpu-hog': { name: 'cpu-hog', image: 'quay.io/krkn-chaos/krkn-hub:cpu-hog', depends_on: 'pod-kill' },
        'time-skew': { name: 'time-skew', image: 'quay.io/krkn-chaos/krkn-hub:time-skew', depends_on: 'net-chaos' },
      },
      targetRequestId: 'target-001',
      targetClusters: { 'krkn-operator': ['staging-us-east-1', 'staging-eu-west-1'] },
      ownerUserId: 'admin@preview.local',
      resiliencyScoreEnabled: true,
      resiliencyMountPath: '/etc/krkn/metrics.yaml',
      resiliencyScoreBaseline: 80.0,
    },
    status: {
      phase: 'Completed',
      summary: { totalNodes: 4, completedNodes: 4, runningNodes: 0, failedNodes: 0, pendingNodes: 0 },
      nodeStatuses: [
        { nodeId: 'pod-kill', nodeName: 'pod-kill', phase: 'Completed', scenarioRunRef: 'sr-pod-kill-001', startTime: '2026-07-02T08:00:00Z', completionTime: '2026-07-02T08:05:00Z', resiliencyScores: [{ clusterName: 'staging-us-east-1', score: 95.0 }], resiliencyScoreAvg: 95.0 },
        { nodeId: 'net-chaos', nodeName: 'net-chaos', phase: 'Completed', scenarioRunRef: 'sr-net-chaos-001', startTime: '2026-07-02T08:05:00Z', completionTime: '2026-07-02T08:12:00Z', dependsOn: ['pod-kill'], resiliencyScores: [{ clusterName: 'staging-us-east-1', score: 72.3 }], resiliencyScoreAvg: 72.3 },
        { nodeId: 'cpu-hog', nodeName: 'cpu-hog', phase: 'Completed', scenarioRunRef: 'sr-cpu-hog-001', startTime: '2026-07-02T08:05:00Z', completionTime: '2026-07-02T08:18:00Z', dependsOn: ['pod-kill'], resiliencyScores: [{ clusterName: 'staging-us-east-1', score: 88.1 }], resiliencyScoreAvg: 88.1 },
        { nodeId: 'time-skew', nodeName: 'time-skew', phase: 'Completed', scenarioRunRef: 'sr-time-skew-001', startTime: '2026-07-02T08:12:00Z', completionTime: '2026-07-02T08:25:00Z', dependsOn: ['net-chaos'], resiliencyScores: [{ clusterName: 'staging-us-east-1', score: 94.5 }], resiliencyScoreAvg: 94.5 },
      ],
      resolvedLevels: [['pod-kill'], ['net-chaos', 'cpu-hog'], ['time-skew']],
      startTime: '2026-07-02T08:00:00Z',
      completionTime: '2026-07-02T08:25:00Z',
      resiliencyScores: [{ clusterName: 'staging-us-east-1', calculated: 87.5, baseline: 80.0, status: 'pass', message: 'Score 87.5 meets baseline 80.0', nodeContributions: { 'pod-kill': 95.0, 'net-chaos': 72.3, 'cpu-hog': 88.1, 'time-skew': 94.5 } }],
    },
  },
  'resilience-test-staging': {
    name: 'resilience-test-staging',
    namespace: 'krkn-operator-system',
    creationTimestamp: '2026-07-02T10:05:00Z',
    spec: {
      graph: {
        'node-drain': { name: 'node-drain', image: 'quay.io/krkn-chaos/krkn-hub:node-scenarios' },
        'pod-delete': { name: 'pod-delete', image: 'quay.io/krkn-chaos/krkn-hub:pod-scenarios', depends_on: 'node-drain' },
        'io-stress': { name: 'io-stress', image: 'quay.io/krkn-chaos/krkn-hub:io-hog', depends_on: 'node-drain' },
      },
      targetRequestId: 'target-002',
      targetClusters: { 'krkn-operator': ['staging-eu-west-1'] },
      ownerUserId: 'admin@preview.local',
      resiliencyScoreEnabled: true,
      resiliencyMountPath: '/etc/krkn/metrics.yaml',
      resiliencyScoreBaseline: 90.0,
    },
    status: {
      phase: 'Running',
      summary: { totalNodes: 3, completedNodes: 1, runningNodes: 1, failedNodes: 0, pendingNodes: 1 },
      nodeStatuses: [
        { nodeId: 'node-drain', nodeName: 'node-drain', phase: 'Completed', scenarioRunRef: 'sr-node-drain-001', startTime: '2026-07-02T10:05:00Z', completionTime: '2026-07-02T10:15:00Z', resiliencyScores: [{ clusterName: 'staging-eu-west-1', score: 82.0 }], resiliencyScoreAvg: 82.0 },
        { nodeId: 'pod-delete', nodeName: 'pod-delete', phase: 'Running', scenarioRunRef: 'sr-pod-delete-001', startTime: '2026-07-02T10:15:00Z', dependsOn: ['node-drain'] },
        { nodeId: 'io-stress', nodeName: 'io-stress', phase: 'Pending', dependsOn: ['node-drain'] },
      ],
      resolvedLevels: [['node-drain'], ['pod-delete', 'io-stress']],
      startTime: '2026-07-02T10:05:00Z',
      resiliencyScores: [
        { clusterName: 'staging-eu-west-1', calculated: -1, baseline: 90.0, status: 'pass', message: '' },
      ],
    },
  },
  'large-fleet-resilience': {
    name: 'large-fleet-resilience',
    namespace: 'krkn-operator-system',
    creationTimestamp: '2026-07-02T12:00:00Z',
    spec: {
      graph: {
        'pod-kill-lg': { name: 'pod-kill', image: 'quay.io/krkn-chaos/krkn-hub:pod-scenarios' },
        'net-chaos-lg': { name: 'net-chaos', image: 'quay.io/krkn-chaos/krkn-hub:network-chaos', depends_on: 'pod-kill-lg' },
        'cpu-hog-lg': { name: 'cpu-hog', image: 'quay.io/krkn-chaos/krkn-hub:cpu-hog', depends_on: 'pod-kill-lg' },
      },
      targetRequestId: 'target-003',
      targetClusters: { 'krkn-operator': ['prod-us-east-1', 'prod-us-west-2', 'prod-eu-central-1', 'prod-eu-west-1', 'prod-ap-southeast-1', 'prod-ap-northeast-1', 'staging-us-east-1', 'staging-eu-west-1'] },
      ownerUserId: 'admin@preview.local',
      resiliencyScoreEnabled: true,
      resiliencyMountPath: '/etc/krkn/metrics.yaml',
      resiliencyScoreBaseline: 80.0,
    },
    status: {
      phase: 'Completed',
      summary: { totalNodes: 3, completedNodes: 3, runningNodes: 0, failedNodes: 0, pendingNodes: 0 },
      nodeStatuses: [
        { nodeId: 'pod-kill-lg', nodeName: 'pod-kill', phase: 'Completed', scenarioRunRef: 'sr-pod-kill-lg-001', startTime: '2026-07-02T12:00:00Z', completionTime: '2026-07-02T12:08:00Z', resiliencyScores: [{ clusterName: 'prod-us-east-1', score: 97.0 }, { clusterName: 'prod-us-west-2', score: 91.0 }, { clusterName: 'prod-eu-central-1', score: 78.0 }, { clusterName: 'prod-eu-west-1', score: 94.0 }, { clusterName: 'prod-ap-southeast-1', score: 72.0 }, { clusterName: 'prod-ap-northeast-1', score: 88.0 }, { clusterName: 'staging-us-east-1', score: 82.0 }, { clusterName: 'staging-eu-west-1', score: 96.0 }], resiliencyScoreAvg: 87.3 },
        { nodeId: 'net-chaos-lg', nodeName: 'net-chaos', phase: 'Completed', scenarioRunRef: 'sr-net-chaos-lg-001', startTime: '2026-07-02T12:08:00Z', completionTime: '2026-07-02T12:20:00Z', dependsOn: ['pod-kill-lg'], resiliencyScores: [{ clusterName: 'prod-us-east-1', score: 93.0 }, { clusterName: 'prod-us-west-2', score: 85.0 }, { clusterName: 'prod-eu-central-1', score: 65.0 }, { clusterName: 'prod-eu-west-1', score: 88.0 }, { clusterName: 'prod-ap-southeast-1', score: 58.0 }, { clusterName: 'prod-ap-northeast-1', score: 80.0 }, { clusterName: 'staging-us-east-1', score: 74.0 }, { clusterName: 'staging-eu-west-1', score: 91.0 }], resiliencyScoreAvg: 79.3 },
        { nodeId: 'cpu-hog-lg', nodeName: 'cpu-hog', phase: 'Completed', scenarioRunRef: 'sr-cpu-hog-lg-001', startTime: '2026-07-02T12:08:00Z', completionTime: '2026-07-02T12:25:00Z', dependsOn: ['pod-kill-lg'], resiliencyScores: [{ clusterName: 'prod-us-east-1', score: 95.5 }, { clusterName: 'prod-us-west-2', score: 88.2 }, { clusterName: 'prod-eu-central-1', score: 74.2 }, { clusterName: 'prod-eu-west-1', score: 91.0 }, { clusterName: 'prod-ap-southeast-1', score: 69.0 }, { clusterName: 'prod-ap-northeast-1', score: 86.0 }, { clusterName: 'staging-us-east-1', score: 80.8 }, { clusterName: 'staging-eu-west-1', score: 93.5 }], resiliencyScoreAvg: 84.8 },
      ],
      resolvedLevels: [['pod-kill-lg'], ['net-chaos-lg', 'cpu-hog-lg']],
      startTime: '2026-07-02T12:00:00Z',
      completionTime: '2026-07-02T12:30:00Z',
      resiliencyScores: [
        { clusterName: 'prod-us-east-1', calculated: 95.2, baseline: 80.0, status: 'pass', message: 'Excellent', nodeContributions: { 'pod-kill-lg': 97.0, 'net-chaos-lg': 93.0, 'cpu-hog-lg': 95.5 } },
        { clusterName: 'prod-us-west-2', calculated: 88.1, baseline: 80.0, status: 'pass', message: 'Meets baseline', nodeContributions: { 'pod-kill-lg': 91.0, 'net-chaos-lg': 85.0, 'cpu-hog-lg': 88.2 } },
        { clusterName: 'prod-eu-central-1', calculated: 72.4, baseline: 80.0, status: 'fail', message: 'Below baseline', nodeContributions: { 'pod-kill-lg': 78.0, 'net-chaos-lg': 65.0, 'cpu-hog-lg': 74.2 } },
        { clusterName: 'prod-eu-west-1', calculated: 91.0, baseline: 80.0, status: 'pass', message: 'Meets baseline', nodeContributions: { 'pod-kill-lg': 94.0, 'net-chaos-lg': 88.0, 'cpu-hog-lg': 91.0 } },
        { clusterName: 'prod-ap-southeast-1', calculated: 66.3, baseline: 80.0, status: 'fail', message: 'Below baseline', nodeContributions: { 'pod-kill-lg': 72.0, 'net-chaos-lg': 58.0, 'cpu-hog-lg': 69.0 } },
        { clusterName: 'prod-ap-northeast-1', calculated: 84.7, baseline: 80.0, status: 'pass', message: 'Meets baseline', nodeContributions: { 'pod-kill-lg': 88.0, 'net-chaos-lg': 80.0, 'cpu-hog-lg': 86.0 } },
        { clusterName: 'staging-us-east-1', calculated: 78.9, baseline: 80.0, status: 'fail', message: 'Below baseline', nodeContributions: { 'pod-kill-lg': 82.0, 'net-chaos-lg': 74.0, 'cpu-hog-lg': 80.8 } },
        { clusterName: 'staging-eu-west-1', calculated: 93.5, baseline: 80.0, status: 'pass', message: 'Excellent', nodeContributions: { 'pod-kill-lg': 96.0, 'net-chaos-lg': 91.0, 'cpu-hog-lg': 93.5 } },
      ],
    },
  },
  'multi-cluster-resilience': {
    name: 'multi-cluster-resilience',
    namespace: 'krkn-operator-system',
    creationTimestamp: '2026-07-02T11:00:00Z',
    spec: {
      graph: {
        'pod-kill-mc': { name: 'pod-kill', image: 'quay.io/krkn-chaos/krkn-hub:pod-scenarios' },
        'net-chaos-mc': { name: 'net-chaos', image: 'quay.io/krkn-chaos/krkn-hub:network-chaos', depends_on: 'pod-kill-mc' },
      },
      targetRequestId: 'target-003',
      targetClusters: { 'krkn-operator': ['staging-us-east-1', 'staging-eu-west-1'] },
      ownerUserId: 'admin@preview.local',
      resiliencyScoreEnabled: true,
      resiliencyMountPath: '/etc/krkn/metrics.yaml',
      resiliencyScoreBaseline: 85.0,
    },
    status: {
      phase: 'Completed',
      summary: { totalNodes: 2, completedNodes: 2, runningNodes: 0, failedNodes: 0, pendingNodes: 0 },
      nodeStatuses: [
        {
          nodeId: 'pod-kill-mc', nodeName: 'pod-kill', phase: 'Completed', scenarioRunRef: 'sr-pod-kill-mc-001',
          startTime: '2026-07-02T11:00:00Z', completionTime: '2026-07-02T11:08:00Z',
          resiliencyScores: [{ clusterName: 'staging-us-east-1', score: 93.0 }, { clusterName: 'staging-eu-west-1', score: 85.0 }],
          resiliencyScoreAvg: 89.0,
        },
        {
          nodeId: 'net-chaos-mc', nodeName: 'net-chaos', phase: 'Completed', scenarioRunRef: 'sr-net-chaos-mc-001',
          startTime: '2026-07-02T11:08:00Z', completionTime: '2026-07-02T11:20:00Z', dependsOn: ['pod-kill-mc'],
          resiliencyScores: [{ clusterName: 'staging-us-east-1', score: 89.4 }, { clusterName: 'staging-eu-west-1', score: 72.0 }],
          resiliencyScoreAvg: 80.7,
        },
      ],
      resolvedLevels: [['pod-kill-mc'], ['net-chaos-mc']],
      startTime: '2026-07-02T11:00:00Z',
      completionTime: '2026-07-02T11:20:00Z',
      resiliencyScores: [
        { clusterName: 'staging-us-east-1', calculated: 91.2, baseline: 85.0, status: 'pass', message: 'Meets baseline', nodeContributions: { 'pod-kill-mc': 93.0, 'net-chaos-mc': 89.4 } },
        { clusterName: 'staging-eu-west-1', calculated: 78.5, baseline: 85.0, status: 'fail', message: 'Below baseline', nodeContributions: { 'pod-kill-mc': 85.0, 'net-chaos-mc': 72.0 } },
      ],
    },
  },
};

// ─── CLUSTERS ───

const mockClusters = {
  targetData: {
    'krkn-operator': [
      { 'cluster-name': 'staging-us-east-1', 'cluster-api-url': 'https://api.staging-east.example.com:6443', online: true, 'cluster-status': 'healthy', 'checked-at': '2026-09-09T08:00:00Z' },
      { 'cluster-name': 'staging-eu-west-1', 'cluster-api-url': 'https://api.staging-west.example.com:6443', online: true, 'cluster-status': 'healthy', 'checked-at': '2026-09-09T08:00:00Z' },
      { 'cluster-name': 'prod-us-central1', 'cluster-api-url': 'https://api.prod.example.com:6443', online: true, 'cluster-status': 'healthy', 'checked-at': '2026-09-09T08:00:00Z' },
      // Liveness failure: the API server did not answer the latest check.
      { 'cluster-name': 'chaos-lab-unreachable', 'cluster-api-url': 'https://api.chaos-lab-unreachable.example.com:6443', online: false, 'cluster-status': 'unknown', 'checked-at': '2026-11-19T09:45:00Z' },
      // Reachable, but ACM reports the cluster itself as unhealthy.
      { 'cluster-name': 'prod-eu-central1', 'cluster-api-url': 'https://api.prod-eu.example.com:6443', online: true, 'cluster-status': 'unhealthy', 'checked-at': '2026-11-19T09:45:00Z' },
    ],
  },
  status: 'ready',
};

// ─── USERS ───

const mockUsers = [
  { userId: 'admin@preview.local', name: 'Preview', surname: 'User', role: 'admin', organization: 'Krkn', active: true, created: '2026-06-01T00:00:00Z', lastLogin: '2026-08-18T10:00:00Z' },
  { userId: 'alice.engineer@preview.local', name: 'Alice', surname: 'Engineer', role: 'user', organization: 'Platform Team', active: true, created: '2026-06-15T00:00:00Z', lastLogin: '2026-08-17T14:00:00Z' },
  { userId: 'bob.chaos@preview.local', name: 'Bob', surname: 'Chaos', role: 'admin', organization: 'Chaos Engineering', active: true, created: '2026-06-10T00:00:00Z', lastLogin: '2026-08-18T09:30:00Z' },
  { userId: 'carol.devops@preview.local', name: 'Carol', surname: 'DevOps', role: 'user', organization: 'Platform Team', active: true, created: '2026-06-20T00:00:00Z', lastLogin: '2026-08-16T16:45:00Z' },
  { userId: 'david.sre@preview.local', name: 'David', surname: 'SRE', role: 'user', organization: 'Site Reliability', active: true, created: '2026-06-25T00:00:00Z', lastLogin: '2026-08-18T08:15:00Z' },
  { userId: 'emma.platform@preview.local', name: 'Emma', surname: 'Platform', role: 'user', organization: 'Platform Team', active: false, created: '2026-07-01T00:00:00Z', lastLogin: '2026-07-30T11:00:00Z' },
  { userId: 'frank.ops@preview.local', name: 'Frank', surname: 'Ops', role: 'user', organization: 'Operations', active: true, created: '2026-07-05T00:00:00Z', lastLogin: '2026-08-15T13:20:00Z' },
  { userId: 'grace.qa@preview.local', name: 'Grace', surname: 'QA', role: 'user', organization: 'Quality Assurance', active: true, created: '2026-07-10T00:00:00Z', lastLogin: '2026-08-17T10:00:00Z' },
  { userId: 'henry.security@preview.local', name: 'Henry', surname: 'Security', role: 'admin', organization: 'Security Team', active: true, created: '2026-07-15T00:00:00Z', lastLogin: '2026-08-18T07:00:00Z' },
  { userId: 'iris.cloud@preview.local', name: 'Iris', surname: 'Cloud', role: 'user', organization: 'Cloud Infrastructure', active: true, created: '2026-07-20T00:00:00Z', lastLogin: '2026-08-14T15:30:00Z' },
  { userId: 'jack.network@preview.local', name: 'Jack', surname: 'Network', role: 'user', organization: 'Network Team', active: false, created: '2026-07-25T00:00:00Z', lastLogin: '2026-08-01T09:00:00Z' },
  { userId: 'karen.monitoring@preview.local', name: 'Karen', surname: 'Monitoring', role: 'user', organization: 'Observability', active: true, created: '2026-08-01T00:00:00Z', lastLogin: '2026-08-17T12:45:00Z' },
];

// ─── GROUPS ───

const mockGroups = [
  { name: 'chaos-engineers', description: 'Chaos engineering team', createdAt: '2026-06-01T00:00:00Z', memberCount: 5, clusterPermissions: { 'https://api.staging-east.example.com:6443': { actions: ['view', 'run', 'cancel'] } } },
  { name: 'platform-team', description: 'Platform engineering', createdAt: '2026-06-10T00:00:00Z', memberCount: 3, clusterPermissions: {} },
  { name: 'sre-team', description: 'Site reliability engineers', createdAt: '2026-06-15T00:00:00Z', memberCount: 4, clusterPermissions: { 'https://api.staging-east.example.com:6443': { actions: ['view', 'run'] }, 'https://api.prod.example.com:6443': { actions: ['view'] } } },
];

// ─── REGISTRIES ───

let mockRegistries: RegistryDetails[] = [
  { name: 'default', registryUrl: 'quay.io', scenarioRepository: 'krkn-chaos/krkn-hub', authType: 'token', description: 'Default krkn scenario registry', skipTls: false, insecure: false, groups: [], availableToAll: true, createdAt: '2026-06-01T00:00:00Z' },
  { name: 'private-preview', registryUrl: 'registry.example.test', scenarioRepository: 'krkn/scenarios', authType: 'token', description: 'Private registry preview', skipTls: false, insecure: false, groups: [], availableToAll: true, aiOrchestratorTag: 'orchestrator-preview', aiResultUploaderTag: 'result-uploader-preview', workloadImageTags: { hog: 'hog-preview', tools: 'tools-preview' } },
];

// ─── PROVIDERS ───

const mockProviders = [
  { name: 'aws', active: true, lastHeartbeat: '2026-07-08T10:00:00Z' },
  { name: 'gcp', active: true, lastHeartbeat: '2026-07-08T09:55:00Z' },
  { name: 'azure', active: false, lastHeartbeat: null },
];

// ─── TARGETS ───

const mockTargets = [
  { uuid: 'target-001', clusterName: 'staging-us-east-1', clusterAPIURL: 'https://api.staging-east.example.com:6443', secretType: 'kubeconfig', ready: true, createdAt: '2026-07-01T12:00:00Z' },
  { uuid: 'target-002', clusterName: 'staging-eu-west-1', clusterAPIURL: 'https://api.staging-west.example.com:6443', secretType: 'kubeconfig', ready: true, createdAt: '2026-07-01T12:00:00Z' },
  { uuid: 'target-003', clusterName: 'prod-us-central1', clusterAPIURL: 'https://api.prod.example.com:6443', secretType: 'token', ready: true, createdAt: '2026-06-30T08:00:00Z' },
  // Registered and ready, but discovery reports its API server as unreachable.
  { uuid: 'target-004', clusterName: 'chaos-lab-unreachable', clusterAPIURL: 'https://api.chaos-lab-unreachable.example.com:6443', secretType: 'kubeconfig', ready: true, createdAt: '2026-11-02T15:20:00Z' },
  // Registered and reachable, but ACM reports the cluster as unhealthy.
  { uuid: 'target-005', clusterName: 'prod-eu-central1', clusterAPIURL: 'https://api.prod-eu.example.com:6443', secretType: 'kubeconfig', ready: true, createdAt: '2026-11-05T09:10:00Z' },
  // Not registered as ready, so discovery excludes it from every picker.
  { uuid: 'target-006', clusterName: 'retired-lab-cluster', clusterAPIURL: 'https://api.retired-lab.example.com:6443', secretType: 'token', ready: false, createdAt: '2026-10-21T11:00:00Z' },
];

// ─── SCENARIOS (ScenarioTag) ───

const mockScenarios = [
  { name: 'pod-disruption', description: 'Disrupts pods in target namespaces', signature_status: 'signed' },
  { name: 'node-cpu-hog', description: 'Stresses CPU on target nodes', signature_status: 'unsigned' },
  { name: 'network-chaos', description: 'Introduces network latency and packet loss', signature_status: 'untrusted' },
  { name: 'container-kill', description: 'Kills containers in target pods', signature_status: 'unknown' },
  { name: 'time-skew', description: 'Skews system time on target nodes', signature_status: 'signed' },
  { name: 'node-scenarios', description: 'Node-level chaos scenarios requiring cloud provider credentials', signature_status: 'unknown' },
];

// ─── FILES (FileInfo for listings) ───

const mockFiles = [
  { fileId: 'file-001', fileName: 'kubeconfig-staging', availableToAll: false, groups: ['chaos-engineers'], filePurpose: 'file', categories: [], fileType: 'kubeconfig' },
  { fileId: 'file-002', fileName: 'metrics.yaml', description: 'Prometheus metrics config', availableToAll: true, filePurpose: 'file', categories: ['cluster-reliability'], fileType: 'metrics' },
  { fileId: 'file-003', fileName: 'workflow.json', workflowName: 'chaos-daily-suite', description: 'Daily chaos workflow', availableToAll: true, filePurpose: 'workflow-template', categories: ['network-chaos'], fileType: 'workflow' },
  { fileId: 'file-004', fileName: 'alerts-custom.yaml', description: 'Custom alerting rules', availableToAll: false, groups: ['platform-team'], filePurpose: 'resiliency-score', categories: ['cluster-reliability', 'network-chaos'], fileType: 'alerts' },
];

const mockCategories: CategoryResponse[] = [
  { name: 'cluster-reliability', color: '#0066CC', availableToAll: true, createdBy: 'admin@preview.local' },
  { name: 'network-chaos', color: '#CB7832', groups: ['chaos-engineers'], availableToAll: false, createdBy: 'admin@preview.local' },
];

function updateMockCategoryAssociation(
  categoryName: string,
  entityType: string,
  entityName: string,
  associated: boolean,
) {
  if (!mockCategories.some((category) => category.name === categoryName)) {
    return HttpResponse.json({ error: 'not_found', message: 'Category not found' }, { status: 404 });
  }

  const entity = entityType === 'scenario-runs'
    ? mockScenarioRuns.find((run) => run.scenarioRunName === entityName)
    : entityType === 'graph-runs'
      ? mockGraphRuns.find((run) => run.name === entityName)
      : undefined;
  if (!entity) {
    return HttpResponse.json({ error: 'not_found', message: 'Run not found' }, { status: 404 });
  }

  const currentCategories = entity.categories || [];
  entity.categories = associated
    ? Array.from(new Set([...currentCategories, categoryName])).sort()
    : currentCategories.filter((name) => name !== categoryName);

  return HttpResponse.json({ category: categoryName, entityType, entityName, associated });
}

// ─── WORKFLOWS (WorkflowInfo for listings) ───

const mockWorkflows = [
  { workflowId: 'wf-001', workflowName: 'chaos-daily-suite', description: 'Daily chaos workflow for staging', nodeCount: 4 },
  { workflowId: 'wf-002', workflowName: 'resilience-quick-check', description: 'Quick resilience validation', nodeCount: 2 },
  { workflowId: 'wf-dummy', workflowName: 'dummy-scenario-pair', description: 'Two-node preview workflow using dummy-scenario', nodeCount: 2 },
];

const mockWorkflowDetail = {
  workflowId: 'wf-001',
  workflowName: 'chaos-daily-suite',
  description: 'Daily chaos workflow for staging',
  availableToAll: true,
  graph: {
    'node-1': { name: 'pod-disruption', env: { NAMESPACE: 'default' } },
    'node-2': { name: 'node-cpu-hog', env: {}, depends_on: 'node-1' },
  },
  studioLayout: {
    edges: [{ source: 'node-1', target: 'node-2' }],
    nextNodeNumber: 3,
    nodes: [
      { nodeId: 'node-1', position: { x: 100, y: 200 }, status: 'configured' },
      { nodeId: 'node-2', position: { x: 400, y: 200 }, status: 'configured' },
    ],
  },
  createdAt: '2026-07-01T00:00:00Z',
  updatedAt: '2026-07-02T08:00:00Z',
  createdBy: 'admin@preview.local',
};

const mockDummyWorkflowDetail = {
  workflowId: 'wf-dummy',
  workflowName: 'dummy-scenario-pair',
  description: 'Two-node preview workflow using dummy-scenario',
  availableToAll: true,
  graph: {
    'dummy-node-1': { name: 'dummy-scenario', image: 'quay.io/krkn-chaos/krkn-hub:dummy-scenario', env: {} },
    'dummy-node-2': { name: 'dummy-scenario', image: 'quay.io/krkn-chaos/krkn-hub:dummy-scenario', env: {}, depends_on: 'dummy-node-1' },
  },
  studioLayout: {
    edges: [{ id: 'dummy-node-1-dummy-node-2', source: 'dummy-node-1', target: 'dummy-node-2' }],
    nextNodeNumber: 3,
    nodes: [
      {
        nodeId: 'dummy-node-1',
        position: { x: 100, y: 200 },
        status: 'configured',
        config: {
          registryType: 'public',
          registryConfig: {},
          scenarioName: 'dummy-scenario',
          scenarioImage: 'quay.io/krkn-chaos/krkn-hub:dummy-scenario',
          scenarioFormValues: {},
        },
      },
      {
        nodeId: 'dummy-node-2',
        position: { x: 400, y: 200 },
        status: 'configured',
        config: {
          registryType: 'public',
          registryConfig: {},
          scenarioName: 'dummy-scenario',
          scenarioImage: 'quay.io/krkn-chaos/krkn-hub:dummy-scenario',
          scenarioFormValues: {},
        },
      },
    ],
  },
  createdAt: '2026-07-02T00:00:00Z',
  updatedAt: '2026-07-02T00:00:00Z',
  createdBy: 'admin@preview.local',
};

function b64(s: string) { return btoa(s); }

export const handlers = [
  ...krknAiHandlers,
  ...krknAiDownloadHandlers,
  ...visualizeHandlers,
  http.get(`${BASE}/health`, () =>
    HttpResponse.json({ status: 'healthy', scenarioRunBaselineSupported: true }),
  ),
  // ─── AUTH ───
  http.get(`${BASE}/auth/is-registered`, () =>
    HttpResponse.json({ registered: true }),
  ),
  http.post(`${BASE}/auth/login`, () =>
    HttpResponse.json({
      token: 'mock-preview-jwt-token',
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      userId: 'admin@preview.local',
      role: 'admin',
      name: 'Preview',
      surname: 'User',
      organization: 'Krkn',
    }),
  ),
  http.post(`${BASE}/auth/register`, () =>
    HttpResponse.json({ message: 'User registered successfully', userId: 'admin@preview.local', role: 'admin' }),
  ),

  // ─── GROUPS ───
  http.get(`${BASE}/groups`, () =>
    HttpResponse.json({
      groups: [
        { name: 'krkn-admins', role: 'admin' },
        { name: 'krkn-users', role: 'user' },
      ]
    }),
  ),

  // ─── TARGET CREATION & POLLING ───
  http.post(`${BASE}/targets`, () =>
    HttpResponse.json({ uuid: 'mock-target-001', message: 'Target created' }),
  ),
  http.get(`${BASE}/targets/:uuid`, () =>
    new HttpResponse(null, { status: 200 }),
  ),
  http.delete(`${BASE}/targets/:uuid`, ({ params }) =>
    HttpResponse.json({ uuid: params.uuid as string, message: 'Target deleted' }),
  ),

  // ─── CLUSTERS ───
  http.get(`${BASE}/clusters`, () => HttpResponse.json(mockClusters)),
  http.get(`${BASE}/nodes`, () =>
    HttpResponse.json({ nodes: ['ip-10-0-1-100.ec2.internal', 'ip-10-0-1-101.ec2.internal'] }),
  ),
  http.get(`${BASE}/cluster-resources`, ({ request }) => {
    const query = new URL(request.url).searchParams;
    const namespace = query.get('namespace');
    const itemsByResource = {
      namespaces: ['default', 'kube-system', 'shop', 'robot-shop'].map((name) => ({ metadata: { name } })),
      nodes: ['ip-10-0-1-100.ec2.internal', 'ip-10-0-1-101.ec2.internal'].map((name) => ({ metadata: { name, labels: { 'node-role.kubernetes.io/worker': '' } } })),
      pods: [{ metadata: { name: 'web-0', namespace: 'shop', labels: { app: 'web' } }, spec: { containers: [{ name: 'web' }] } }],
      services: [{ metadata: { name: 'frontend', namespace: 'shop', labels: { app: 'frontend' } }, spec: { selector: { app: 'web' } } }],
      pvcs: [{ metadata: { name: 'shop-data', namespace: 'shop' } }],
      vmi: [{ metadata: { name: 'demo-vm', namespace: 'default', labels: { app: 'demo' } } }],
      serviceaccounts: [{ metadata: { name: 'default', namespace: 'shop' } }],
    };
    const resource = query.get('resource') as keyof typeof itemsByResource;
    const items = itemsByResource[resource] ?? [];
    return HttpResponse.json({ items: namespace ? items.filter((item) => 'namespace' in item.metadata && item.metadata.namespace === namespace) : items });
  }),

  // ─── SCENARIOS ───
  http.post(`${BASE}/scenarios`, () =>
    HttpResponse.json({ scenarios: mockScenarios }),
  ),
  http.post(`${BASE}/scenarios/detail/:scenarioName`, ({ params }) => {
    const name = params.scenarioName as string;
    return HttpResponse.json({
      name,
      title: name,
      description: `Chaos scenario: ${name}`,
      fields: [
        { name: 'namespace', short_description: 'Target namespace', description: 'Kubernetes namespace to target', variable: 'NAMESPACE', type: 'string', required: true, default: 'default', cluster_object: { source: 'namespace_name' } },
        { name: 'duration', short_description: 'Duration in seconds', description: 'How long the chaos should run', variable: 'DURATION', type: 'number', required: false, default: '60' },
        { name: 'label_selector', short_description: 'Pod selector', description: 'Label selector for target pods', variable: 'LABEL_SELECTOR', type: 'string', required: false, default: '', cluster_object: { source: 'pod_label_selector', namespace_variable: 'NAMESPACE' } },
      ],
    });
  }),
  http.post(`${BASE}/scenarios/globals/:scenarioName`, ({ params }) => {
    const name = params.scenarioName as string;
    return HttpResponse.json({
      name,
      title: `${name} globals`,
      description: `Global configuration for ${name}`,
      fields: [
        { name: 'iterations', short_description: 'Number of iterations', description: 'Number of iterations to run', variable: 'ITERATIONS', type: 'number', required: false, default: '1' },
        { name: 'daemon_mode', short_description: 'Daemon mode', description: 'Run in daemon mode', variable: 'DAEMON_MODE', type: 'boolean', required: false, default: 'false' },
        { name: 'alerts_path', short_description: 'Alerts rules file', description: 'Prometheus alert rules evaluated while scoring the run; defaults to the built-in profile', variable: 'ALERTS_PATH', type: 'file', required: false, default: 'config/alerts.yaml', mount_path: '/home/krkn/config/alerts.yaml' },
      ],
    });
  }),

  // ─── SCENARIO RUNS ───
  http.get(`${BASE}/scenarios/run`, ({ request }) => {
    const url = new URL(request.url);
    const page = parseInt(url.searchParams.get('page') || '0', 10);
    const limit = parseInt(url.searchParams.get('limit') || '0', 10);
    const aiChildren = listPreviewAiChildren();
    const labelSelector = url.searchParams.get('labelSelector');
    const scenarioRuns = labelSelector?.startsWith('krkn.dev/ai-run=')
      ? aiChildren.filter((child) => child.parentRunName === labelSelector.slice('krkn.dev/ai-run='.length)).map((child) => child.run)
      : [...mockScenarioRuns, ...aiChildren.map((child) => child.run)];

    if (page > 0 && limit > 0) {
      const total = scenarioRuns.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const offset = (page - 1) * limit;
      const pageItems = scenarioRuns.slice(offset, offset + limit);
      return HttpResponse.json({
        scenarioRuns: pageItems,
        pagination: { page, limit, total, totalPages },
      });
    }

    return HttpResponse.json({
      scenarioRuns,
      pagination: { page: 1, limit: scenarioRuns.length, total: scenarioRuns.length, totalPages: 1 },
    });
  }),
  http.post(`${BASE}/scenarios/run`, () =>
    HttpResponse.json({
      scenarioRunName: 'preview-run-' + Date.now().toString(36),
      targetClusters: { 'krkn-operator': ['staging-us-east-1'] },
      totalTargets: 1,
    }),
  ),
  http.get(`${BASE}/scenarios/run/:scenarioRunName`, ({ params }) => {
    const aiChild = listPreviewAiChildren().find((child) => child.run.scenarioRunName === params.scenarioRunName);
    if (aiChild) return HttpResponse.json(aiChild.run);
    if (String(params.scenarioRunName).startsWith('preview-ai-child-')) return HttpResponse.json({ message: 'Preview scenario run not found' }, { status: 404 });
    const run = mockScenarioRuns.find((r) => r.scenarioRunName === params.scenarioRunName);
    return run ? HttpResponse.json(run) : HttpResponse.json(mockScenarioRuns[0]);
  }),
  http.get(`${BASE}/scenarios/run/:scenarioRunName/reports/status`, ({ params }) => {
    const run = mockScenarioRuns.find((r) => r.scenarioRunName === params.scenarioRunName);
    const available = run?.phase === 'Succeeded';
    return HttpResponse.json({
      generated: available,
      htmlAvailable: available,
      pdfAvailable: available,
      fileSize: available ? 1024 : 0,
      message: available ? 'Preview report available' : undefined,
    });
  }),
  http.get(`${BASE}/scenarios/run/:scenarioRunName/reports/summary.html`, () =>
    new HttpResponse('<html><body>Preview report</body></html>', {
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    }),
  ),
  http.get(`${BASE}/scenarios/run/:scenarioRunName/reports/summary.pdf`, () =>
    new HttpResponse('%PDF-1.4 preview report', {
      headers: { 'Content-Type': 'application/pdf' },
    }),
  ),
  http.delete(`${BASE}/scenarios/run/:scenarioRunName`, () =>
    new HttpResponse(null, { status: 204 }),
  ),
  http.delete(`${BASE}/scenarios/run/jobs/:jobId`, () =>
    new HttpResponse(null, { status: 204 }),
  ),

  // ─── GRAPH RUNS ───
  http.get(`${BASE}/graphruns`, () => HttpResponse.json(mockGraphRuns)),
  http.get(`${BASE}/graphruns/:name`, ({ params }) => {
    const detail = mockGraphRunDetails[params.name as string];
    if (detail) return HttpResponse.json(detail);
    const run = mockGraphRuns.find((r) => r.name === params.name);
    return HttpResponse.json(run || mockGraphRuns[0]);
  }),
  http.post(`${BASE}/graphruns`, () => {
    const name = 'preview-graph-' + Date.now().toString(36);
    return HttpResponse.json({
      name,
      namespace: 'krkn-operator-system',
      creationTimestamp: new Date().toISOString(),
      spec: {
        graph: {},
        targetRequestId: 'target-001',
        targetClusters: { 'krkn-operator': ['staging-us-east-1'] },
        ownerUserId: 'admin@preview.local',
      },
      status: {
        phase: 'Pending',
        summary: { totalNodes: 0, completedNodes: 0, runningNodes: 0, failedNodes: 0, pendingNodes: 0 },
        nodeStatuses: [],
        resolvedLevels: [],
      },
    });
  }),
  http.delete(`${BASE}/graphruns/:name`, () =>
    new HttpResponse(null, { status: 204 }),
  ),

  // ─── DASHBOARD ───
  http.get(`${BASE}/dashboard/active-runs`, () =>
    HttpResponse.json({
      totalActiveRuns: 2,
      totalClusters: 3,
      clusterRuns: {
        'staging-us-east-1': ['network-chaos-run-03'],
        'prod-us-central1': [],
        'staging-eu-west-1': [],
      },
    }),
  ),

  // ─── OPERATOR TARGETS (CRUD) ───
  http.get(`${BASE}/operator/targets`, () =>
    HttpResponse.json({ targets: mockTargets }),
  ),
  http.get(`${BASE}/operator/targets/:uuid`, ({ params }) => {
    const t = mockTargets.find((x) => x.uuid === params.uuid);
    return HttpResponse.json(t || mockTargets[0]);
  }),
  http.post(`${BASE}/operator/targets`, () =>
    HttpResponse.json({ uuid: 'mock-target-new', message: 'Target created' }),
  ),
  http.put(`${BASE}/operator/targets/:uuid`, ({ params }) =>
    HttpResponse.json({ uuid: params.uuid as string, message: 'Target updated' }),
  ),
  http.delete(`${BASE}/operator/targets/:uuid`, ({ params }) =>
    HttpResponse.json({ uuid: params.uuid as string, message: 'Target deleted' }),
  ),

  // ─── USERS (CRUD) ───
  http.get(`${BASE}/users`, () =>
    HttpResponse.json({ users: mockUsers }),
  ),
  http.get(`${BASE}/users/:userId`, ({ params }) => {
    const u = mockUsers.find((x) => x.userId === params.userId);
    return HttpResponse.json(u || mockUsers[0]);
  }),
  http.post(`${BASE}/users`, () =>
    HttpResponse.json({ userId: 'new-user@preview.local', message: 'User created' }),
  ),
  http.patch(`${BASE}/users/:userId/password`, () =>
    HttpResponse.json({ userId: 'admin@preview.local', message: 'Password changed' }),
  ),
  http.patch(`${BASE}/users/:userId`, ({ params }) =>
    HttpResponse.json({ userId: params.userId as string, message: 'User updated' }),
  ),
  http.delete(`${BASE}/users/:userId`, ({ params }) =>
    HttpResponse.json({ userId: params.userId as string, message: 'User deleted' }),
  ),

  // ─── GROUPS (CRUD) ───
  http.get(`${BASE}/groups`, () =>
    HttpResponse.json({ groups: mockGroups }),
  ),
  http.get(`${BASE}/groups/:groupName/members`, () =>
    HttpResponse.json({
      members: [
        { userId: 'admin@preview.local', name: 'Preview', surname: 'User', role: 'admin' },
        { userId: 'user1@preview.local', name: 'Alice', surname: 'Engineer', role: 'user' },
      ],
    }),
  ),
  http.get(`${BASE}/groups/:groupName`, ({ params }) => {
    const g = mockGroups.find((x) => x.name === params.groupName);
    return HttpResponse.json(g || mockGroups[0]);
  }),
  http.post(`${BASE}/groups`, () =>
    HttpResponse.json({ name: 'new-group', message: 'Group created' }),
  ),
  http.patch(`${BASE}/groups/:groupName`, ({ params }) =>
    HttpResponse.json({ name: params.groupName as string, message: 'Group updated' }),
  ),
  http.delete(`${BASE}/groups/:groupName`, ({ params }) =>
    HttpResponse.json({ name: params.groupName as string, message: 'Group deleted' }),
  ),
  http.post(`${BASE}/groups/:groupName/members`, ({ params }) =>
    HttpResponse.json({ groupName: params.groupName as string, userId: 'new-member@preview.local', message: 'Member added' }),
  ),
  http.delete(`${BASE}/groups/:groupName/members/:userId`, ({ params }) =>
    HttpResponse.json({ groupName: params.groupName as string, userId: params.userId as string, message: 'Member removed' }),
  ),

  // ─── MCP CLIENTS (admin-managed service accounts) ───
  http.get(`${BASE}/mcp-clients`, () =>
    HttpResponse.json({
      mcpClients: [
        {
          name: 'ci-runner',
          description: 'CI pipeline MCP client for automated chaos runs',
          disabled: false,
          groups: ['chaos-engineers'],
          tokenId: 'tok-ci-001',
          tokenIssuedAt: '2026-10-01T12:00:00Z',
          tokenExpiresAt: '2027-01-01T12:00:00Z',
          lastUsedAt: '2026-11-10T09:30:00Z',
          createdAt: '2026-10-01T12:00:00Z',
        },
        {
          name: 'nightly-batch',
          description: 'Nightly batch execution MCP client',
          disabled: true,
          groups: [],
          tokenId: '',
          createdAt: '2026-09-15T08:00:00Z',
        },
      ],
      total: 2,
      mcpEnabled: true,
    }),
  ),
  http.get(`${BASE}/mcp-clients/:name`, ({ params }) =>
    HttpResponse.json({
      name: params.name as string,
      description: 'CI pipeline MCP client for automated chaos runs',
      disabled: false,
      groups: ['chaos-engineers'],
      tokenId: 'tok-ci-001',
      tokenIssuedAt: '2026-10-01T12:00:00Z',
      tokenExpiresAt: '2027-01-01T12:00:00Z',
      lastUsedAt: '2026-11-10T09:30:00Z',
      createdAt: '2026-10-01T12:00:00Z',
    }),
  ),
  http.post(`${BASE}/mcp-clients`, () =>
    HttpResponse.json({
      name: 'new-mcp-client',
      description: '',
      disabled: false,
      groups: [],
      tokenId: '',
      createdAt: '2026-11-11T00:00:00Z',
    }, { status: 201 }),
  ),
  http.patch(`${BASE}/mcp-clients/:name`, ({ params }) =>
    HttpResponse.json({
      name: params.name as string,
      description: 'Updated MCP client',
      disabled: false,
      groups: ['chaos-engineers'],
      tokenId: 'tok-ci-001',
      createdAt: '2026-10-01T12:00:00Z',
    }),
  ),
  http.delete(`${BASE}/mcp-clients/:name`, () =>
    new HttpResponse(null, { status: 204 }),
  ),
  http.post(`${BASE}/mcp-clients/:name/token`, () =>
    HttpResponse.json({
      token: 'krkn_mcpclient_demo.PREVIEW-NOT-A-REAL-TOKEN',
      tokenId: 'tok-preview-001',
      expiresAt: '2027-02-11T00:00:00Z',
      message: 'Token issued — copy it now, it will not be shown again',
    }, { status: 201 }),
  ),
  http.delete(`${BASE}/mcp-clients/:name/token`, () =>
    new HttpResponse(null, { status: 204 }),
  ),

  // ─── REGISTRIES (CRUD) ───
  http.get(`${BASE}/registries`, () =>
    HttpResponse.json({ registries: mockRegistries }),
  ),
  http.get(`${BASE}/registries/available`, () => {
    const registries: AvailableRegistry[] = mockRegistries.map((registry) => ({
      name: registry.name,
      registryUrl: registry.registryUrl,
      scenarioRepository: registry.scenarioRepository,
      description: registry.description,
      aiOrchestratorTag: registry.aiOrchestratorTag,
      aiResultUploaderTag: registry.aiResultUploaderTag,
      workloadImageTags: registry.workloadImageTags,
    }));
    return HttpResponse.json({ registries });
  }),
  http.get(`${BASE}/registries/:name`, ({ params }) => {
    const registry = mockRegistries.find((item) => item.name === params.name);
    return registry ? HttpResponse.json(registry) : HttpResponse.json({ message: 'Registry not found' }, { status: 404 });
  }),
  http.post(`${BASE}/registries`, async ({ request }) => {
    const body = await request.json() as Partial<RegistryDetails>;
    const registry: RegistryDetails = {
      name: body.name || 'new-registry',
      registryUrl: body.registryUrl || '',
      scenarioRepository: body.scenarioRepository || '',
      authType: body.authType === 'password' ? 'password' : 'token',
      description: body.description,
      skipTls: body.skipTls ?? false,
      insecure: body.insecure ?? false,
      groups: body.groups ?? [],
      availableToAll: body.availableToAll ?? false,
      aiOrchestratorTag: body.aiOrchestratorTag,
      aiResultUploaderTag: body.aiResultUploaderTag,
      workloadImageTags: body.workloadImageTags,
    };
    mockRegistries = [...mockRegistries.filter((item) => item.name !== registry.name), registry];
    return HttpResponse.json({ name: registry.name, message: 'Registry created' }, { status: 201 });
  }),
  http.put(`${BASE}/registries/:name`, async ({ params, request }) => {
    const name = String(params.name);
    const body = await request.json() as Partial<RegistryDetails>;
    const current = mockRegistries.find((item) => item.name === name);
    if (!current) return HttpResponse.json({ message: 'Registry not found' }, { status: 404 });
    const updated: RegistryDetails = {
      ...current,
      registryUrl: body.registryUrl ?? current.registryUrl,
      scenarioRepository: body.scenarioRepository ?? current.scenarioRepository,
      authType: body.authType ?? current.authType,
      description: body.description ?? current.description,
      skipTls: body.skipTls ?? current.skipTls,
      insecure: body.insecure ?? current.insecure,
      groups: body.groups ?? current.groups,
      availableToAll: body.availableToAll ?? current.availableToAll,
      aiOrchestratorTag: body.aiOrchestratorTag ?? (body.aiOrchestratorTag === '' ? '' : current.aiOrchestratorTag),
      aiResultUploaderTag: body.aiResultUploaderTag ?? (body.aiResultUploaderTag === '' ? '' : current.aiResultUploaderTag),
      workloadImageTags: body.workloadImageTags ?? current.workloadImageTags,
    };
    mockRegistries = mockRegistries.map((item) => item.name === name ? updated : item);
    return HttpResponse.json({ name, message: 'Registry updated' });
  }),
  http.delete(`${BASE}/registries/:name`, ({ params }) =>
    HttpResponse.json({ name: params.name as string, message: 'Registry deleted' }),
  ),

  // ─── PROVIDERS ───
  http.get(`${BASE}/providers`, () =>
    HttpResponse.json({ providers: mockProviders }),
  ),
  http.patch(`${BASE}/providers/:name`, ({ params }) =>
    HttpResponse.json({ message: 'Provider updated', name: params.name as string, active: true }),
  ),
  http.get(`${BASE}/operator/signature-verification`, () =>
    HttpResponse.json({ enabled: false }),
  ),
  http.patch(`${BASE}/operator/signature-verification`, async ({ request }) => {
    const body = await request.json() as { enabled?: boolean };
    return HttpResponse.json({ enabled: body.enabled === true });
  }),
  http.post(`${BASE}/provider-config`, () =>
    HttpResponse.json({ uuid: 'mock-provider-config-001' }),
  ),
  http.get(`${BASE}/provider-config/:uuid`, () =>
    HttpResponse.json({
      uuid: 'mock-provider-config-001',
      status: 'Completed',
      config_data: {
        aws: {
          'config-schema': JSON.stringify((() => {
            const groups = [
              { name: 'ACM_SECRET_GROUP', short_description: 'ACM/OCM Secret Selection', description: 'Select secrets for direct API connection to managed clusters.', variable: 'ACM_SECRET_GROUP', type: 'group', required: 'false', secret: 'false' },
              { name: 'ACM_USE_PROXY_GROUP', short_description: 'Cluster Proxy Configuration', description: 'Enable cluster proxy connection for managed clusters.', variable: 'ACM_USE_PROXY_GROUP', type: 'group', required: 'false', secret: 'false' },
            ];
            const clusterNames = [
              'local-cluster', ...Array.from({ length: 30 }, (_, i) => `managed-cluster-${i + 1}`)
            ];
            const secrets = clusterNames.map(c => {
              const varName = c.replace(/-/g, '_').toUpperCase();
              return { name: `ACM_SECRET_${varName}`, short_description: `Secret for ${c}`, description: `Select the secret for ${c} authentication.`, variable: `ACM_SECRET_${varName}`, default: 'application-manager', separator: ',', allowed_values: 'application-manager,klusterlet-addon-workmgr-log', mutually_excludes: `ACM_USE_PROXY_${varName}`, group: 'ACM_SECRET_GROUP', type: 'enum', required: true, secret: false };
            });
            const proxies = clusterNames.map((c, i) => {
              const varName = c.replace(/-/g, '_').toUpperCase();
              return { name: `ACM_USE_PROXY_${varName}`, short_description: `Proxy mode for ${c}`, description: `Enable cluster proxy for ${c} instead of direct API access.`, variable: `ACM_USE_PROXY_${varName}`, default: i % 3 === 0 ? 'true' : 'false', separator: ',', allowed_values: 'true,false', mutually_excludes: `ACM_SECRET_${varName}`, group: 'ACM_USE_PROXY_GROUP', type: 'enum', required: false, secret: false };
            });
            return [...groups, ...secrets, ...proxies];
          })()),
          'config-map': 'krkn-acm-config',
          namespace: 'krkn-operator-system',
        },
      },
    }),
  ),
  http.post(`${BASE}/provider-config/:uuid`, () =>
    HttpResponse.json({ success: true, message: 'Configuration saved' }),
  ),

  // ─── FILES (CRUD) ───
  http.get(`${BASE}/files/available`, () =>
    HttpResponse.json({ files: mockFiles }),
  ),
  http.get(`${BASE}/files`, () =>
    HttpResponse.json({ files: mockFiles }),
  ),
  http.get(`${BASE}/files/:fileId`, ({ params }) => {
    const f = mockFiles.find((x) => x.fileId === params.fileId);
    const base = f || mockFiles[0];
    return HttpResponse.json({ ...base, content: '# Mock file content\nkey: value\n' });
  }),
  http.post(`${BASE}/files`, () =>
    HttpResponse.json({ message: 'File created', fileId: 'file-new-' + Date.now().toString(36) }),
  ),
  http.put(`${BASE}/files/:fileId`, ({ params }) =>
    HttpResponse.json({ message: 'File updated', fileId: params.fileId as string }),
  ),
  http.delete(`${BASE}/files/:fileId`, () =>
    HttpResponse.json({ message: 'File deleted' }),
  ),

  // ─── CATEGORIES (v2 CRUD) ───
  http.get(`${V2_BASE}/categories`, () =>
    HttpResponse.json({ categories: mockCategories, total: mockCategories.length }),
  ),
  http.get(`${V2_BASE}/categories/:name`, ({ params }) => {
    const category = mockCategories.find((item) => item.name === params.name);
    return category
      ? HttpResponse.json(category)
      : HttpResponse.json({ error: 'not_found', message: 'Category not found' }, { status: 404 });
  }),
  http.post(`${V2_BASE}/categories`, async ({ request }) => {
    const body = await request.json() as {
      name: string;
      color?: string;
      groups?: string[];
      availableToAll: boolean;
    };
    if (mockCategories.some((item) => item.name === body.name)) {
      return HttpResponse.json({ error: 'conflict', message: 'Category already exists' }, { status: 409 });
    }
    const category = { ...body, createdBy: 'admin@preview.local' };
    mockCategories.push(category);
    return HttpResponse.json(category, { status: 201 });
  }),
  http.put(`${V2_BASE}/categories/:name`, async ({ params, request }) => {
    const index = mockCategories.findIndex((item) => item.name === params.name);
    if (index < 0) {
      return HttpResponse.json({ error: 'not_found', message: 'Category not found' }, { status: 404 });
    }
    const body = await request.json() as {
      color?: string;
      groups?: string[];
      availableToAll?: boolean;
    };
    mockCategories[index] = { ...mockCategories[index], ...body };
    return HttpResponse.json(mockCategories[index]);
  }),
  http.delete(`${V2_BASE}/categories/:name`, ({ params }) => {
    const index = mockCategories.findIndex((item) => item.name === params.name);
    if (index < 0) {
      return HttpResponse.json({ error: 'not_found', message: 'Category not found' }, { status: 404 });
    }
    [...mockScenarioRuns, ...mockGraphRuns].forEach((run) => {
      run.categories = (run.categories || []).filter((category) => category !== params.name);
    });
    mockCategories.splice(index, 1);
    return HttpResponse.json({ message: 'Category deleted successfully' });
  }),
  http.put(`${V2_BASE}/categories/:category/entities/:entityType/:entityName`, ({ params }) =>
    updateMockCategoryAssociation(params.category as string, params.entityType as string, params.entityName as string, true),
  ),
  http.delete(`${V2_BASE}/categories/:category/entities/:entityType/:entityName`, ({ params }) =>
    updateMockCategoryAssociation(params.category as string, params.entityType as string, params.entityName as string, false),
  ),

  // ─── WORKFLOWS (CRUD) ───
  http.get(`${BASE}/workflows/available`, () =>
    HttpResponse.json({ workflows: mockWorkflows }),
  ),
  http.get(`${BASE}/workflows/:workflowId`, ({ params }) => {
    if (params.workflowId === 'wf-001') return HttpResponse.json(mockWorkflowDetail);
    if (params.workflowId === 'wf-dummy') return HttpResponse.json(mockDummyWorkflowDetail);
    return HttpResponse.json({ ...mockWorkflowDetail, workflowId: params.workflowId, workflowName: 'loaded-workflow' });
  }),
  http.post(`${BASE}/workflows`, () =>
    HttpResponse.json({ message: 'Workflow created', workflowId: 'wf-new-' + Date.now().toString(36) }),
  ),
  http.put(`${BASE}/workflows/:workflowId`, ({ params }) =>
    HttpResponse.json({ message: 'Workflow updated', workflowId: params.workflowId as string }),
  ),
  http.delete(`${BASE}/workflows/:workflowId`, () =>
    HttpResponse.json({ message: 'Workflow deleted' }),
  ),

  // ─── TERMINAL ───
  http.post(`${BASE}/terminal`, async ({ request }) => {
    const { command } = await request.json() as { command?: string };
    const stdout = command === 'kubectl get namespaces -o json'
      ? JSON.stringify({
        apiVersion: 'v1',
        kind: 'NamespaceList',
        items: ['default', 'kube-system', 'shop', 'robot-shop'].map((name) => ({ metadata: { name } })),
      })
      : 'Preview mode: commands are simulated.\n$ oc get pods\nNAME                    READY   STATUS    RESTARTS   AGE\nkrkn-operator-0         1/1     Running   0          2d\n';
    return HttpResponse.json({
      stdout_base64: b64(stdout),
      stderr_base64: b64(''),
      exit_code: 0,
    });
  }),
  http.get(`${BASE}/terminal/available-commands`, () =>
    HttpResponse.json({
      commands: [
        { name: 'oc', description: 'OpenShift CLI', subcommands: [{ name: 'get', description: 'Get resources' }, { name: 'describe', description: 'Describe resources' }] },
        { name: 'kubectl', description: 'Kubernetes CLI', subcommands: [{ name: 'get', description: 'Get resources' }, { name: 'logs', description: 'View logs' }] },
        { name: 'curl', description: 'HTTP client', subcommands: [] },
        { name: 'cat', description: 'Display file contents', subcommands: [] },
        { name: 'echo', description: 'Print text', subcommands: [] },
        { name: 'grep', description: 'Search text', subcommands: [] },
      ],
    }),
  ),

  // ─── SCENARIO RUN CONFIG ───
  http.get(`${BASE}/scenarios/run/:scenarioRunName/config`, ({ params }) => {
    const aiChild = listPreviewAiChildren().find((child) => child.run.scenarioRunName === params.scenarioRunName);
    const run = mockScenarioRuns.find((r) => r.scenarioRunName === params.scenarioRunName) as ScenarioRunStatusResponse | undefined;
    const scenarioName = aiChild?.run.scenarioName || run?.scenarioName || (params.scenarioRunName as string).replace(/-run-\d+$/, '');
    return HttpResponse.json({
      targetRequestId: 'target-001',
      targetClusters: { 'krkn-operator': ['staging-us-east-1'] },
      scenarioImage: 'quay.io/krkn-chaos/krkn-hub:' + scenarioName,
      scenarioName,
      kubeconfigPath: '/root/.kube/config',
      resiliencyScoreEnabled: run?.resiliencyScoreEnabled ?? aiChild?.run.resiliencyScoreEnabled,
      resiliencyScoreBaseline: run?.resiliencyScoreBaseline ?? aiChild?.run.resiliencyScoreBaseline,
      environment: {
        NAMESPACE: 'default',
        DURATION: '60',
        LABEL_SELECTOR: 'app=test',
        ITERATIONS: '1',
        DAEMON_MODE: 'false',
      },
    });
  }),

  // ─── GRAPH RUN CONFIG ───
  http.get(`${BASE}/graphruns/:graphRunName/config`, ({ params }) => {
    const name = params.graphRunName as string;
    const detail = mockGraphRunDetails[name] as { spec: CreateGraphRunRequest } | undefined;
    if (!detail) {
      return HttpResponse.json({ message: 'Graph run not found' }, { status: 404 });
    }
    return HttpResponse.json({
      graph: detail.spec.graph,
      targetRequestId: detail.spec.targetRequestId,
      targetClusters: detail.spec.targetClusters,
      categories: mockGraphRuns.find((run) => run.name === name)?.categories ?? [],
    });
  }),

  // ─── ELASTICSEARCH ───
  http.get(`${BASE}/elasticsearch-configs`, () =>
    HttpResponse.json({
      configs: [
        { name: 'prod-es', host: 'https://es.example.com', port: 9200, telemetryIndex: 'krkn-telemetry', alertsIndex: 'krkn-alerts' },
      ],
      total: 1,
    }),
  ),
  // Handles both saved-config (configName) and ephemeral (inline) query bodies;
  // the mock returns the same fixed telemetry regardless of connection source.
  http.post(`${BASE}/elasticsearch-query`, () =>
    HttpResponse.json({
      documents: [
        {
          run_uuid: 'abc1234-rest-of-uuid',
          scenario_type: 'pod_disruption_scenarios',
          start_timestamp: 1735689600,
          end_timestamp: 1735689900,
          namespace: 'openshift-kube-apiserver',
          status: true,
        },
      ],
      total: 1,
      stats: { pass: 1, fail: 0, pass_percent: 100 },
    }),
  ),
  http.post(`${BASE}/elasticsearch-alerts-query`, () =>
    HttpResponse.json({
      documents: [
        {
          id: 'alert-001',
          source: {
            run_uuid: 'abc1234-rest-of-uuid',
            phase: 'during',
            created_at: '2026-09-25T14:32:18Z',
            severity: 'critical',
            alertname: 'KubeAPIServerLatencyHigh',
            alertstate: 'firing',
            namespace: 'openshift-kube-apiserver',
            labels: { component: 'apiserver', priority: 'P1' },
          },
        },
        {
          id: 'alert-002',
          source: {
            run_uuid: 'abc1234-rest-of-uuid',
            phase: 'Completed',
            created_at: '2026-09-24T09:15:42Z',
            severity: 'warning',
            alertname: 'NodeFilesystemAlmostFull',
            alertstate: 'resolved',
            namespace: 'openshift-monitoring',
            labels: { component: 'node-exporter', node: 'worker-02' },
          },
        },
        {
          id: 'alert-003',
          source: {
            run_uuid: 'def5678-rest-of-uuid',
            phase: 'Failed',
            created_at: '2026-09-22T18:47:05Z',
            severity: 'error',
            alertname: 'EtcdMembersDown',
            alertstate: 'firing',
            namespace: 'openshift-etcd',
            labels: { component: 'etcd', zone: 'us-east-1a' },
          },
        },
      ],
      total: 3,
    }),
  ),
  // ─── BACKUPS ───

  http.get(`${BASE}/backup/storage`, () =>
    HttpResponse.json({ configured: false }),
  ),

  http.post(`${BASE}/backup`, () =>
    new HttpResponse(new TextEncoder().encode('mock-backup-archive'), {
      status: 200,
      headers: {
        'Content-Type': 'application/gzip',
        'Content-Disposition': 'attachment; filename="krkn-backup-mock.tar.gz"',
      },
    }),
  ),
  http.get(`${BASE}/backup/:jobId`, ({ params }) =>
    HttpResponse.json({
      jobId: params.jobId as string,
      status: 'completed',
      backupPath: `backups/krkn-backup-${params.jobId}.tar.gz`,
      startedAt: new Date(Date.now() - 5000).toISOString(),
      message: 'Backup completed successfully',
    }),
  ),
  http.post(`${BASE}/restore`, () =>
    HttpResponse.json({
      jobId: 'restore-' + Date.now().toString(36),
      status: 'in_progress',
      message: 'Restore started successfully',
    }),
  ),
  http.post(`${BASE}/restore/url`, () =>
    HttpResponse.json({
      jobId: 'restore-url-' + Date.now().toString(36),
      status: 'in_progress',
      message: 'Remote restore started successfully',
    }),
  ),
  http.get(`${BASE}/backups`, () => {
    return HttpResponse.json({
      backups: [
        {
          name: 'krkn-backup-20260828-143500',
          path: 'backups/krkn-backup-20260828-143500.tar.gz',
          sizeBytes: 524288,
          createdAt: '2026-08-28T14:35:00Z',
        },
        {
          name: 'pre-upgrade',
          path: 'backups/pre-upgrade.tar.gz',
          sizeBytes: 1048576,
          createdAt: '2026-08-27T10:00:00Z',
        },
      ],
    });
  }),

  // ─── CATCH-ALL ───
  http.all(`${BASE}/*`, ({ request }) => {
    if (request.method === 'GET') return HttpResponse.json({});
    if (request.method === 'DELETE') return new HttpResponse(null, { status: 204 });
    return HttpResponse.json({ success: true });
  }),
];
