import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { NodeMetadataStep } from './NodeMetadataStep';

vi.mock('../FileSelector', () => ({ FileSelector: () => <div>File selector</div> }));
vi.mock('../WorkspaceSelector', () => ({ WorkspaceSelector: () => <div>Workspace selector</div> }));
vi.mock('../../hooks/useRole', () => ({ useRole: () => ({ isAdmin: true }) }));

// rollbackEnabled is controlled by the parent, so the harness mirrors the
// editor modal's state wiring.
function renderStep() {
  function Harness() {
    const [rollbackEnabled, setRollbackEnabled] = useState(false);
    return (
      <MemoryRouter>
        <NodeMetadataStep
          nodeId="pod-delete-1"
          onNodeIdChange={() => { }}
          rollbackEnabled={rollbackEnabled}
          onRollbackEnabledChange={setRollbackEnabled}
          onWorkspaceChange={() => { }}
          resiliencyWeight={1}
          onResiliencyWeightChange={() => { }}
        />
      </MemoryRouter>
    );
  }
  return render(<Harness />);
}

describe('NodeMetadataStep rollback workspace link', () => {
  it('links to the settings workspaces tab when rollback is enabled without a workspace', async () => {
    const user = userEvent.setup();
    renderStep();

    // PatternFly's Switch exposes as a checkbox labelled by its text.
    await user.click(screen.getByRole('checkbox', { name: 'Enable rollback' }));

    const link = screen.getByRole('link', { name: /Settings/ });
    expect(link).toHaveAttribute('href', '/app?page=settings&tab=workspaces');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('shows no link while rollback is disabled', () => {
    renderStep();

    expect(screen.queryByRole('link', { name: /Settings/ })).not.toBeInTheDocument();
  });
});
