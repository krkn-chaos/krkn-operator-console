import { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  ModalVariant,
  Button,
  Form,
  FormGroup,
  TextInput,
  TextArea,
  ActionGroup,
  Alert,
  Spinner,
  Radio,
  Select,
  SelectList,
  SelectOption,
  MenuToggle,
  MenuToggleElement,
  TextInputGroup,
  TextInputGroupMain,
  TextInputGroupUtilities,
  Label,
  Flex,
  FlexItem,
  FormHelperText,
  HelperText,
  HelperTextItem,
} from '@patternfly/react-core';
import { FiX } from 'react-icons/fi';
import './SaveWorkflowModal.css';
import { operatorApi } from '../../services/operatorApi';
import { workflowsApi } from '../../services/workflowsApi';
import { useStudioContext, buildValidatedGraph } from './StudioContext';
import { useNotifications } from '../../hooks';
import { useRole } from '../../hooks/useRole';
import { isApiError } from '../../utils/apiClient';
import { findSecretTriggerValue } from '../../utils/triggerSecrets';
import type { GroupResponse } from '../../types/api';

const FILENAME_PATTERN = /^[a-zA-Z0-9._-]+$/;

interface SaveWorkflowModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

/**
 * Modal for saving a new workflow template to the cluster.
 *
 * Collects a file name (alphanumeric + hyphens/underscores/dots), optional
 * description, and visibility setting (Public or Group-scoped). Admins can
 * choose any group; non-admins see only their own groups.
 *
 * On save, creates a new workflow via `workflowsApi.createWorkflow` and stores
 * the resulting metadata in StudioContext via `setSavedWorkflow`.
 *
 * @example
 * ```tsx
 * <SaveWorkflowModal
 *   isOpen={showSaveModal}
 *   onClose={() => setShowSaveModal(false)}
 *   onSuccess={() => setShowSaveModal(false)}
 * />
 * ```
 */
