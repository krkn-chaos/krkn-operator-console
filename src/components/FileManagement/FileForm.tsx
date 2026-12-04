/**
 * FileForm - Create/Edit file form
 *
 * Handles both creation and editing of files with validation.
 * Backend handles group-based permissions.
 */

import { useState, useEffect } from 'react';
import {
  Form,
  FormGroup,
  TextInput,
  TextArea,
  Radio,
  Button,
  ActionGroup,
  Alert,
  FormHelperText,
  HelperText,
  HelperTextItem,
  Label,
  Select,
  SelectList,
  SelectOption,
  MenuToggle,
  MenuToggleElement,
  TextInputGroup,
  TextInputGroupMain,
  TextInputGroupUtilities,
  Flex,
  FlexItem,
  Spinner,
} from '@patternfly/react-core';
import { FiX } from 'react-icons/fi';
import './FileForm.css';
import { operatorApi } from '../../services/operatorApi';
import { useRole } from '../../hooks/useRole';
import { useVisibleCategories } from '../../hooks/useVisibleCategories';
import { CategoryMultiSelect } from '../CategoryMultiSelect';
import { isApiError } from '../../utils/apiClient';
import { isValidFileType, normalizeFileType } from '../../utils/fileType';
import type { FileInfo, CreateFileRequest, UpdateFileRequest, GroupResponse } from '../../types/api';

interface FileFormProps {
  mode: 'create' | 'edit';
  initialData?: FileInfo;
  /**
   * Whether the deployed operator supports file categories. When false the
   * category field is hidden instead of accepting input that cannot persist.
   */
  categoriesSupported?: boolean;
  /** File types already in use, offered as suggestions while typing. */
  fileTypes?: string[];
  onSuccess: () => void;
  onCancel: () => void;
}

