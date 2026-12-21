/**
 * MCPClientConfirmModal component
 *
 * Shared small confirmation modal for destructive or disruptive MCP client
 * actions (rotate, revoke, disable, enable, delete). Copy is per-action and
 * comes from the approved design review. Delete additionally requires typing
 * the MCP client's name.
 *
 * Danger-variant buttons appear ONLY inside confirmation modals like this one.
 *
 * @component
 */

import { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  FormGroup,
  Modal,
  ModalVariant,
  TextInput,
} from '@patternfly/react-core';

export type MCPClientConfirmAction = 'rotate' | 'revoke' | 'disable' | 'enable' | 'delete';

interface MCPClientConfirmModalProps {
  /** Which action is being confirmed */
  action: MCPClientConfirmAction;
  /** Name of the target MCP client */
  mcpClientName: string;
  /** Whether the modal is open */
  isOpen: boolean;
  /** Whether the action is currently submitting */
  isSubmitting: boolean;
  /** Inline error message from the failed action, if any */
  error?: string | null;
  /** Called when the modal is dismissed */
  onClose: () => void;
  /** Called when the action is confirmed */
  onConfirm: () => void;
}

const TITLES: Record<MCPClientConfirmAction, string> = {
  rotate: 'Rotate token',
  revoke: 'Revoke token',
  disable: 'Disable Krkn MCP client',
  enable: 'Enable Krkn MCP client',
  delete: 'Delete Krkn MCP client',
};

const CONFIRM_LABELS: Record<MCPClientConfirmAction, string> = {
  rotate: 'Rotate token',
  revoke: 'Revoke token',
  disable: 'Disable Krkn MCP client',
  enable: 'Enable Krkn MCP client',
  delete: 'Delete Krkn MCP client',
};

/** Confirm button variant — danger/warning variants are confined to confirm modals */
const CONFIRM_VARIANTS: Record<MCPClientConfirmAction, 'danger' | 'warning' | 'primary'> = {
  rotate: 'warning',
  revoke: 'danger',
  disable: 'warning',
  enable: 'primary',
  delete: 'danger',
};

function bodyFor(action: MCPClientConfirmAction, mcpClientName: string): string {
  switch (action) {
    case 'rotate':
      return `The current token for "${mcpClientName}" stops working immediately; agents using it get 401 until updated.`;
    case 'revoke':
      return `Permanently invalidates the token for "${mcpClientName}". This cannot be undone, but you can issue a new one later. Revocation works even while the Krkn MCP client is disabled.`;
    case 'disable':
      return `Blocks all MCP requests from "${mcpClientName}" immediately. The token is kept and works again if you re-enable the Krkn MCP client (unless expired). Revoke the token instead for permanent invalidation.`;
    case 'enable':
      return `If "${mcpClientName}" still has an unexpired token, it becomes valid again immediately.`;
    case 'delete':
      return `Deletes the Krkn MCP client "${mcpClientName}" and its token. Runs it created remain. A new Krkn MCP client with the same name does not inherit the token but is treated as owner of this client's existing runs.`;
  }
}

export function MCPClientConfirmModal({
  action,
  mcpClientName,
  isOpen,
  isSubmitting,
  error,
  onClose,
  onConfirm,
}: MCPClientConfirmModalProps) {
  const [typedName, setTypedName] = useState('');

  // Reset the type-the-name confirmation each time the modal opens.
  useEffect(() => {
    if (isOpen) {
      setTypedName('');
    }
  }, [isOpen]);

  const nameConfirmed = action !== 'delete' || typedName === mcpClientName;

  return (
    <Modal
      variant={ModalVariant.small}
      title={TITLES[action]}
      isOpen={isOpen}
      onClose={onClose}
      actions={[
        <Button
          key="confirm"
          variant={CONFIRM_VARIANTS[action]}
          onClick={onConfirm}
          isLoading={isSubmitting}
          isDisabled={isSubmitting || !nameConfirmed}
        >
          {CONFIRM_LABELS[action]}
        </Button>,
        <Button key="cancel" variant="link" onClick={onClose} isDisabled={isSubmitting}>
          Cancel
        </Button>,
      ]}
    >
      <p>{bodyFor(action, mcpClientName)}</p>

      {action === 'delete' && (
        <FormGroup
          label={`Type the Krkn MCP client name "${mcpClientName}" to confirm`}
          fieldId="mcp-client-confirm-name"
          style={{ marginTop: '1rem' }}
        >
          <TextInput
            id="mcp-client-confirm-name"
            value={typedName}
            onChange={(_event, value) => setTypedName(value)}
            placeholder={mcpClientName}
            isDisabled={isSubmitting}
            autoComplete="off"
          />
        </FormGroup>
      )}

      {error && (
        <Alert variant="danger" title={error} isInline style={{ marginTop: '1rem' }} />
      )}
    </Modal>
  );
}
