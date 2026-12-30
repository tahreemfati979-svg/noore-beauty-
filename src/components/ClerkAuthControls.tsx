import React from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AuthenticateWithRedirectCallback,
  ClerkFailed,
  ClerkLoading,
  ClerkProvider,
  Show,
  SignIn,
  SignInButton,
  SignUp,
  SignUpButton,
  UserButton,
  useAuth,
  useUser,
} from '@clerk/react';
import { ArrowLeft, Lock } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const RAW_PUBLISHABLE_KEY = (import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || '').trim();
export const isClerkConfigured = /^pk_(test|live)_[A-Za-z0-9+/=_-]+$/.test(RAW_PUBLISHABLE_KEY);

export const CHECKOUT_AUTH_MESSAGE_EN =
  'Please sign in or create an account to continue to checkout.';
export const CHECKOUT_AUTH_MESSAGE_UR =
  'چیک آؤٹ جاری رکھنے کے لیے براہ کرم سائن ان کریں یا اکاؤنٹ بنائیں۔';

export interface CheckoutAuthContextProps {
  getAuthToken?: () => Promise<string | null>;
  clerkFullName?: string;
  clerkEmail?: string;
}

const clerkAppearance = {
  variables: {
    colorPrimary: '#7A233E',
    colorPrimaryForeground: '#FAF7F2',
    colorBackground: '#FAF7F2',
    colorForeground: '#161214',
    colorMutedForeground: '#524B4E',
    borderRadius: '0.75rem',
  },
};

/**
 * Validates that a post-auth redirect target is a safe relative in-app path.
 * Blocks protocol-relative URLs, backslashes, external origins, and auth-page loops.
 */
export function sanitizeRedirectPath(raw: string | null | undefined): string {
  if (!raw || typeof raw !== 'string') return '/';
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    /[\x00-\x1F\x7F]/.test(trimmed)
  ) {
    return '/';
  }
  try {
    const parsed = new URL(trimmed, 'http://local.invalid');
    if (parsed.origin !== 'http://local.invalid') return '/';
    const p = parsed.pathname;
    if (
      p === '/sign-in' ||
      p.startsWith('/sign-in/') ||
      p === '/sign-up' ||
      p.startsWith('/sign-up/') ||
      p === '/sso-callback'
    ) {
      return '/';
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return '/';
  }
}

export function buildAuthPath(
  basePath: '/sign-in' | '/sign-up',
  redirectTarget: string,
  reason?: string
): string {
  const safeTarget = sanitizeRedirectPath(redirectTarget);
  const params = new URLSearchParams();
  if (safeTarget !== '/') {
    params.set('redirect_url', safeTarget);
  }
  if (reason) {
    params.set('reason', reason);
  }
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

/**
 * Wraps the application in ClerkProvider inside BrowserRouter when VITE_CLERK_PUBLISHABLE_KEY
 * is configured. Uses React Router navigation and explicit in-app auth URLs so Clerk never
 * redirects an embedded preview iframe to the external accounts.dev portal.
 */
export const ClerkAppWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const navigate = useNavigate();

  if (!isClerkConfigured) {
    return <>{children}</>;
  }

  return (
    <ClerkProvider
      publishableKey={RAW_PUBLISHABLE_KEY}
      routerPush={(to) => navigate(to)}
      routerReplace={(to) => navigate(to, { replace: true })}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/"
      signUpFallbackRedirectUrl="/"
      afterSignOutUrl="/"
      appearance={clerkAppearance}
    >
      {children}
    </ClerkProvider>
  );
};

interface ClerkNavbarControlsProps {
  isHomeHeroTop: boolean;
}

/**
 * Compact Sign In, Sign Up, and UserButton controls styled to match the existing navbar.
 * Shows Sign In on tablet+ and both on desktop+; mobile gets full-width buttons in the drawer.
 */
