import Link from "next/link";
import NotFoundView, {
  primaryActionClass,
  secondaryActionClass,
} from "@/components/common/NotFoundView";
import BackButton from "@/components/common/BackButton";

// Root 404: handles unmatched routes and any notFound() call without a closer boundary.
export default function NotFound() {
  return (
    <NotFoundView
      badge="Error 404 · Page not found"
      title="Oops! This page wandered off the shelf."
      description="We couldn't find the page you're looking for. It may have been moved, removed, or the link might be mistyped. Let's get you back to the fresh stuff."
    >
      <Link href="/" className={primaryActionClass}>
        Back to Home
      </Link>
      <Link href="/shop" className={secondaryActionClass}>
        Browse Shop
      </Link>
      <Link href="/dashboard" className={secondaryActionClass}>
        Go to Dashboard
      </Link>
      <BackButton className={secondaryActionClass}>Go Back</BackButton>
    </NotFoundView>
  );
}
