"use client";

import { useParams } from "next/navigation";
import ProductForm from "@/components/dashboard/ProductForm";

const EditProductPage = () => {
  const params = useParams();
  const productId = String(params?.id || "");

  return <ProductForm mode="edit" productId={productId} />;
};

export default EditProductPage;
