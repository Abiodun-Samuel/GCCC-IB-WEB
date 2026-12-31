import { useInView } from 'framer-motion';
import { lazy, Suspense, useRef } from 'react';
import { FormSkeleton, Skeleton } from '@/components/ui/Skeleton/Skeleton';

// The form's code loads as it nears the screen, not with every page of the website (it's in their footer).
const SignUpForm = lazy(() => import('./SignUpForm').then((module) => ({ default: module.SignUpForm })));

/** How far below the screen the form starts loading. */
const NEAR = '600px';

/** The form while its code loads: the same fields in the same places, so nothing below it moves. */
function SignUpFormSkeleton() {
  return (
    <div aria-hidden="true" data-testid="newsletter-form-skeleton" className="flex flex-col gap-5">
      <FormSkeleton fields={2} columns={2} button={false} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Skeleton className="h-4 w-40" />
        <Skeleton control="md" className="w-full sm:w-28" />
      </div>
    </div>
  );
}

/** Signing up for the newsletter, for a public page: the form, loaded once it's near the screen. */
export function NewsletterSignUp() {
  const place = useRef(null);
  const near = useInView(place, { once: true, margin: NEAR });

  return (
    <div ref={place}>
      {near ? (
        <Suspense fallback={<SignUpFormSkeleton />}>
          <SignUpForm />
        </Suspense>
      ) : (
        <SignUpFormSkeleton />
      )}
    </div>
  );
}
