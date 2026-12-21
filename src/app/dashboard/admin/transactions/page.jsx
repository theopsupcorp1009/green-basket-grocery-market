"use client";

import { useEffect, useState } from "react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { authClient } from "@/lib/auth-client";
import PaymentStatusBadge from "@/components/dashboard/PaymentStatusBadge";
import StatCard from "@/components/dashboard/StatCard";
import {
  EmptyState,
  ErrorState,
  PageHeader,
  StatCardsSkeleton,
  TableSkeleton,
} from "@/components/dashboard/States";
import {
  BanIcon,
  CardIcon,
  CheckCircleIcon,
  ClockIcon,
  InfoIcon,
} from "@/components/dashboard/icons";
import {
  formatCount,
  formatCurrency,
  formatDateTime,
  formatOrderNumber,
} from "@/lib/format";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

// Preferred order for the filter pills; any new status returned by the API is
// appended after these so nothing is ever hidden.
const STATUS_ORDER = ["Paid", "Unpaid", "Failed", "Pending"];

const getPaymentStatus = (transaction) =>
  transaction?.paymentStatus ? String(transaction.paymentStatus) : "Unpaid";

const TransactionsPage = () => {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const userId = session?.user?.id;

  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [statusFilter, setStatusFilter] = useState("All");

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

        setTransactions(Array.isArray(data?.transactions) ? data.transactions : []);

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

  // Counts + totals are always derived from the transactions returned by the API
  const counts = transactions.reduce((accumulator, transaction) => {
    const status = getPaymentStatus(transaction);
    accumulator[status] = (accumulator[status] || 0) + 1;
    return accumulator;
  }, {});

  const sums = transactions.reduce(
    (accumulator, transaction) => {
      const status = getPaymentStatus(transaction);
      const amount = Number(transaction.amount) || 0;

      accumulator[status] = (accumulator[status] || 0) + amount;
      return accumulator;
    },
    { Paid: 0, Unpaid: 0, Failed: 0 }
  );

  const extraStatuses = Object.keys(counts).filter(
    (status) => !STATUS_ORDER.includes(status)
  );

  // Only show filter pills for statuses that currently have transactions
  const filterPills = [
    "All",
    ...[...STATUS_ORDER, ...extraStatuses].filter((status) => counts[status] > 0),
  ];

  const activeFilter = filterPills.includes(statusFilter)
    ? statusFilter
    : "All";

  const filteredTransactions =
    activeFilter === "All"
      ? transactions
      : transactions.filter(
          (transaction) => getPaymentStatus(transaction) === activeFilter
        );

  const summaryCards = [
    {
      key: "total",
      label: "Total Transactions",
      value: formatCount(transactions.length),
      hint: "All payment attempts",
      icon: CardIcon,
      iconBgClass: "bg-indigo-50",
      iconTextClass: "text-indigo-600",
    },
    {
      key: "paid",
      label: "Paid",
      value: formatCount(counts.Paid || 0),
      hint: `${formatCurrency(sums.Paid)} collected`,
      icon: CheckCircleIcon,
      iconBgClass: "bg-emerald-50",
      iconTextClass: "text-emerald-600",
    },
    {
      key: "unpaid",
      label: "Unpaid",
      value: formatCount(counts.Unpaid || 0),
      hint: `${formatCurrency(sums.Unpaid)} outstanding`,
      icon: ClockIcon,
      iconBgClass: "bg-amber-50",
      iconTextClass: "text-amber-500",
    },
    {
      key: "failed",
      label: "Failed",
      value: formatCount(counts.Failed || 0),
      hint: `${formatCurrency(sums.Failed)} not collected`,
      icon: BanIcon,
      iconBgClass: "bg-rose-50",
      iconTextClass: "text-rose-500",
    },
  ];

  const hasTransactions = transactions.length > 0;
  const transactionWord = transactions.length === 1 ? "transaction" : "transactions";

  return (
    <div className="w-full">
      <PageHeader
        title="Transactions"
        subtitle="Every payment attempt across the marketplace."
      />

      {error && (
        <ErrorState
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      )}

      {(loading || sessionPending) && !error && (
        <>
          <StatCardsSkeleton count={4} />
          <TableSkeleton rows={6} />
        </>
      )}

      {!loading && !sessionPending && !error && !hasTransactions && (
        <EmptyState
          icon={<CardIcon className="h-8 w-8" />}
          title="No transactions yet"
          description="Every checkout attempt — paid, unpaid or failed — will appear here with its order and customer details."
        />
      )}

      {!loading && !sessionPending && !error && hasTransactions && (
        <>
          {/* Summary cards */}
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {summaryCards.map((card) => {
              const Icon = card.icon;

              return (
                <StatCard
                  key={card.key}
                  label={card.label}
                  value={card.value}
                  hint={card.hint}
                  icon={<Icon className="h-6 w-6 sm:h-7 sm:w-7" />}
                  iconBgClass={card.iconBgClass}
                  iconTextClass={card.iconTextClass}
                />
              );
            })}
          </div>

          {/* Status filter pills */}
          <div
            role="group"
            aria-label="Filter transactions by payment status"
            className="mt-5 flex flex-wrap items-center gap-2"
          >
            {filterPills.map((status) => {
              const active = activeFilter === status;
              const count = status === "All" ? transactions.length : counts[status];

              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 ${
                    active
                      ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20"
                      : "bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  {status}
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {formatCount(count)}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Transactions table */}
          <section
            aria-labelledby="transactions-table-heading"
            className="mt-4 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
              <div>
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

              {activeFilter !== "All" && (
                <button
                  type="button"
                  onClick={() => setStatusFilter("All")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-emerald-700 transition-colors hover:border-emerald-400 hover:bg-emerald-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 sm:text-sm"
                >
                  View All Transactions
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[1080px] text-left text-sm">
                <caption className="sr-only">
                  Payment transactions with order number, customer, store,
                  date, payment method, amount and payment status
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
                      Store
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      Date
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      Method
                    </th>
                    <th scope="col" className="px-4 py-3.5 text-right">
                      Amount
                    </th>
                    <th scope="col" className="px-5 py-3.5 sm:px-6">
                      Payment
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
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
                      <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                        {transaction.storeName || "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-slate-500">
                        {formatDateTime(transaction.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                        {transaction.paymentMethod || "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-right font-bold text-slate-900">
                        {formatCurrency(transaction.amount)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 sm:px-6">
                        <PaymentStatusBadge
                          status={getPaymentStatus(transaction)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="flex items-start gap-1.5 border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-[11px] leading-relaxed text-slate-500 sm:px-6">
              <InfoIcon className="mt-0.5 shrink-0" />
              <span>
                Transactions are created automatically for every checkout
                attempt. Paid attempts mark the order as Paid, while failed or
                unpaid attempts stay Unpaid until the customer completes
                payment.
              </span>
            </p>
          </section>
        </>
      )}

      <ToastContainer position="top-center" autoClose={1000} />
    </div>
  );
};

export default TransactionsPage;
