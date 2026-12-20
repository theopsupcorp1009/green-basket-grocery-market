// Toasts are shown by a <ToastContainer /> mounted once per page.
// The Navbar and Footer appear on every page, so their toasts are sent to the
// single app-wide container rendered by <GlobalToaster /> in the root layout.
// This keeps them from having to mount a second default container (which
// would make every other toast appear twice).
export const GLOBAL_TOAST_ID = "global";

export const globalToastOptions = { containerId: GLOBAL_TOAST_ID };
