/**
 * src/components/auth/GoogleButton.jsx – "Continue with Google", shown ONLY when configured.
 *
 * WHAT: Google's official button (from @react-oauth/google) with an "OR" divider above it.
 * HOW (the flow): the user picks a Google account in Google's popup → Google gives the
 *       browser a signed "ID token" (`credential`) → we send it to POST /api/auth/google →
 *       the SERVER checks it with Google and answers with OUR JWT + user. We never see a
 *       Google password, and we never trust the credential ourselves; the server verifies it.
 * WHY HIDDEN WITHOUT A CLIENT ID? <GoogleLogin> only works inside <GoogleOAuthProvider>
 *       (added in main.jsx only when VITE_GOOGLE_CLIENT_ID is set). Without an id it would crash.
 * USED BY: LoginPage. Setup guide: shopease-learning/docs/guides/setup-google-login.md
 */
import { GoogleLogin } from '@react-oauth/google';
import { toast } from 'sonner';
import { GOOGLE_CLIENT_ID } from '../../utils/constants';

// onCredential(credential) is called with Google's ID token when sign-in succeeds
export default function GoogleButton({ onCredential }) {
  if (!GOOGLE_CLIENT_ID) return null; // not configured → render nothing at all

  return (
    <>
      <div className="my-5 flex items-center gap-3 text-xs text-gray-400">
        <span className="h-px flex-1 bg-gray-200" />
        OR
        <span className="h-px flex-1 bg-gray-200" />
      </div>
      <div className="flex justify-center">
        <GoogleLogin
          onSuccess={({ credential }) => onCredential(credential)}
          onError={() => toast.error('Google sign-in failed')}
          text="continue_with"
        />
      </div>
    </>
  );
}