export function FileForm({
  mode,
  initialData,
  categoriesSupported = true,
  fileTypes = [],
  onSuccess,
  onCancel,
}: FileFormProps) {
  const { isAdmin } = useRole();
  const {
    categories: visibleCategories,
    status: categoryStatus,
    reload: reloadCategories,
  } = useVisibleCategories();

  // State - will be populated from getFile() in edit mode
  const [fileName, setFileName] = useState('');
  const [content, setContent] = useState('');
  const [description, setDescription] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  // Whether the loaded file exposed the categories field. An operator without
  // support omits it, and sending an empty array would clear associations.
  const [categoryFieldKnown, setCategoryFieldKnown] = useState(false);
  const [fileType, setFileType] = useState(initialData?.fileType ?? '');
  // The stored type as loaded, so an untouched field can be preserved
  // verbatim instead of re-sent through normalization.
  const [originalFileType, setOriginalFileType] = useState(initialData?.fileType ?? '');
  const [isFileTypeOpen, setIsFileTypeOpen] = useState(false);
  const [accessType, setAccessType] = useState<'public' | 'group'>('public');
  const [selectedGroup, setSelectedGroup] = useState<string>('');
  const [availableGroups, setAvailableGroups] = useState<GroupResponse[]>([]);
  const [groupsLoaded, setGroupsLoaded] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [loadingFile, setLoadingFile] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  // Group select state (single selection)
  const [isGroupSelectOpen, setIsGroupSelectOpen] = useState(false);
  const [groupSearchTerm, setGroupSearchTerm] = useState('');

  // Load file details in edit mode
  useEffect(() => {
    if (mode !== 'edit' || !initialData?.fileId) {
      return;
    }

    async function loadFile() {
      setLoadingFile(true);
      setError(null);

      try {
        const file = await operatorApi.getFile(initialData!.fileId);

        // Pre-populate all fields
        setFileName(file.fileName);
        setContent(file.content);
        setDescription(file.description || '');
        setSelectedCategories(file.categories ?? []);
        setCategoryFieldKnown(file.categories !== undefined);
        setFileType(file.fileType ?? initialData?.fileType ?? '');
        setOriginalFileType(file.fileType ?? initialData?.fileType ?? '');
        setAccessType(file.availableToAll ? 'public' : 'group');
        setSelectedGroup(file.groups?.[0] || '');
      } catch (err) {
        if (isApiError(err)) {
          if (err.status === 403) {
            setError('You do not have permission to edit this file');
          } else if (err.status === 404) {
            setError('File not found - it may have been deleted');
          } else {
            setError('Failed to load file: ' + err.message);
          }
        } else {
          setError(err instanceof Error ? err.message : 'Failed to load file');
        }
        console.error('[FileForm] Error loading file for edit:', err);
      } finally {
        setLoadingFile(false);
      }
    }

    loadFile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, initialData?.fileId]);

  // Load available groups
  useEffect(() => {
    async function loadGroups() {
      try {
        const response = await operatorApi.getGroups();
        setAvailableGroups(response.groups || []);
        setGroupsLoaded(true);
      } catch (err) {
        console.error('[FileForm] Error loading groups:', err);
        // On error (e.g., 403 Forbidden), treat as no groups available
        setAvailableGroups([]);
        setGroupsLoaded(true);
      }
    }

    loadGroups();
  }, []);

  // Auto-populate group when user has exactly 1 group and switches to 'group' mode
  useEffect(() => {
    if (!isAdmin && availableGroups.length === 1 && accessType === 'group' && !selectedGroup) {
      setSelectedGroup(availableGroups[0].name);
    }
  }, [isAdmin, availableGroups, accessType, selectedGroup]);

  // Validate form
  const validate = (): boolean => {
    const errors: Record<string, string> = {};

    if (!fileName.trim()) {
      errors.fileName = 'File name is required';
    }

    if (!content.trim()) {
      errors.content = 'Content is required';
    }

    if (accessType === 'group' && !selectedGroup) {
      errors.group = 'Group selection is required for group-based access';
    }

    if (!isValidFileType(fileType)) {
      errors.fileType = 'Enter at least one letter or number';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const normalizedFileType = normalizeFileType(fileType);
  // An untouched type field is preserved as-is: the update omits fileType so
  // the operator keeps the stored value, instead of sending a normalized
  // copy that would silently change e.g. "Alerts_Team" to "alerts_team".
  const willSendFileType = mode === 'create' || fileType !== originalFileType;
  const fileTypeSuggestions = fileTypes
    .filter((type) => type.toLowerCase().includes(normalizedFileType))
    .sort();
  const canCreateFileType = normalizedFileType !== '' && !fileTypes.includes(normalizedFileType);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!validate()) {
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      // Max 1 group (or empty for public)
      const groupsArray = accessType === 'group' && selectedGroup ? [selectedGroup] : [];

      // Only send categories when the operator supports them, the list loaded,
      // and either the current associations are known or the user made a
      // selection. Omitting the field leaves stored associations untouched.
      const canSendCategories = categoriesSupported
        && categoryStatus === 'ready'
        && (mode === 'create' || categoryFieldKnown || selectedCategories.length > 0);
      const categoriesField = canSendCategories ? { categories: selectedCategories } : {};

      if (mode === 'create') {
        const request: CreateFileRequest = {
          fileName,
          content,
          description: description.trim() || undefined,
          groups: groupsArray.length > 0 ? groupsArray : undefined,
          availableToAll: accessType === 'public',
          ...categoriesField,
          fileType: normalizeFileType(fileType) || undefined,
        };

        await operatorApi.createFile(request);
      } else {
        const request: UpdateFileRequest = {
          fileName,
          content,
          description: description.trim() || undefined,
          groups: groupsArray.length > 0 ? groupsArray : undefined,
          availableToAll: accessType === 'public',
          ...categoriesField,
          fileType: willSendFileType ? normalizeFileType(fileType) : undefined,
        };

        await operatorApi.updateFile(initialData!.fileId, request);
      }

      onSuccess();
    } catch (err) {
      if (isApiError(err) && err.status === 409) {
        setValidationErrors(prev => ({ ...prev, fileName: `A file named "${fileName}" already exists. Please choose a different name.` }));
        setError(`The file name "${fileName}" is already taken.`);
      } else if (isApiError(err) && err.status === 403) {
        setError('You do not have permission to perform this action');
      } else {
        setError(err instanceof Error ? err.message : `Failed to ${mode} file`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Show loading state while fetching file in edit mode
  if (loadingFile) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
        <Spinner size="lg" aria-label="Loading file" />
        <span style={{ marginLeft: '1rem' }}>Loading file details...</span>
      </div>
    );
  }

  // Show error if file couldn't be loaded
  if (mode === 'edit' && error) {
    return (
      <Alert variant="danger" isInline title="Cannot Edit File">
        {error}
      </Alert>
    );
  }

  return (
    <Form onSubmit={handleSubmit}>
      {error && (
        <Alert variant="danger" isInline title="Error" style={{ marginBottom: '1rem' }}>
          {error}
        </Alert>
      )}

      <FormGroup label="File Name" isRequired fieldId="filename-input">
        <TextInput
          id="filename-input"
          value={fileName}
          onChange={(_event, value) => setFileName(value)}
          validated={validationErrors.fileName ? 'error' : 'default'}
        />
        {validationErrors.fileName && (
          <FormHelperText>
            <HelperText>
              <HelperTextItem variant="error">{validationErrors.fileName}</HelperTextItem>
            </HelperText>
          </FormHelperText>
        )}
        <FormHelperText>
          <HelperText>
            <HelperTextItem>Key name in the ConfigMap (e.g., config.yaml)</HelperTextItem>
          </HelperText>
        </FormHelperText>
      </FormGroup>

      <FormGroup label="Content" isRequired fieldId="content-input">
        <TextArea
          id="content-input"
          value={content}
          onChange={(_event, value) => setContent(value)}
          validated={validationErrors.content ? 'error' : 'default'}
          rows={10}
          resizeOrientation="vertical"
        />
        {validationErrors.content && (
          <FormHelperText>
            <HelperText>
              <HelperTextItem variant="error">{validationErrors.content}</HelperTextItem>
            </HelperText>
          </FormHelperText>
        )}
      </FormGroup>

      <FormGroup label="Description" fieldId="description-input">
        <TextInput
          id="description-input"
          value={description}
          onChange={(_event, value) => setDescription(value)}
        />
      </FormGroup>

      {categoriesSupported && (
        <CategoryMultiSelect
          id="file-categories"
          label="Categories"
          categories={visibleCategories}
          status={categoryStatus}
          selectedCategories={selectedCategories}
          onSelectionChange={setSelectedCategories}
          onRetry={reloadCategories}
          preserveExistingOnError={mode === 'edit'}
        />
      )}

      <FormGroup label="File Type" fieldId="file-type-input">
        <Select
          isOpen={isFileTypeOpen}
          selected={fileType}
          onSelect={(_event, value) => {
            if (typeof value === 'string') {
              setFileType(value);
            }
            setIsFileTypeOpen(false);
          }}
          onOpenChange={(isOpen) => setIsFileTypeOpen(isOpen)}
          toggle={(toggleRef: React.Ref<MenuToggleElement>) => (
            <MenuToggle
              ref={toggleRef}
              onClick={() => setIsFileTypeOpen(!isFileTypeOpen)}
              isExpanded={isFileTypeOpen}
              className="file-form-select-toggle"
              style={{ width: '100%' }}
            >
              <TextInputGroup>
                <TextInputGroupMain
                  id="file-type-input"
                  aria-label="File Type"
                  value={fileType}
                  placeholder="e.g. alerts, metrics, kubeconfig"
                  onClick={() => setIsFileTypeOpen(true)}
                  onChange={(_event, value) => {
                    setFileType(value);
                    setIsFileTypeOpen(true);
                  }}
                />
                {fileType && (
                  <TextInputGroupUtilities>
                    <Button
                      variant="plain"
                      onClick={() => setFileType('')}
                      aria-label="Clear file type"
                      icon={<FiX />}
                    />
                  </TextInputGroupUtilities>
                )}
              </TextInputGroup>
            </MenuToggle>
          )}
        >
          <SelectList>
            {fileTypeSuggestions.map((type) => (
              <SelectOption key={type} value={type}>
                {type}
              </SelectOption>
            ))}
            {canCreateFileType && (
              <SelectOption key="create-file-type" value={normalizedFileType}>
                Create "{normalizedFileType}"
              </SelectOption>
            )}
            {fileTypeSuggestions.length === 0 && !canCreateFileType && (
              <SelectOption value="no-file-types" isDisabled>
                No existing file types. Type a new one to create it.
              </SelectOption>
            )}
          </SelectList>
        </Select>
        {validationErrors.fileType && (
          <FormHelperText>
            <HelperText>
              <HelperTextItem variant="error">{validationErrors.fileType}</HelperTextItem>
            </HelperText>
          </FormHelperText>
        )}
        <FormHelperText>
          <HelperText>
            <HelperTextItem>
              {willSendFileType && normalizedFileType && normalizedFileType !== fileType.trim()
                ? `Saved as "${normalizedFileType}".`
                : 'Optional. Groups files by what they are used for.'}
            </HelperTextItem>
          </HelperText>
        </FormHelperText>
      </FormGroup>

      <FormGroup label="Access Control" isRequired fieldId="access-control">
        {/* Admin: can choose public or group */}
        {isAdmin && (
          <>
            <Radio
              id="access-public"
              name="access-type"
              label="Public (available to all users)"
              isChecked={accessType === 'public'}
              onChange={() => setAccessType('public')}
            />
            <Radio
              id="access-group"
              name="access-type"
              label="Assign to group"
              isChecked={accessType === 'group'}
              onChange={() => setAccessType('group')}
            />
          </>
        )}

        {/* User with 0 groups: forced public (only show after groups loaded) */}
        {!isAdmin && groupsLoaded && availableGroups.length === 0 && (
          <Radio
            id="access-public-forced"
            name="access-type"
            label="Public file (available to all)"
            isChecked={true}
            isDisabled={true}
          />
        )}

        {/* User with 1+ groups: can choose public or group (only show after groups loaded) */}
        {!isAdmin && groupsLoaded && availableGroups.length > 0 && (
          <>
            <Radio
              id="access-public"
              name="access-type"
              label="Public file"
              isChecked={accessType === 'public'}
              onChange={() => setAccessType('public')}
            />
            <Radio
              id="access-group"
              name="access-type"
              label="My group file"
              isChecked={accessType === 'group'}
              onChange={() => setAccessType('group')}
            />
          </>
        )}

        {/* Loading state for non-admin */}
        {!isAdmin && !groupsLoaded && (
          <div style={{ color: 'var(--pf-v5-global--Color--200)', fontSize: '0.9em' }}>
            Loading access options...
          </div>
        )}
      </FormGroup>

      {accessType === 'group' && (
        <FormGroup label="Group" isRequired fieldId="group-input">
          {/* User with 1 group: just show badge (no selection needed) */}
          {!isAdmin && availableGroups.length === 1 && (
            <>
              <Label color="blue">{availableGroups[0].name}</Label>
              <FormHelperText>
                <HelperText>
                  <HelperTextItem>
                    File will be assigned to your group.
                  </HelperTextItem>
                </HelperText>
              </FormHelperText>
            </>
          )}

          {/* User with multiple groups OR Admin: show select */}
          {(isAdmin || availableGroups.length > 1) && (
            <>
              {/* Selected group badge preview */}
              {selectedGroup && (
                <div style={{ marginBottom: '0.5rem' }}>
                  <Label
                    color="blue"
                    onClose={() => setSelectedGroup('')}
                  >
                    {selectedGroup}
                  </Label>
                </div>
              )}

              {/* Select with search (single selection) */}
              <Select
                isOpen={isGroupSelectOpen}
                selected={selectedGroup}
                onSelect={(_event, value) => {
                  setSelectedGroup(value as string);
                  setIsGroupSelectOpen(false);
                  setGroupSearchTerm('');
                }}
                onOpenChange={(isOpen) => {
                  setIsGroupSelectOpen(isOpen);
                  if (!isOpen) {
                    setGroupSearchTerm('');
                  }
                }}
                toggle={(toggleRef: React.Ref<MenuToggleElement>) => (
                  <MenuToggle
                    ref={toggleRef}
                    onClick={() => setIsGroupSelectOpen(!isGroupSelectOpen)}
                    isExpanded={isGroupSelectOpen}
                    style={{ width: '100%' }}
                    className="file-form-select-toggle"
                  >
                    <TextInputGroup>
                      <TextInputGroupMain
                        value={groupSearchTerm}
                        onClick={() => setIsGroupSelectOpen(true)}
                        onChange={(_event, value) => setGroupSearchTerm(value)}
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
                  {(isAdmin ? availableGroups : availableGroups)
                    .filter((group) =>
                      group.name.toLowerCase().includes(groupSearchTerm.toLowerCase())
                    )
                    .map((group) => (
                      <SelectOption key={group.name} value={group.name}>
                        <Flex spaceItems={{ default: 'spaceItemsSm' }} alignItems={{ default: 'alignItemsCenter' }}>
                          <FlexItem>
                            <strong>{group.name}</strong>
                          </FlexItem>
                          {group.description && (
                            <FlexItem>
                              <span style={{ color: 'var(--pf-v5-global--Color--200)', fontSize: '0.9em' }}>
                                — {group.description}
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
              <FormHelperText>
                <HelperText>
                  <HelperTextItem>
                    {isAdmin
                      ? 'Select one group. File can be assigned to at most 1 group.'
                      : 'Select one of your groups.'}
                  </HelperTextItem>
                </HelperText>
              </FormHelperText>
            </>
          )}
        </FormGroup>
      )}

      <ActionGroup>
        <Button
          variant="primary"
          type="submit"
          isDisabled={submitting}
          isLoading={submitting}
        >
          {mode === 'create' ? 'Create File' : 'Save Changes'}
        </Button>
        <Button variant="link" onClick={onCancel} isDisabled={submitting}>
          Cancel
        </Button>
      </ActionGroup>
    </Form>
  );
}