export const ClerkNavbarControls: React.FC<ClerkNavbarControlsProps> = ({ isHomeHeroTop }) => {
  const { language } = useLanguage();
  const location = useLocation();
  if (!isClerkConfigured) return null;

  const returnTo = sanitizeRedirectPath(`${location.pathname}${location.search}`);

  const signInClass = isHomeHeroTop
    ? 'hidden sm:inline-flex items-center justify-center min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold border border-white/35 bg-white/10 text-[#FAF7F2] hover:bg-white/20 hover:border-[#E8C57B] hover:text-[#E8C57B] transition-all whitespace-nowrap shrink-0 cursor-pointer'
    : 'hidden sm:inline-flex items-center justify-center min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold border border-[#D4CFC7] bg-white/85 text-[#161214] hover:border-[#7A233E] hover:bg-[#F6ECF0] hover:text-[#7A233E] transition-all whitespace-nowrap shrink-0 cursor-pointer';

  const signUpClass = isHomeHeroTop
    ? 'hidden md:inline-flex items-center justify-center min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#E8C57B] text-[#161214] hover:bg-[#F5E1B2] transition-all whitespace-nowrap shrink-0 cursor-pointer'
    : 'hidden md:inline-flex items-center justify-center min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#161214] text-white hover:bg-[#7A233E] transition-all whitespace-nowrap shrink-0 cursor-pointer';

  return (
    <div className="flex items-center gap-1.5 shrink-0">
      <ClerkFailed>{null}</ClerkFailed>
      <ClerkLoading>
        <div
          aria-hidden="true"
          className={`hidden sm:block h-[38px] w-[72px] rounded-full animate-pulse ${
            isHomeHeroTop ? 'bg-white/15' : 'bg-[#EAE7E0]'
          }`}
        />
      </ClerkLoading>
      <Show when="signed-out">
        <SignInButton
          mode="modal"
          oauthFlow="popup"
          fallbackRedirectUrl={returnTo}
          signUpFallbackRedirectUrl={returnTo}
        >
          <button type="button" className={signInClass}>
            {language === 'ur' ? 'سائن ان' : 'Sign In'}
          </button>
        </SignInButton>
        <SignUpButton
          mode="modal"
          oauthFlow="popup"
          fallbackRedirectUrl={returnTo}
          signInFallbackRedirectUrl={returnTo}
        >
          <button type="button" className={signUpClass}>
            {language === 'ur' ? 'اکاؤنٹ بنائیں' : 'Sign Up'}
          </button>
        </SignUpButton>
      </Show>
      <Show when="signed-in">
        <div className="flex items-center justify-center px-1 shrink-0">
          <UserButton />
        </div>
      </Show>
    </div>
  );
};

interface ClerkDrawerControlsProps {
  onBeforeOpenModal?: () => void;
}

/**
 * Full-width account controls inside the slide-over navigation drawer for mobile, tablet & desktop.
 */
export const ClerkDrawerControls: React.FC<ClerkDrawerControlsProps> = ({ onBeforeOpenModal }) => {
  const { language } = useLanguage();
  const location = useLocation();
  if (!isClerkConfigured) return null;

  const returnTo = sanitizeRedirectPath(`${location.pathname}${location.search}`);

  return (
    <div className="pt-3 border-t border-[#E0DCD3]">
      <ClerkFailed>{null}</ClerkFailed>
      <ClerkLoading>
        <div className="h-[42px] w-full rounded-full bg-[#EAE7E0] animate-pulse" aria-hidden="true" />
      </ClerkLoading>
      <Show when="signed-out">
        <div className="grid grid-cols-2 gap-2">
          <SignInButton
            mode="modal"
            oauthFlow="popup"
            fallbackRedirectUrl={returnTo}
            signUpFallbackRedirectUrl={returnTo}
          >
            <button
              type="button"
              onClick={onBeforeOpenModal}
              className="min-h-[42px] rounded-full border border-[#161214] bg-white px-4 py-2 text-xs font-semibold text-[#161214] hover:bg-[#F6ECF0] hover:border-[#7A233E] transition-colors cursor-pointer"
            >
              {language === 'ur' ? 'سائن ان' : 'Sign In'}
            </button>
          </SignInButton>
          <SignUpButton
            mode="modal"
            oauthFlow="popup"
            fallbackRedirectUrl={returnTo}
            signInFallbackRedirectUrl={returnTo}
          >
            <button
              type="button"
              onClick={onBeforeOpenModal}
              className="min-h-[42px] rounded-full bg-[#161214] px-4 py-2 text-xs font-semibold text-white hover:bg-[#7A233E] transition-colors cursor-pointer"
            >
              {language === 'ur' ? 'سائن اپ' : 'Sign Up'}
            </button>
          </SignUpButton>
        </div>
      </Show>
      <Show when="signed-in">
        <div className="flex items-center justify-between gap-3 px-1">
          <span className="text-xs font-semibold text-[#161214]">
            {language === 'ur' ? 'میرا اکاؤنٹ' : 'My Account'}
          </span>
          <UserButton />
        </div>
      </Show>
    </div>
  );
};

