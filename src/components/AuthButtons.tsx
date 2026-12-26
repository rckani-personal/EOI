import {
  signInWithGoogle,
  signInWithFacebook,
  signOutAction,
} from '@/app/my-expressions/actions';

export default function AuthButtons({
  isSignedIn,
  facebookEnabled = false,
}: {
  isSignedIn: boolean;
  facebookEnabled?: boolean;
}) {
  if (isSignedIn) {
    return (
      <div className="info-actions">
        <form action={signOutAction}>
          <button className="btn-outline" type="submit">
            Sign out
          </button>
        </form>
      </div>
    );
  }
  return (
    <div className="info-actions">
      <form action={signInWithGoogle}>
        <button className="btn-primary" type="submit">
          Sign in with Google
        </button>
      </form>
      {facebookEnabled && (
        <form action={signInWithFacebook}>
          <button className="btn-outline" type="submit">
            Sign in with Facebook
          </button>
        </form>
      )}
    </div>
  );
}
