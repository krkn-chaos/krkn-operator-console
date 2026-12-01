/**
 * RollbackWorkspaceWarning - inline warning shown when rollback is enabled
 * without a workspace.
 *
 * Admins get a link to the Settings workspaces tab, opened in a new tab so an
 * in-progress form is not lost. Other users cannot open that tab (it is
 * admin-only), so they are told to ask an administrator instead.
 */

import { Alert } from '@patternfly/react-core';
import { Link } from 'react-router-dom';
import { useRole } from '../hooks/useRole';
import type { WorkspaceSelection } from '../types/api';

interface RollbackWorkspaceWarningProps {
  rollbackEnabled?: boolean;
  workspace?: WorkspaceSelection;
}

export function RollbackWorkspaceWarning({ rollbackEnabled, workspace }: RollbackWorkspaceWarningProps) {
  const { isAdmin } = useRole();

  if (!rollbackEnabled || workspace) {
    return null;
  }

  return (
    <Alert variant="warning" title="Select a workspace to enable rollback" isInline>
      {isAdmin ? (
        <>No workspace exists yet? Create one in <Link to="/app?page=settings&tab=workspaces" target="_blank" rel="noopener noreferrer">Settings &rarr; Workspaces</Link>.</>
      ) : (
        <>Ask an administrator to create a workspace.</>
      )}
    </Alert>
  );
}
