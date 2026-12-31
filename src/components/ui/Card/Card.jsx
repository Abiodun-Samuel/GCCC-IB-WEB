import { cn } from '@/lib/cn';

/**
 * A flat card on the canvas. Compose with Card.Header and Card.Body.
 * @param {React.ComponentProps<'section'>} props
 */
export function Card({ className, ...props }) {
  return <section className={cn('rounded-control border border-line bg-surface p-4 sm:p-5', className)} {...props} />;
}

/** @param {React.ComponentProps<'div'>} props */
function CardHeader({ className, ...props }) {
  return <div className={cn('mb-4 text-ui font-semibold text-ink', className)} {...props} />;
}

/** @param {React.ComponentProps<'div'>} props */
function CardBody({ className, ...props }) {
  return <div className={cn('text-ui text-ink-muted', className)} {...props} />;
}

Card.Header = CardHeader;
Card.Body = CardBody;
