/**
 * Component tests for src/components/common/*.
 *
 * Testing Library philosophy: test what the USER sees and does. We find elements by role,
 * label or text (getByRole('button', { name: 'Log in' })), never by CSS class or internal
 * state. If a refactor keeps the screen the same, these tests keep passing.
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Button from '../../src/components/common/Button';
import Input from '../../src/components/common/Input';
import Spinner, { FullPageSpinner } from '../../src/components/common/Spinner';
import Modal, { ConfirmDialog } from '../../src/components/common/Modal';
import EmptyState from '../../src/components/common/EmptyState';
import Badge from '../../src/components/common/Badge';
import Skeleton, { CardSkeleton } from '../../src/components/common/Skeleton';

describe('Button', () => {
  it('is a non-submitting button by default and calls onClick', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);
    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).toHaveAttribute('type', 'button');
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('shows a spinner and is disabled while loading (no double submit)', async () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Save
      </Button>,
    );
    const button = screen.getByRole('button', { name: /save/i });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('applies the chosen variant', () => {
    render(<Button variant="danger">Delete</Button>);
    expect(screen.getByRole('button', { name: 'Delete' })).toHaveClass('bg-danger');
  });
});

describe('Input', () => {
  it('links the label to the input', () => {
    render(<Input label="Email" name="email" />);
    expect(screen.getByLabelText('Email')).toHaveAttribute('id', 'email');
  });

  it('shows a hint, described by the input', () => {
    render(<Input label="Password" name="password" hint="8–64 characters" />);
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('8–64 characters');
  });

  it('shows the error instead of the hint and marks the field invalid', () => {
    render(<Input label="Email" name="email" hint="hint" error="Email is invalid" />);
    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Email is invalid');
    expect(screen.queryByText('hint')).not.toBeInTheDocument();
  });

  it('works without a label', () => {
    render(<Input name="q" placeholder="Search" />);
    expect(screen.getByPlaceholderText('Search')).not.toHaveAttribute('aria-describedby');
  });
});

describe('Spinner', () => {
  it('is announced as "Loading"', () => {
    render(<Spinner size="lg" />);
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
  });

  it('FullPageSpinner renders a spinner', () => {
    render(<FullPageSpinner />);
    expect(screen.getByRole('status')).toBeInTheDocument();
  });
});

describe('Modal', () => {
  it('renders nothing when closed', () => {
    render(
      <Modal open={false} onClose={vi.fn()} title="Hello">
        Body
      </Modal>,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('is an accessible dialog named by its title', () => {
    render(
      <Modal open onClose={vi.fn()} title="Hello">
        Body
      </Modal>,
    );
    expect(screen.getByRole('dialog', { name: 'Hello' })).toHaveTextContent('Body');
  });

  it('closes with Escape, the ✕ button and a backdrop click, but not a click inside', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(
      <Modal open onClose={onClose} title="Hello">
        <p>Inside</p>
      </Modal>,
    );
    await user.click(screen.getByText('Inside'));
    expect(onClose).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Close' }));
    await user.click(screen.getByTestId('modal-backdrop'));
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('stops listening for Escape after it closes', async () => {
    const onClose = vi.fn();
    const { rerender } = render(<Modal open onClose={onClose} title="Hi" />);
    rerender(<Modal open={false} onClose={onClose} title="Hi" />);
    await userEvent.keyboard('{Escape}');
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe('ConfirmDialog', () => {
  it('confirms or goes back', async () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    render(
      <ConfirmDialog
        open
        message="Really?"
        confirmText="Yes"
        onConfirm={onConfirm}
        onClose={onClose}
        danger={false}
      />,
    );
    expect(screen.getByRole('dialog', { name: 'Are you sure?' })).toHaveTextContent('Really?');
    await userEvent.click(screen.getByRole('button', { name: 'Yes' }));
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('disables both buttons while loading', () => {
    render(<ConfirmDialog open confirmText="Yes" loading onConfirm={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled();
    expect(screen.getByRole('button', { name: /yes/i })).toBeDisabled();
  });
});

describe('EmptyState', () => {
  it('shows title, message and action', () => {
    render(<EmptyState title="Nothing here" message="Try later" action={<a href="/">Home</a>} />);
    expect(screen.getByRole('heading', { name: 'Nothing here' })).toBeInTheDocument();
    expect(screen.getByText('Try later')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Home' })).toBeInTheDocument();
  });

  it('works with only a title', () => {
    render(<EmptyState title="Empty" />);
    expect(screen.getByRole('heading', { name: 'Empty' })).toBeInTheDocument();
  });
});

describe('Badge', () => {
  it('renders its text with the colour classes (gray for unknown colours)', () => {
    render(
      <>
        <Badge color="green">Verified</Badge>
        <Badge color="nope">Other</Badge>
      </>,
    );
    expect(screen.getByText('Verified')).toHaveClass('bg-green-100');
    expect(screen.getByText('Other')).toHaveClass('bg-gray-100');
  });
});

describe('Skeleton', () => {
  it('is hidden from screen readers', () => {
    const { container } = render(<Skeleton className="h-4" />);
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
  });

  it('CardSkeleton draws a card shape', () => {
    render(<CardSkeleton />);
    expect(screen.getByTestId('card-skeleton')).toBeInTheDocument();
  });
});
