"use client";

import { useParams } from "next/navigation";
import ProductForm from "@/components/dashboard/ProductForm";

const AdminEditProductPage = () => {
  const params = useParams();
  const productId = String(params?.id || "");

  return <ProductForm mode="edit" scope="admin" productId={productId} />;
};

export default AdminEditProductPage;
