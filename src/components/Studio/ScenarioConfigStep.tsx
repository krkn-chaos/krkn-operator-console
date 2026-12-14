/**
 * ScenarioConfigStep - Scenario configuration for wizard
 *
 * Replicates ScenarioDetail layout with Required/Optional/Global sections
 * but as a controlled component for the Studio wizard.
 */

import { useState, useEffect, useMemo } from 'react';
import {
  Spinner,
  Alert,
  Card,
  CardTitle,
  CardBody,
} from '@patternfly/react-core';
import { DynamicFormBuilder } from '../DynamicFormBuilder';
import { ScenarioParameterSections } from '../ScenarioParameterSections';
import { operatorApi } from '../../services/operatorApi';
import { elasticsearchApi } from '../../services/elasticsearchApi';
import { cloudCredentialsApi } from '../../services/cloudCredentialsApi';
import { hasCloudFields, getCloudDisabledFields, resolveCloudTypeForProvider, resolveEffectiveCloudType, filterScenarioFieldsByCloudType } from '../../utils/cloudProviderUtils';
import type { ScenarioDetail, ScenarioFormValues, ScenariosRequest, ScenarioGlobals, TouchedFields, ElasticsearchConfig, CloudCredential, StudioNodeFileMounts } from '../../types/api';

/**
 * Cache of fetched scenario details keyed by registry + scenario name.
 * The wizard unmounts this step when the user navigates away, so without a
 * cache every return to the configuration step would refetch. The cache lets a
 * remount restore the loaded detail synchronously and skip the network call
 * when nothing changed. Only the field schema is cached here; user-entered form
 * values live in the parent modal state and are unaffected. A changed
 * scenario/registry uses a different key.
 *
 * Entries are validated across modal sessions by image digest: a cached detail
 * is reused only when it was loaded in the current session (step-to-step
 * navigation) or when its digest matches the digest reported by the freshly
 * fetched scenario list. If the image digest changed (or no digest is
 * available), the entry is refetched instead of reused, so a moved registry
 * repository or a re-pushed image is not served stale.
 */
interface ScenarioDetailCacheEntry {
  detail: ScenarioDetail;
  digest?: string;
  sessionId: number;
}

const scenarioDetailCache = new Map<string, ScenarioDetailCacheEntry>();

const scenarioDetailCacheKey = (scenarioName: string, registryName: string): string =>
  `${registryName}::${scenarioName}`;

/**
 * Decide whether a cache entry may be reused.
 * - Same session: always reuse (preserve within-session step navigation).
 * - Cross session: reuse only when a digest is known and matches the entry's.
 */
const canReuseCacheEntry = (
  entry: ScenarioDetailCacheEntry,
  sessionId: number,
  expectedDigest?: string,
): boolean => {
  if (entry.sessionId === sessionId) {
    return true;
  }
  return expectedDigest !== undefined && entry.digest === expectedDigest;
};

const extractDefaultValues = (detail: ScenarioDetail): ScenarioFormValues => {
  const defaults: ScenarioFormValues = {};
  if (Array.isArray(detail.fields)) {
    detail.fields.forEach(field => {
      if (field.default !== undefined && field.default !== '') {
        defaults[field.variable] = field.default;
      }
    });
  }
  return defaults;
};

interface ScenarioConfigStepProps {
  scenarioName: string;
  registryName: string; // PRIMITIVE instead of object
  formValues: ScenarioFormValues;
  globalFormValues: ScenarioFormValues;
  globalTouchedFields: TouchedFields;
  onFormChange: (values: ScenarioFormValues) => void;
  onGlobalFormChange: (values: ScenarioFormValues, touchedFields: TouchedFields) => void;
  onDefaultValuesLoad?: (defaults: ScenarioFormValues) => void;
  /**
   * Reports the fileId-to-mountPath mapping implied by the current managed-file
   * selections, so the saved node can mount them when the graph is exported.
   */
  onFileMountsChange?: (fileMounts: StudioNodeFileMounts) => void;
  onLoadStatusChange?: (status: 'loading' | 'loaded' | 'error') => void;
  cloudCredentialRef?: string;
  onCloudCredentialRefChange?: (name: string) => void;
  /** Identifies the current modal session; bumped each time the modal opens. */
  sessionId: number;
  /** Image digest from the freshly fetched scenario list, used to validate cache. */
  expectedDigest?: string;
}

