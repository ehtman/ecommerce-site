/**
 * Component tests for src/components/auth/* (AuthCard, PasswordInput, GoogleButton hidden).
 * The "Google configured" case lives in tests/pages/LoginPage.google.test.jsx, because it
 * needs module mocks that would affect every test in this file.
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AuthCard from '../../src/components/auth/AuthCard';
import PasswordInput from '../../src/components/auth/PasswordInput';
import GoogleButton from '../../src/components/auth/GoogleButton';

describe('AuthCard', () => {
  it('shows the title, subtitle and content', () => {
    render(
      <AuthCard title="Log in" subtitle="Welcome back">
        <p>form</p>
      </AuthCard>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Log in' })).toBeInTheDocument();
    expect(screen.getByText('Welcome back')).toBeInTheDocument();
    expect(screen.getByText('form')).toBeInTheDocument();
  });
});

describe('PasswordInput', () => {
  it('hides the password and toggles it with the eye button', async () => {
    const user = userEvent.setup();
    render(<PasswordInput label="Password" name="password" />);
    const input = screen.getByLabelText('Password');
    expect(input).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(input).toHaveAttribute('type', 'text');

    await user.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(input).toHaveAttribute('type', 'password');
  });

  it('the eye button never submits the form', async () => {
    const onSubmit = vi.fn((e) => e.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <PasswordInput label="Password" name="password" />
      </form>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe('GoogleButton', () => {
  it('renders nothing when VITE_GOOGLE_CLIENT_ID is empty', () => {
    const { container } = render(<GoogleButton onCredential={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });
});
