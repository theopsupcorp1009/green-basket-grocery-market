"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import ProductForm from "@/components/dashboard/ProductForm";

// ?storeId=... (from the "Add Product" link on Manage Stores) preselects the
// store in the add form. Unknown or inactive stores fall back to the first
// active store inside ProductForm.
const AdminAddProductContent = () => {
  const searchParams = useSearchParams();
  const initialStoreId = searchParams.get("storeId") || "";

  return (
    <ProductForm mode="add" scope="admin" initialStoreId={initialStoreId} />
  );
};

const AdminAddProductPage = () => (
  <Suspense fallback={<div className="w-full" />}>
    <AdminAddProductContent />
  </Suspense>
);

export default AdminAddProductPage;
