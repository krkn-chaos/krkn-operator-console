/**
 * EditMCPClientModal component
 *
 * Edits an MCP client's description only (PATCH {description}). The name and token
 * are immutable.
 *
 * @component
 */

import { useEffect, useState } from 'react';
import {
  ActionGroup,
  Alert,
  Button,
  Form,
  FormGroup,
  Modal,
  ModalVariant,
  TextArea,
} from '@patternfly/react-core';
import { mcpClientsApi } from '../../services/mcpClientsApi';
import { useNotifications } from '../../hooks/useNotifications';
import type { MCPClientDetails } from '../../types/api';

interface EditMCPClientModalProps {
  /** MCP client being edited */
  mcpClient: MCPClientDetails;
  /** Whether the modal is open */
  isOpen: boolean;
  /** Called when the modal is dismissed */
  onClose: () => void;
  /** Called after the description is saved */
  onSuccess: () => void;
}

export function EditMCPClientModal({ mcpClient, isOpen, onClose, onSuccess }: EditMCPClientModalProps) {
  const { showSuccess } = useNotifications();
  const [description, setDescription] = useState(mcpClient.description || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Re-seed the form from the MCP client each time the modal opens.
  useEffect(() => {
    if (isOpen) {
      setDescription(mcpClient.description || '');
      setError(null);
    }
  }, [isOpen, mcpClient]);

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await mcpClientsApi.updateMCPClient(mcpClient.name, { description: description.trim() });
      showSuccess('Krkn MCP client updated', `Krkn MCP client "${mcpClient.name}" has been updated`);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update Krkn MCP client');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      variant={ModalVariant.small}
      title={`Edit Krkn MCP client: ${mcpClient.name}`}
      isOpen={isOpen}
      onClose={onClose}
    >
      <Form>
        <FormGroup label="Name" fieldId="edit-mcp-client-name">
          <span id="edit-mcp-client-name">{mcpClient.name}</span>
          <p style={{ fontSize: 'var(--pf-v5-global--FontSize--sm)', color: 'var(--pf-v5-global--Color--200)' }}>
            The Krkn MCP client name cannot be changed.
          </p>
        </FormGroup>

        <FormGroup label="Description" fieldId="edit-mcp-client-description">
          <TextArea
            id="edit-mcp-client-description"
            value={description}
            onChange={(_event, value) => setDescription(value)}
            isDisabled={submitting}
            rows={3}
          />
        </FormGroup>

        {error && <Alert variant="danger" title={error} isInline />}

        <ActionGroup>
          <Button
            variant="primary"
            onClick={handleSubmit}
            isLoading={submitting}
            isDisabled={submitting}
          >
            Save
          </Button>
          <Button variant="link" onClick={onClose} isDisabled={submitting}>
            Cancel
          </Button>
        </ActionGroup>
      </Form>
    </Modal>
  );
}