const CheckoutRedirectNotice: React.FC<{ isUrdu: boolean }> = ({ isUrdu }) => (
  <div
    role="status"
    className="w-full max-w-md rounded-2xl border border-[#7A233E]/30 bg-[#F6ECF0] px-4 py-3.5 flex items-start gap-3 text-sm text-[#161214] shadow-[0_8px_24px_-14px_rgba(122,35,62,0.3)]"
  >
    <div className="w-8 h-8 rounded-full bg-[#7A233E]/12 flex items-center justify-center shrink-0 mt-0.5">
      <Lock className="w-4 h-4 text-[#7A233E]" />
    </div>
    <p className="font-medium leading-relaxed">
      {isUrdu ? CHECKOUT_AUTH_MESSAGE_UR : CHECKOUT_AUTH_MESSAGE_EN}
    </p>
  </div>
);

export const ClerkSignInPage: React.FC = () => {
  const { language } = useLanguage();
  const [searchParams] = useSearchParams();
  const redirectTarget = sanitizeRedirectPath(searchParams.get('redirect_url'));
  const isCheckoutRedirect =
    redirectTarget === '/checkout' ||
    redirectTarget.startsWith('/checkout?') ||
    searchParams.get('reason') === 'checkout';
  const signUpHref = buildAuthPath(
    '/sign-up',
    redirectTarget,
    isCheckoutRedirect ? 'checkout' : undefined
  );

  return (
    <div className="max-w-xl mx-auto px-4 py-10 sm:py-16 flex flex-col items-center gap-5">
      <div className="w-full max-w-md flex items-center">
        <Link
          to={isCheckoutRedirect ? '/cart' : '/'}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#524B4E] hover:text-[#7A233E] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
          <span>
            {isCheckoutRedirect
              ? language === 'ur'
                ? 'کارٹ پر واپس جائیں'
                : 'Back to cart'
              : language === 'ur'
              ? 'اسٹور پر واپس جائیں'
              : 'Back to storefront'}
          </span>
        </Link>
      </div>

      {isCheckoutRedirect && <CheckoutRedirectNotice isUrdu={language === 'ur'} />}

      {isClerkConfigured ? (
        <>
          <Show when="signed-in">
            <Navigate to={redirectTarget} replace />
          </Show>
          <Show when="signed-out">
            <SignIn
              path="/sign-in"
              routing="path"
              signUpUrl={signUpHref}
              fallbackRedirectUrl={redirectTarget}
              forceRedirectUrl={isCheckoutRedirect ? redirectTarget : undefined}
              oauthFlow="popup"
              appearance={clerkAppearance}
            />
            <p className="text-xs text-[#524B4E] text-center">
              {language === 'ur' ? 'نئے کسٹمر ہیں؟ ' : 'New to noore\u2019beauty? '}
              <Link
                to={signUpHref}
                className="font-semibold text-[#7A233E] underline hover:text-[#161214] transition-colors"
              >
                {language === 'ur' ? 'اکاؤنٹ بنائیں' : 'Create an account'}
              </Link>
            </p>
          </Show>
          <ClerkLoading>
            <div className="w-full max-w-md h-[420px] rounded-2xl border border-[#E0DCD3] bg-white animate-pulse" />
          </ClerkLoading>
        </>
      ) : (
        <div className="rounded-2xl border border-[#D4CFC7] bg-white p-6 text-center text-sm text-[#2F2A2C] max-w-md">
          Account sign-in is not configured yet. Please add <code>VITE_CLERK_PUBLISHABLE_KEY</code>{' '}
          in Settings &gt; Secrets.
        </div>
      )}
    </div>
  );
};

export const ClerkSignUpPage: React.FC = () => {
  const { language } = useLanguage();
  const [searchParams] = useSearchParams();
  const redirectTarget = sanitizeRedirectPath(searchParams.get('redirect_url'));
  const isCheckoutRedirect =
    redirectTarget === '/checkout' ||
    redirectTarget.startsWith('/checkout?') ||
    searchParams.get('reason') === 'checkout';
  const signInHref = buildAuthPath(
    '/sign-in',
    redirectTarget,
    isCheckoutRedirect ? 'checkout' : undefined
  );

  return (
    <div className="max-w-xl mx-auto px-4 py-10 sm:py-16 flex flex-col items-center gap-5">
      <div className="w-full max-w-md flex items-center">
        <Link
          to={isCheckoutRedirect ? '/cart' : '/'}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#524B4E] hover:text-[#7A233E] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
          <span>
            {isCheckoutRedirect
              ? language === 'ur'
                ? 'کارٹ پر واپس جائیں'
                : 'Back to cart'
              : language === 'ur'
              ? 'اسٹور پر واپس جائیں'
              : 'Back to storefront'}
          </span>
        </Link>
      </div>

      {isCheckoutRedirect && <CheckoutRedirectNotice isUrdu={language === 'ur'} />}

      {isClerkConfigured ? (
        <>
          <Show when="signed-in">
            <Navigate to={redirectTarget} replace />
          </Show>
          <Show when="signed-out">
            <SignUp
              path="/sign-up"
              routing="path"
              signInUrl={signInHref}
              fallbackRedirectUrl={redirectTarget}
              forceRedirectUrl={isCheckoutRedirect ? redirectTarget : undefined}
              oauthFlow="popup"
              appearance={clerkAppearance}
            />
            <p className="text-xs text-[#524B4E] text-center">
              {language === 'ur' ? 'پہلے سے اکاؤنٹ موجود ہے؟ ' : 'Already have an account? '}
              <Link
                to={signInHref}
                className="font-semibold text-[#7A233E] underline hover:text-[#161214] transition-colors"
              >
                {language === 'ur' ? 'سائن ان کریں' : 'Sign in'}
              </Link>
            </p>
          </Show>
          <ClerkLoading>
            <div className="w-full max-w-md h-[460px] rounded-2xl border border-[#E0DCD3] bg-white animate-pulse" />
          </ClerkLoading>
        </>
      ) : (
        <div className="rounded-2xl border border-[#D4CFC7] bg-white p-6 text-center text-sm text-[#2F2A2C] max-w-md">
          Account registration is not configured yet. Please add{' '}
          <code>VITE_CLERK_PUBLISHABLE_KEY</code> in Settings &gt; Secrets.
        </div>
      )}
    </div>
  );
};