export function SaveWorkflowModal({ isOpen, onClose, onSuccess }: SaveWorkflowModalProps) {
  const {
    workflow,
    setSavedWorkflow,
    selectedCategories = [],
    visibleCategories = [],
    categoryLoadStatus = 'error',
  } = useStudioContext();
  const { showSuccess, showError } = useNotifications();
  const { isAdmin } = useRole();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [accessType, setAccessType] = useState<'public' | 'group'>('public');
  const [selectedGroup, setSelectedGroup] = useState('');
  const [availableGroups, setAvailableGroups] = useState<GroupResponse[]>([]);
  const [groupsLoaded, setGroupsLoaded] = useState(false);
  const [isGroupSelectOpen, setIsGroupSelectOpen] = useState(false);
  const [groupSearchTerm, setGroupSearchTerm] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  // Secret trigger values (HTTP/Prometheus bearer tokens) must never be
  // persisted in a public workflow: any reader could recover them from the
  // stored payloads. The operator rejects such saves; disable the option here
  // so users get the explanation before submitting.
  const secretTriggerField = useMemo(() => findSecretTriggerValue(workflow), [workflow]);
  const publicSharingBlocked = secretTriggerField !== null;

  useEffect(() => {
    if (!isOpen) return;
    operatorApi.getGroups()
      .then(response => setAvailableGroups(response.groups || []))
      .catch(() => setAvailableGroups([]))
      .finally(() => setGroupsLoaded(true));
  }, [isOpen]);

  useEffect(() => {
    if (!isAdmin && availableGroups.length === 1 && accessType === 'group' && !selectedGroup) {
      setSelectedGroup(availableGroups[0].name);
    }
  }, [isAdmin, availableGroups, accessType, selectedGroup]);

  // Never leave public selected while the workflow carries secret values.
  useEffect(() => {
    if (publicSharingBlocked && accessType === 'public') {
      setAccessType('group');
    }
  }, [publicSharingBlocked, accessType]);

  const validate = (): boolean => {
    const errors: Record<string, string> = {};
    if (!name.trim()) {
      errors.name = 'Name is required';
    } else if (!FILENAME_PATTERN.test(name.trim())) {
      errors.name = 'Only alphanumeric characters, hyphens, underscores, and dots are allowed';
    }
    if (accessType === 'group' && !selectedGroup) {
      errors.group = 'Group selection is required';
    }
    if (publicSharingBlocked && accessType === 'public') {
      errors.access = `Public sharing is disabled because the workflow contains the secret trigger value ${secretTriggerField}. Clear the token or save with group access.`;
    }
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;

    const trimmedName = name.trim();
    const groupsArray = accessType === 'group' && selectedGroup ? [selectedGroup] : [];

    // Refuse to store a graph that silently loses a file mount: an imported
    // or hand-edited layout can carry one file mounted at two paths, which
    // the graph's fileId-keyed volumes map cannot represent.
    const graphResult = buildValidatedGraph(workflow);
    if ('error' in graphResult) {
      setError(graphResult.error);
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
    const categories = categoryLoadStatus === 'ready'
      ? selectedCategories.filter((name) => visibleCategories.some((category) => category.name === name))
      : selectedCategories;

    const response = await workflowsApi.createWorkflow({
        workflowName: trimmedName,
        graph: graphResult.graph,
        studioLayout: workflow,
        description: description.trim() || undefined,
        availableToAll: accessType === 'public',
        groups: groupsArray.length > 0 ? groupsArray : undefined,
        categories,
      });
      setSavedWorkflow({
        workflowId: response.workflowId,
        workflowName: trimmedName,
        description: description.trim() || undefined,
        availableToAll: accessType === 'public',
        groups: groupsArray.length > 0 ? groupsArray : undefined,
        categories,
        savedAt: new Date().toISOString(),
      });
      showSuccess('Workflow saved', `"${trimmedName}" saved successfully`);
      handleClose();
      onSuccess();
    } catch (err) {
      if (isApiError(err) && err.status === 409) {
        setValidationErrors(prev => ({ ...prev, name: `"${trimmedName}" already exists. Please choose a different name.` }));
        setError(`A workflow named "${trimmedName}" already exists.`);
      } else {
        showError('Save failed', err instanceof Error ? err.message : 'Failed to save workflow');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    setName('');
    setDescription('');
    setAccessType('public');
    setSelectedGroup('');
    setValidationErrors({});
    setError(null);
    setGroupsLoaded(false);
    onClose();
  };

  return (
    <Modal
      variant={ModalVariant.medium}
      title="Save Workflow"
      isOpen={isOpen}
      onClose={handleClose}
    >
      <Form>
        {error && (
          <Alert variant="danger" isInline title="Cannot save workflow" style={{ marginBottom: '1rem' }}>
            {error}
          </Alert>
        )}

        <FormGroup label="Name" isRequired fieldId="workflow-name">
          <TextInput
            id="workflow-name"
            value={name}
            onChange={(_e, val) => setName(val)}
            placeholder="e.g., network-chaos-suite"
            isDisabled={isSaving}
            validated={validationErrors.name ? 'error' : 'default'}
          />
          {validationErrors.name && (
            <FormHelperText>
              <HelperText>
                <HelperTextItem variant="error">{validationErrors.name}</HelperTextItem>
              </HelperText>
            </FormHelperText>
          )}
        </FormGroup>

        <FormGroup label="Description" fieldId="workflow-description">
          <TextArea
            id="workflow-description"
            value={description}
            onChange={(_e, val) => setDescription(val)}
            placeholder="Describe this workflow..."
            rows={3}
            isDisabled={isSaving}
          />
        </FormGroup>

        <FormGroup label="Access Control" isRequired fieldId="access-control">
          {publicSharingBlocked && (
            <Alert variant="warning" isInline title="Public sharing disabled" style={{ marginBottom: '1rem' }}>
              This workflow contains the secret trigger value {secretTriggerField}. Public workflows are
              readable by every user, so the token would be exposed. Save with group access, or clear the
              token to share the workflow publicly.
            </Alert>
          )}
          {isAdmin && (
            <>
              <Radio
                id="wf-access-public"
                name="wf-access-type"
                label="Public (available to all users)"
                isChecked={accessType === 'public'}
                onChange={() => setAccessType('public')}
                isDisabled={isSaving || publicSharingBlocked}
              />
              <Radio
                id="wf-access-group"
                name="wf-access-type"
                label="Assign to group"
                isChecked={accessType === 'group'}
                onChange={() => setAccessType('group')}
                isDisabled={isSaving}
              />
            </>
          )}

          {!isAdmin && groupsLoaded && availableGroups.length === 0 && (
            <>
              <Radio
                id="wf-access-public-forced"
                name="wf-access-type"
                label="Public file (available to all)"
                isChecked={true}
                isDisabled={true}
              />
              {publicSharingBlocked && (
                <FormHelperText>
                  <HelperText>
                    <HelperTextItem variant="error">
                      Clear the {secretTriggerField} trigger token before saving: this account has no group
                      to restrict access to, and public workflows cannot contain secret values.
                    </HelperTextItem>
                  </HelperText>
                </FormHelperText>
              )}
            </>
          )}

          {!isAdmin && groupsLoaded && availableGroups.length > 0 && (
            <>
              <Radio
                id="wf-access-public"
                name="wf-access-type"
                label="Public file"
                isChecked={accessType === 'public'}
                onChange={() => setAccessType('public')}
                isDisabled={isSaving || publicSharingBlocked}
              />
              <Radio
                id="wf-access-group"
                name="wf-access-type"
                label="My group file"
                isChecked={accessType === 'group'}
                onChange={() => setAccessType('group')}
                isDisabled={isSaving}
              />
            </>
          )}

          {!isAdmin && !groupsLoaded && (
            <div style={{ color: 'var(--pf-v5-global--Color--200)', fontSize: '0.9em' }}>
              Loading access options...
            </div>
          )}

          {validationErrors.access && (
            <FormHelperText>
              <HelperText>
                <HelperTextItem variant="error">{validationErrors.access}</HelperTextItem>
              </HelperText>
            </FormHelperText>
          )}
        </FormGroup>

        {accessType === 'group' && (
          <FormGroup label="Group" isRequired fieldId="group-search">
            {!isAdmin && availableGroups.length === 1 && (
              <>
                <Label color="blue">{availableGroups[0].name}</Label>
                <FormHelperText>
                  <HelperText>
                    <HelperTextItem>Workflow will be assigned to your group.</HelperTextItem>
                  </HelperText>
                </FormHelperText>
              </>
            )}

            {(isAdmin || availableGroups.length > 1) && (
              <>
                {selectedGroup && (
                  <div style={{ marginBottom: '0.5rem' }}>
                    <Label color="blue" onClose={() => setSelectedGroup('')}>
                      {selectedGroup}
                    </Label>
                  </div>
                )}

                <Select
                  isOpen={isGroupSelectOpen}
                  selected={selectedGroup}
                  onSelect={(_event, value) => {
                    setSelectedGroup(value as string);
                    setIsGroupSelectOpen(false);
                    setGroupSearchTerm('');
                  }}
                  onOpenChange={(open) => {
                    setIsGroupSelectOpen(open);
                    if (!open) setGroupSearchTerm('');
                  }}
                  toggle={(toggleRef: React.Ref<MenuToggleElement>) => (
                    <MenuToggle
                      ref={toggleRef}
                      onClick={() => setIsGroupSelectOpen(!isGroupSelectOpen)}
                      isExpanded={isGroupSelectOpen}
                      style={{ width: '100%' }}
                      className="save-workflow-group-select-toggle"
                    >
                      <TextInputGroup>
                        <TextInputGroupMain
                          value={groupSearchTerm}
                          onClick={() => setIsGroupSelectOpen(true)}
                          onChange={(_e, value) => setGroupSearchTerm(value)}
                          name="group-search"
                          inputId="group-search"
                          placeholder={selectedGroup || 'Search or select a group...'}
                        />
                        {groupSearchTerm && (
                          <TextInputGroupUtilities>
                            <Button
                              variant="plain"
                              onClick={() => setGroupSearchTerm('')}
                              icon={<FiX />}
                              aria-label="Clear search"
                            />
                          </TextInputGroupUtilities>
                        )}
                      </TextInputGroup>
                    </MenuToggle>
                  )}
                >
                  <SelectList>
                    {availableGroups
                      .filter(g => g.name.toLowerCase().includes(groupSearchTerm.toLowerCase()))
                      .map(g => (
                        <SelectOption key={g.name} value={g.name}>
                          <Flex spaceItems={{ default: 'spaceItemsSm' }} alignItems={{ default: 'alignItemsCenter' }}>
                            <FlexItem><strong>{g.name}</strong></FlexItem>
                            {g.description && (
                              <FlexItem>
                                <span style={{ color: 'var(--pf-v5-global--Color--200)', fontSize: '0.9em' }}>
                                  — {g.description}
                                </span>
                              </FlexItem>
                            )}
                          </Flex>
                        </SelectOption>
                      ))}
                  </SelectList>
                </Select>

                {validationErrors.group && (
                  <FormHelperText>
                    <HelperText>
                      <HelperTextItem variant="error">{validationErrors.group}</HelperTextItem>
                    </HelperText>
                  </FormHelperText>
                )}
              </>
            )}
          </FormGroup>
        )}

        <ActionGroup>
          <Button
            variant="primary"
            onClick={handleSave}
            isDisabled={!name.trim() || isSaving || (publicSharingBlocked && accessType === 'public')}
            icon={isSaving ? <Spinner size="sm" /> : undefined}
          >
            {isSaving ? 'Saving...' : 'Save'}
          </Button>
          <Button variant="link" onClick={handleClose} isDisabled={isSaving}>
            Cancel
          </Button>
        </ActionGroup>
      </Form>
    </Modal>
  );
}
