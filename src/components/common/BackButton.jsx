"use client";

import { useRouter } from "next/navigation";

// Sends the visitor back to the previous page (falls back to the home page
// when there is no history to return to).
const BackButton = ({ className = "", children = "Go Back" }) => {
  const router = useRouter();

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push("/");
  };

  return (
    <button type="button" onClick={handleBack} className={className}>
      {children}
    </button>
  );
};

export default BackButton;