export const ClerkSsoCallbackPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const redirectTarget = sanitizeRedirectPath(searchParams.get('redirect_url'));
  if (!isClerkConfigured) {
    return null;
  }
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4 py-16">
      <AuthenticateWithRedirectCallback
        signInFallbackRedirectUrl={redirectTarget}
        signUpFallbackRedirectUrl={redirectTarget}
      />
    </div>
  );
};

interface ProtectedCheckoutRouteProps {
  children: React.ReactNode | ((authCtx: CheckoutAuthContextProps) => React.ReactNode);
}

const ClerkCheckoutGate: React.FC<ProtectedCheckoutRouteProps> = ({ children }) => {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { user } = useUser();

  if (!isLoaded) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-16 space-y-6 animate-pulse min-h-[70vh]">
        <div className="h-9 w-56 rounded-xl bg-[#EAE7E0]" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-5">
            <div className="h-52 rounded-3xl bg-[#EAE7E0]" />
            <div className="h-44 rounded-3xl bg-[#EAE7E0]" />
          </div>
          <div className="lg:col-span-5 h-80 rounded-3xl bg-[#EAE7E0]" />
        </div>
      </div>
    );
  }

  if (!isSignedIn) {
    return <Navigate to="/sign-in?redirect_url=%2Fcheckout&reason=checkout" replace />;
  }

  const clerkFullName =
    user?.fullName?.trim() ||
    [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim() ||
    '';
  const clerkEmail =
    user?.primaryEmailAddress?.emailAddress || user?.emailAddresses?.[0]?.emailAddress || '';

  const authCtx: CheckoutAuthContextProps = {
    getAuthToken: () => getToken(),
    clerkFullName,
    clerkEmail,
  };

  return <>{typeof children === 'function' ? children(authCtx) : children}</>;
};

/**
 * Protects /checkout so only authenticated Clerk users can view checkout or submit orders.
 * Guests are redirected to /sign-in?redirect_url=%2Fcheckout&reason=checkout.
 */
export const ProtectedCheckoutRoute: React.FC<ProtectedCheckoutRouteProps> = ({ children }) => {
  const { language } = useLanguage();

  if (!isClerkConfigured) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="rounded-3xl border border-[#D4CFC7] bg-white p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#F6ECF0] flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5 text-[#7A233E]" />
          </div>
          <h1 className="font-display text-2xl font-semibold text-[#161214]">
            {language === 'ur' ? 'چیک آؤٹ محفوظ ہے' : 'Checkout requires sign-in'}
          </h1>
          <p className="text-sm text-[#2F2A2C] leading-relaxed">
            {language === 'ur'
              ? CHECKOUT_AUTH_MESSAGE_UR
              : CHECKOUT_AUTH_MESSAGE_EN}
          </p>
          <p className="text-xs text-[#524B4E]">
            Account authentication is not configured yet. Please add your publishable key and server
            authentication secret in Settings &gt; Secrets.
          </p>
          <Link
            to="/cart"
            className="inline-flex items-center justify-center rounded-full bg-[#161214] text-white px-6 py-2.5 text-xs font-semibold hover:bg-[#7A233E] transition-colors"
          >
            {language === 'ur' ? 'کارٹ پر واپس جائیں' : 'Return to Cart'}
          </Link>
        </div>
      </div>
    );
  }

  return <ClerkCheckoutGate>{children}</ClerkCheckoutGate>;
};
