import { authenticate, googleSignIn } from "./actions";
export const instant = false;

export default async function Login({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  const { message } = await searchParams;
  return <main className="wrap auth-page"><p className="eyebrow">YOUR BUILDEMICS PROFILE</p><h1>Welcome back.</h1><p>Sign in or create an account to manage your profile.</p>{message && <p role="status">{message === "check-email" ? "If signup is available for this address, check your email to confirm your account." : "We could not sign you in. Please check your details and try again."}</p>}<form action={authenticate} className="auth-form"><label>Email<input name="email" type="email" required autoComplete="email" /></label><label>Password<input name="password" type="password" minLength={8} maxLength={128} required autoComplete="current-password" /></label><div className="auth-actions"><button className="button" name="mode" value="login">Sign in</button><button className="button secondary" name="mode" value="signup">Create account</button></div></form>{process.env.ENABLE_GOOGLE_OAUTH === "true" && <form action={googleSignIn}><button className="button secondary">Continue with Google</button></form>}</main>;
}
