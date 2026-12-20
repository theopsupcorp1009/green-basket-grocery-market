"use client";

import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { GLOBAL_TOAST_ID } from "@/lib/toast";

// App-wide container for actions triggered from components that render on
// every page (signing out from the Navbar, joining weekly deals in the Footer).
// Page-level toasts use the default container mounted on each page that needs it.
const GlobalToaster = () => (
  <ToastContainer
    containerId={GLOBAL_TOAST_ID}
    position="top-center"
    autoClose={1000}
  />
);

export default GlobalToaster;
