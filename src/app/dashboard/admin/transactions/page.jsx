"use client";

import { Suspense, useEffect, useState } from "react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { authClient } from "@/lib/auth-client";
import { useQueryFilter } from "@/lib/useQueryFilter";
import PaymentStatusBadge from "@/components/dashboard/PaymentStatusBadge";
import {
  EmptyState,
  ErrorState,
  PageHeader,
  TableSkeleton,
} from "@/components/dashboard/States";
import { CardIcon, ChevronDownIcon, InfoIcon } from "@/components/dashboard/icons";
import {
  formatCompactDateTime,
  formatCount,
  formatCurrency,
  formatOrderNumber,
} from "@/lib/format";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

// Preferred order for the status filter; any new status returned by the API is
// appended after these so nothing is ever hidden.
const STATUS_ORDER = ["Paid", "Unpaid", "Failed", "Pending"];

const getPaymentStatus = (transaction) =>
  transaction?.paymentStatus ? String(transaction.paymentStatus) : "Unpaid";

const AdminTransactionsContent = () => {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const userId = session?.user?.id;

  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Counts are always derived from the transactions returned by the API
  const counts = transactions.reduce((accumulator, transaction) => {
    const status = getPaymentStatus(transaction);
    accumulator[status] = (accumulator[status] || 0) + 1;
    return accumulator;
  }, {});

  const extraStatuses = Object.keys(counts).filter(
    (status) => !STATUS_ORDER.includes(status)
  );
  const knownStatuses = [...STATUS_ORDER, ...extraStatuses];

  // Status filter lives in the URL (?status=Paid) so overview cards can link here
  const [statusFilter, setStatusFilter] = useQueryFilter(
    "status",
    "All",
    knownStatuses
  );

  // Load every payment attempt (newest first) from the admin API
  useEffect(() => {
    if (sessionPending || !userId) return;

    const controller = new AbortController();
    const isRetry = reloadKey > 0;

    const loadTransactions = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${API_URL}/api/admin/transactions?adminId=${encodeURIComponent(
            userId
          )}`,
          { signal: controller.signal }
        );
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data?.message || "Failed to load transactions");
        }

        setTransactions(
          Array.isArray(data?.transactions) ? data.transactions : []
        );

        if (isRetry) {
          toast.success("Transactions refreshed.");
        }
      } catch (err) {
        if (err?.name === "AbortError") return;

        const message =
          err instanceof TypeError
            ? "Could not reach the server. Please try again."
            : err?.message ||
              "Could not load the transactions. Please try again.";

        setTransactions([]);
        setError(message);
        toast.error(message);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadTransactions();

    return () => controller.abort();
  }, [userId, sessionPending, reloadKey]);

  // Only offer statuses that currently have transactions (plus "All")
  const presentStatuses = knownStatuses.filter(
    (status) => counts[status] > 0
  );

  // A link can ask for a status with no rows yet (for example ?status=Paid
  // when nothing has been paid). Keep it selected and show the friendly empty
  // state instead of silently falling back to "All".
  const activeFilter = statusFilter;

  const filterStatuses =
    activeFilter === "All" || presentStatuses.includes(activeFilter)
      ? presentStatuses
      : [...presentStatuses, activeFilter];

  const filteredTransactions =
    activeFilter === "All"
      ? transactions
      : transactions.filter(
          (transaction) => getPaymentStatus(transaction) === activeFilter
        );

  const hasTransactions = transactions.length > 0;
  const hasFilteredTransactions = filteredTransactions.length > 0;
  const transactionWord =
    transactions.length === 1 ? "transaction" : "transactions";

  return (
    <div className="w-full">
      <PageHeader
        title="Manage Transactions"
        subtitle="Every payment attempt across the marketplace, newest first."
      >
        <div className="relative">
          <select
            value={activeFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter transactions by payment status"
            className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-4 pr-10 text-sm font-semibold text-slate-900 shadow-sm transition-colors hover:border-slate-300 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 sm:w-48"
          >
            <option value="All">All Transactions</option>
            {filterStatuses.map((status) => (
              <option key={status} value={status}>
                {status} ({formatCount(counts[status] || 0)})
              </option>
            ))}
          </select>
          <ChevronDownIcon className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        </div>
      </PageHeader>

      {error && (
        <ErrorState
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      )}

      {(loading || sessionPending) && !error && <TableSkeleton rows={6} />}

      {!loading && !sessionPending && !error && !hasTransactions && (
        <EmptyState
          icon={<CardIcon className="h-8 w-8" />}
          title="No transactions yet"
          description="Every checkout attempt — paid, unpaid or failed — will appear here with its order and customer details."
        />
      )}

      {!loading && !sessionPending && !error && hasTransactions && (
        <section
          aria-labelledby="transactions-table-heading"
          className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
        >
          <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
            <h2
              id="transactions-table-heading"
              className="text-base font-bold text-slate-900 sm:text-lg"
            >
              {activeFilter === "All"
                ? "All Transactions"
                : `${activeFilter} Transactions`}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              {activeFilter === "All"
                ? `Showing all ${formatCount(transactions.length)} ${transactionWord}.`
                : `Showing ${formatCount(
                    filteredTransactions.length
                  )} of ${formatCount(transactions.length)} ${transactionWord}.`}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-sm">
              <caption className="sr-only">
                Payment transactions with transaction id, order number,
                customer, amount, payment status and time
              </caption>
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th scope="col" className="px-5 py-3.5 sm:px-6">
                    Transaction ID
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Order #
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Customer
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Amount
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Status
                  </th>
                  <th scope="col" className="px-5 py-3.5 sm:px-6">
                    Time
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {!hasFilteredTransactions && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-12 text-center sm:px-6"
                    >
                      <p className="text-sm font-semibold text-slate-700">
                        No {activeFilter.toLowerCase()} transactions found.
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        There are no payment attempts with this status right
                        now.
                      </p>
                      <button
                        type="button"
                        onClick={() => setStatusFilter("All")}
                        className="mt-4 inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-emerald-700 transition-colors hover:border-emerald-400 hover:bg-emerald-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                      >
                        View All Transactions
                      </button>
                    </td>
                  </tr>
                )}

                {filteredTransactions.map((transaction) => (
                  <tr
                    key={transaction._id || transaction.transactionId}
                    className="transition-colors hover:bg-slate-50/70"
                  >
                    <td className="whitespace-nowrap px-5 py-4 font-mono text-xs font-bold tracking-tight text-slate-900 sm:px-6">
                      {transaction.transactionId || "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 font-bold text-slate-900">
                      {formatOrderNumber(transaction.orderNumber)}
                    </td>
                    <td className="px-4 py-4">
                      <span className="block font-semibold text-slate-800">
                        {transaction.customerName || "Guest"}
                      </span>
                      {transaction.customerEmail && (
                        <span className="mt-0.5 block text-xs text-slate-500">
                          {transaction.customerEmail}
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 font-bold text-slate-900">
                      {formatCurrency(transaction.amount)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4">
                      <PaymentStatusBadge
                        status={getPaymentStatus(transaction)}
                      />
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 font-medium tabular-nums text-slate-600 sm:px-6">
                      {formatCompactDateTime(transaction.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="flex items-start gap-1.5 border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-[11px] leading-relaxed text-slate-500 sm:px-6">
            <InfoIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              Transactions are created automatically for every checkout
              attempt. Paid attempts mark the order as Paid, while failed or
              unpaid attempts stay Unpaid until the customer completes payment.
            </span>
          </p>
        </section>
      )}

      <ToastContainer position="top-center" autoClose={1000} />
    </div>
  );
};

const AdminTransactionsPage = () => (
  <Suspense
    fallback={
      <div className="w-full">
        <TableSkeleton rows={6} />
      </div>
    }
  >
    <AdminTransactionsContent />
  </Suspense>
);

export default AdminTransactionsPage;