export function ScenarioConfigStep({
  scenarioName,
  registryName,
  formValues,
  globalFormValues,
  globalTouchedFields,
  onFormChange,
  onGlobalFormChange,
  onDefaultValuesLoad,
  onFileMountsChange,
  onLoadStatusChange,
  cloudCredentialRef: cloudCredentialRefProp = '',
  onCloudCredentialRefChange,
  sessionId,
  expectedDigest,
}: ScenarioConfigStepProps) {
  const [scenarioDetail, setScenarioDetail] = useState<ScenarioDetail | null>(null);
  const [scenarioGlobals, setScenarioGlobals] = useState<ScenarioGlobals | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingGlobals, setLoadingGlobals] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showOptionalFields, setShowOptionalFields] = useState(false);
  const [showGlobalParameters, setShowGlobalParameters] = useState(false);
  const [esConfigs, setEsConfigs] = useState<ElasticsearchConfig[]>([]);
  const [selectedEsConfigName, setSelectedEsConfigName] = useState('');
  const [appliedEsConfigName, setAppliedEsConfigName] = useState('');

  const [cloudCredentials, setCloudCredentials] = useState<CloudCredential[]>([]);
  const [selectedCloudCredName, setSelectedCloudCredName] = useState(cloudCredentialRefProp);
  const [appliedCloudCredName, setAppliedCloudCredName] = useState(cloudCredentialRefProp);

  useEffect(() => {
    setSelectedCloudCredName(cloudCredentialRefProp);
    setAppliedCloudCredName(cloudCredentialRefProp);
  }, [cloudCredentialRefProp, scenarioName]);

  // The form builders emit the COMPLETE next value set (a "Use default" on a
  // managed-file field deletes its key), so replace instead of merging: a
  // spread over the previous formValues would resurrect deleted keys and
  // keep exporting a file mount the user just cleared.
  const handleFormChange = (values: ScenarioFormValues) => {
    onFormChange(values);
  };
  useEffect(() => {
    let mounted = true;

    // Restore from cache on remount (step navigation) without a refetch, but
    // only when the entry is still valid for the current session/digest.
    const cacheKey = scenarioDetailCacheKey(scenarioName, registryName);
    const cachedEntry = scenarioDetailCache.get(cacheKey);
    if (cachedEntry && canReuseCacheEntry(cachedEntry, sessionId, expectedDigest)) {
      setScenarioDetail(cachedEntry.detail);
      setLoading(false);
      setError(null);
      onLoadStatusChange?.('loaded');
      onDefaultValuesLoad?.(extractDefaultValues(cachedEntry.detail));
      return () => {
        mounted = false;
      };
    }

    async function fetchScenarioDetail() {
      setLoading(true);
      setError(null);
      setScenarioDetail(null);
      onLoadStatusChange?.('loading');

      try {
        // Reconstruct registryConfig from registryName to avoid closure issues
        const config: ScenariosRequest = registryName ? { registryName } : {};
        const detail = await operatorApi.getScenarioDetail(scenarioName, config);

        if (mounted) {
          scenarioDetailCache.set(cacheKey, {
            detail,
            digest: detail.digest,
            sessionId,
          });
          setScenarioDetail(detail);
          onLoadStatusChange?.('loaded');

          // Notify parent of default values
          onDefaultValuesLoad?.(extractDefaultValues(detail));
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Failed to load scenario details');
          onLoadStatusChange?.('error');
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    fetchScenarioDetail();

    return () => {
      mounted = false;
    };
  }, [scenarioName, registryName, sessionId, expectedDigest, onDefaultValuesLoad, onLoadStatusChange]);

  // Fetch global parameters when checkbox is toggled
  useEffect(() => {
    if (!showGlobalParameters || scenarioGlobals) {
      return;
    }

    let mounted = true;

    async function fetchGlobalParameters() {
      setLoadingGlobals(true);

      try {
        // Reconstruct registryConfig from registryName to avoid closure issues
        const config: ScenariosRequest = registryName ? { registryName } : {};
        const globals = await operatorApi.getScenarioGlobals(scenarioName, config);

        if (mounted) {
          setScenarioGlobals(globals);
        }
      } catch (err) {
        if (mounted) {
          console.error('[ScenarioConfigStep] Failed to load global parameters:', err);
        }
      } finally {
        if (mounted) {
          setLoadingGlobals(false);
        }
      }
    }

    fetchGlobalParameters();

    return () => {
      mounted = false;
    };
  }, [showGlobalParameters, scenarioName, scenarioGlobals, registryName]); // Only primitive dependencies

  // Load ES configs once when global parameters are first shown
  useEffect(() => {
    if (!showGlobalParameters) return;
    elasticsearchApi.listConfigs().then(setEsConfigs).catch(() => { });
  }, [showGlobalParameters]);

  // Cloud fields (CLOUD_TYPE, AWS_*, AZURE_*, etc.) are typically declared as scenario-specific
  // required/optional fields, not global fields — load credentials up front so the selector
  // is available without requiring the user to expand Global Parameters.
  useEffect(() => {
    cloudCredentialsApi.listAvailable().then(setCloudCredentials).catch(() => { });
  }, []);

  const hasEsGlobalFields = scenarioGlobals?.fields.some(
    (f) => f.variable != null && (f.variable === 'ENABLE_ES' || f.variable.startsWith('ES_'))
  ) ?? false;

  const hasCloudDetailFields = scenarioDetail ? hasCloudFields(scenarioDetail.fields) : false;
  const hasCloudGlobalFields = scenarioGlobals ? hasCloudFields(scenarioGlobals.fields) : false;
  const hasCloudCredentialFields = hasCloudDetailFields || hasCloudGlobalFields;
  const cloudDisabledFields = getCloudDisabledFields(appliedCloudCredName);

  const cloudTypeField = scenarioDetail?.fields.find((f) => f.variable === 'CLOUD_TYPE')
    ?? scenarioGlobals?.fields.find((f) => f.variable === 'CLOUD_TYPE');
  const appliedCloudCredential = cloudCredentials.find((c) => c.name === appliedCloudCredName);
  const credentialCloudType = appliedCloudCredential
    ? resolveCloudTypeForProvider(appliedCloudCredential.provider, cloudTypeField)
    : undefined;
  const formCloudTypeValue = formValues?.CLOUD_TYPE ?? globalFormValues?.CLOUD_TYPE;
  const effectiveCloudType = resolveEffectiveCloudType(cloudTypeField, {
    credentialCloudType,
    formCloudType: formCloudTypeValue instanceof File ? undefined : formCloudTypeValue,
  });

  const applyCloudCredential = (credName: string) => {
    setSelectedCloudCredName(credName);
    if (!credName) {
      setAppliedCloudCredName('');
      onCloudCredentialRefChange?.('');
      return;
    }
    setAppliedCloudCredName(credName);
    onCloudCredentialRefChange?.(credName);

    // Sync CLOUD_TYPE to the credential's provider so the form doesn't keep showing
    // a stale/mismatched value (e.g. default "aws" while an Azure credential is applied).
    const cred = cloudCredentials.find((c) => c.name === credName);
    if (!cred) return;

    const detailCloudTypeField = scenarioDetail?.fields.find((f) => f.variable === 'CLOUD_TYPE');
    if (detailCloudTypeField) {
      const targetValue = resolveCloudTypeForProvider(cred.provider, detailCloudTypeField);
      if (targetValue) {
        // handleFormChange replaces the full value set, so build it explicitly.
        handleFormChange({ ...formValues, CLOUD_TYPE: targetValue });
      }
      return;
    }

    const globalCloudTypeField = scenarioGlobals?.fields.find((f) => f.variable === 'CLOUD_TYPE');
    const targetGlobalValue = globalCloudTypeField
      ? resolveCloudTypeForProvider(cred.provider, globalCloudTypeField)
      : undefined;
    if (globalCloudTypeField && targetGlobalValue) {
      const patch = { ...globalFormValues, CLOUD_TYPE: targetGlobalValue };
      const touched = { ...globalTouchedFields, CLOUD_TYPE: true };
      onGlobalFormChange(patch, touched);
    }
  };

  const applyEsConfig = (configName: string) => {
    setSelectedEsConfigName(configName);
    if (!configName) return;
    const cfg = esConfigs.find((c) => c.name === configName);
    if (!cfg) return;

    setAppliedEsConfigName(configName);
    const patch: ScenarioFormValues = {
      ...globalFormValues,
      ENABLE_ES: 'True',
      ES_SERVER: cfg.host ?? '',
      ES_PORT: String(cfg.port ?? 9200),
      ES_USERNAME: cfg.username ?? '',
      ES_METRICS_INDEX: cfg.metricsIndex ?? '',
      ES_ALERTS_INDEX: cfg.alertsIndex ?? '',
      ES_TELEMETRY_INDEX: cfg.telemetryIndex ?? '',
    };

    const touched: TouchedFields = { ...globalTouchedFields };
    for (const key of Object.keys(patch)) {
      touched[key] = true;
    }

    onGlobalFormChange(patch, touched);
  };

  // Memoize filtered field arrays to prevent infinite loops
  // MUST be before any conditional returns (hooks order must be consistent)
  const hasGroupedScenarioFields = useMemo(
    () => scenarioDetail?.fields.some(f => f.type === 'group') || false,
    [scenarioDetail?.fields]
  );

  const requiredFields = useMemo(
    () => scenarioDetail?.fields.filter(field => field.required) || [],
    [scenarioDetail?.fields]
  );

  const optionalFields = useMemo(
    () => scenarioDetail?.fields.filter(field => !field.required) || [],
    [scenarioDetail?.fields]
  );

  const cloudFilterOptions = useMemo(
    () => ({
      hideCloudTypeWhenCredentialApplied: true,
      appliedCloudCredName,
    }),
    [appliedCloudCredName]
  );

  const mainFormFields = useMemo(() => {
    if (!scenarioDetail) return [];
    const base = hasGroupedScenarioFields
      ? scenarioDetail.fields
      : requiredFields;
    return hasGroupedScenarioFields
      ? filterScenarioFieldsByCloudType(base, effectiveCloudType, cloudFilterOptions)
      : base;
  }, [scenarioDetail, hasGroupedScenarioFields, requiredFields, effectiveCloudType, cloudFilterOptions]);

  const allGlobalFields = useMemo(
    () => (scenarioGlobals?.fields || []).map((f) =>
      f.variable?.toUpperCase().includes('PASSWORD') ? { ...f, secret: true } : f
    ),
    [scenarioGlobals?.fields]
  );

  // Managed-file selections implied by the current form values (variable →
  // fileId + mountPath). Doubles as the report the saved node mounts on
  // export (env[variable] = mountPath plus volumes[fileId] = mountPath
  // instead of a bare fileId in env) and as the cross-field conflict map
  // that blocks selecting one file for two different mount paths.
  const fileSelections = useMemo<StudioNodeFileMounts>(() => {
    const fileMounts: StudioNodeFileMounts = {};
    const collect = (fields: ScenarioDetail['fields'], values: ScenarioFormValues) => {
      for (const field of fields) {
        if (field.type !== 'file' || !field.mount_path) continue;
        const value = values[field.variable];
        // A selection is a fileId; untouched fields hold the schema's
        // in-container default path (merged from the loaded defaults).
        if (typeof value === 'string' && value !== '' && value !== field.default) {
          fileMounts[field.variable] = { fileId: value, mountPath: field.mount_path };
        }
      }
    };
    if (scenarioDetail) {
      collect(scenarioDetail.fields, formValues);
    }
    collect(allGlobalFields, globalFormValues);
    return fileMounts;
  }, [scenarioDetail, allGlobalFields, formValues, globalFormValues]);

  // Report the selections so the saved node mounts them on graph export.
  useEffect(() => {
    if (!onFileMountsChange) return;
    onFileMountsChange(fileSelections);
  }, [fileSelections, onFileMountsChange]);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
        <Spinner size="lg" aria-label="Loading scenario details" />
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="danger" isInline title="Failed to load scenario">
        {error}
      </Alert>
    );
  }

  if (!scenarioDetail) {
    return null;
  }

  return (
    <div>
      {/* Scenario Header */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h3>{scenarioDetail.title}</h3>
        <p style={{ color: 'var(--pf-v5-global--Color--200)', fontSize: 'var(--pf-v5-global--FontSize--sm)' }}>
          {scenarioDetail.description}
        </p>
      </div>

      {/* Parameters Section */}
      <Card>
        <CardTitle>{hasGroupedScenarioFields ? 'Parameters' : 'Required Parameters'}</CardTitle>
        <CardBody>
          <DynamicFormBuilder
            fields={mainFormFields}
            values={formValues}
            onChange={handleFormChange}
            disabledFields={cloudDisabledFields}
            fileSelections={fileSelections}
          />
        </CardBody>
      </Card>

      <ScenarioParameterSections
        optionalFields={optionalFields}
        formValues={formValues}
        onFormChange={handleFormChange}
        suppressOptionalSection={hasGroupedScenarioFields}
        allGlobalFields={allGlobalFields}
        globalFormValues={globalFormValues}
        globalTouchedFields={globalTouchedFields}
        onGlobalFormChange={onGlobalFormChange}
        loadingGlobals={loadingGlobals}
        showOptionalFields={showOptionalFields}
        onToggleOptional={(isExpanded) => setShowOptionalFields(isExpanded)}
        showGlobalParameters={showGlobalParameters}
        onToggleGlobal={(isExpanded) => setShowGlobalParameters(isExpanded)}
        hasEsGlobalFields={hasEsGlobalFields}
        esConfigs={esConfigs}
        selectedEsConfigName={selectedEsConfigName}
        onSelectEsConfig={applyEsConfig}
        appliedEsConfigName={appliedEsConfigName}
        hasCloudCredentialFields={hasCloudCredentialFields}
        cloudCredentials={cloudCredentials}
        selectedCloudCredName={selectedCloudCredName}
        onSelectCloudCredential={applyCloudCredential}
        appliedCloudCredName={appliedCloudCredName}
        activeCloudType={effectiveCloudType}
        fileSelections={fileSelections}
      />
    </div>
  );
}
