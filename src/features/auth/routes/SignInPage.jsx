import { useLocation } from 'react-router';
import { Alert } from '@/components/ui/Alert/Alert';
import { AuthCard } from '@/components/ui/AuthCard/AuthCard';
import { GoogleNotice } from '../components/GoogleNotice';
import { SignInForm } from '../components/SignInForm';
import { readSignInState } from '../utils/paths';

/** Sign-in: email and password (phase A: no church to choose). */
export function SignInPage() {
  const { notice, from } = readSignInState(useLocation().state);

  return (
    <AuthCard
      title="Welcome back"
      description="Sign in with your email and password."
    >
      <GoogleNotice />
      {notice && (
        <Alert variant="info" className="mb-5">
          {notice}
        </Alert>
      )}
      <SignInForm from={from} />
    </AuthCard>
  );
}
