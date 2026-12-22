import Link from "next/link";
import NotFoundView, {
  primaryActionClass,
  secondaryActionClass,
} from "@/components/common/NotFoundView";
import BackButton from "@/components/common/BackButton";

// Shown when /shop/[id] calls notFound() because the product is not in the API catalogue.
export default function ProductNotFound() {
  return (
    <NotFoundView
      badge="Error 404 · Product not found"
      title="This product isn't on our shelves anymore."
      description="It may have been removed by the store, or the link is incorrect. Explore other fresh picks from our partner stores instead."
    >
      <Link href="/shop" className={primaryActionClass}>
        Back to Shop
      </Link>
      <Link href="/" className={secondaryActionClass}>
        Go to Home
      </Link>
      <BackButton className={secondaryActionClass}>Go Back</BackButton>
    </NotFoundView>
  );
}
