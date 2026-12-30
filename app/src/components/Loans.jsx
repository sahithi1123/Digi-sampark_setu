import { useState } from "react";
import { toast } from "react-toastify";
import {
    Wallet,
    Eye,
    CheckCircle,
    XCircle,
    IndianRupee
} from "lucide-react";

import { api, useLoad } from "./AllocationUI";


const inputClass =
    "w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400";

const primary =
    "bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-semibold disabled:opacity-50";

const secondary =
    "bg-gray-100 hover:bg-gray-200 px-4 py-2 rounded-lg";


function money(amount) {

    if (amount == null) return "—";

    return Number(amount).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR"
    });
}


function getError(err) {

    const data = err.response?.data;

    return typeof data === "string"
        ? data
        : data?.message || data?.detail || "Something went wrong";
}


// Status Badge

function StatusBadge({ status }) {

    const colors = {
        PENDING: "bg-yellow-100 text-yellow-700",
        APPROVED: "bg-green-100 text-green-700",
        REJECTED: "bg-red-100 text-red-700",
        RELEASED: "bg-blue-100 text-blue-700"
    };

    return (
        <span className={`px-3 py-1 text-xs font-semibold rounded-full
            ${colors[status] || "bg-gray-100 text-gray-600"}`}>
            {status}
        </span>
    );
}


// State Loan Request Form

function LoanRequestForm({ onSuccess }) {

    const [form, setForm] = useState({
        loanType: "",
        purpose: "",
        amount: ""
    });

    const [loading, setLoading] = useState(false);

    const change = (e) => {

        setForm(prev => ({
            ...prev,
            [e.target.name]: e.target.value
        }));
    };


    const submit = async (e) => {

        e.preventDefault();
        setLoading(true);

        try {

            await api.post("/loan/request", form);

            toast.success("Loan request submitted successfully");

            setForm({
                loanType: "",
                purpose: "",
                amount: ""
            });

            onSuccess();

        } catch (err) {

            toast.error(getError(err));

        } finally {

            setLoading(false);
        }
    };


    return (

        <form
            onSubmit={submit}
            className="bg-white border border-gray-200 rounded-xl shadow-sm p-5 space-y-4"
        >

            <h3 className="text-lg font-bold text-blue-800">
                Request Financial Assistance
            </h3>

            <div className="grid md:grid-cols-2 gap-4">

                <div>

                    <label className="block text-sm font-semibold mb-2">
                        Loan Type
                    </label>

                    <input
                        name="loanType"
                        value={form.loanType}
                        onChange={change}
                        placeholder="Enter loan title or type"
                        maxLength={255}
                        required
                        className={inputClass}
                    />

                </div>

                <div>

                    <label className="block text-sm font-semibold mb-2">
                        Requested Amount (₹)
                    </label>

                    <input
                        name="amount"
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={form.amount}
                        onChange={change}
                        placeholder="Enter required amount"
                        required
                        className={inputClass}
                    />

                </div>

            </div>

            <div>

                <label className="block text-sm font-semibold mb-2">
                    Purpose
                </label>

                <textarea
                    name="purpose"
                    value={form.purpose}
                    onChange={change}
                    rows={4}
                    maxLength={2000}
                    placeholder="Explain the purpose and financial requirements..."
                    required
                    className={inputClass}
                />

            </div>

            <button
                type="submit"
                disabled={loading}
                className={primary}
            >
                {loading ? "Submitting..." : "Submit Loan Request"}
            </button>

        </form>
    );
}


// Common Loan Management Component

function LoanManagement({ role }) {

    const isCentral = role === "CENTRAL";

    const {
        data,
        loading,
        error,
        reload
    } = useLoad(
        isCentral ? "/loan/central" : "/loan/state"
    );

    const loans = data ?? [];

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");

    const [selected, setSelected] = useState(null);
    const [reviewStatus, setReviewStatus] = useState("");

    const [approvedAmount, setApprovedAmount] = useState("");
    const [remarks, setRemarks] = useState("");

    const [busy, setBusy] = useState(false);


    // Filtering

    const filteredLoans = loans.filter(loan => {

        const matchesSearch = [
            loan.loanType,
            loan.stateName,
            loan.purpose
        ].some(value =>
            String(value ?? "")
                .toLowerCase()
                .includes(search.toLowerCase())
        );

        const matchesStatus =
            statusFilter === "ALL" ||
            loan.status === statusFilter;

        return matchesSearch && matchesStatus;
    });


    // View Individual Loan

    const viewLoan = async (id, decision = "") => {

        try {

            const res = await api.get(`/loan/${id}`);

            setSelected(res.data);

            setReviewStatus(decision);

            setApprovedAmount(
                String(res.data.amount ?? "")
            );

            setRemarks("");

        } catch (err) {

            toast.error(getError(err));
        }
    };


    // Approve or Reject

    const reviewLoan = async (e) => {

        e.preventDefault();

        if (reviewStatus === "REJECTED" && !remarks.trim()) {

            toast.error("Please enter the reason for rejection");

            return;
        }

        setBusy(true);

        try {

            await api.put(`/loan/review/${selected.id}`, {

                status: reviewStatus,

                approvedAmount:
                    reviewStatus === "APPROVED"
                        ? approvedAmount
                        : null,

                remarks: remarks.trim()
            });

            toast.success(
                reviewStatus === "APPROVED"
                    ? "Loan approved successfully"
                    : "Loan rejected successfully"
            );

            setSelected(null);
            reload();

        } catch (err) {

            toast.error(getError(err));

        } finally {

            setBusy(false);
        }
    };


    // Confirm Fund Release

    const releaseLoan = async (loan) => {

        if (busy) return;

        const confirmed = window.confirm(
            `Confirm release of ${money(loan.approvedAmount)} to ${loan.stateName}?`
        );

        if (!confirmed) return;

        setBusy(true);

        try {

            await api.put(`/loan/release/${loan.id}`);

            toast.success("Fund release recorded successfully");

            setSelected(null);
            reload();

        } catch (err) {

            toast.error(getError(err));

        } finally {

            setBusy(false);
        }
    };


    return (

        <div className="space-y-6">

            {/* Page Header */}

            <div className="bg-blue-600 rounded-xl px-5 py-4 text-white">

                <h2 className="text-xl font-bold flex items-center gap-2">
                    <Wallet size={22} />
                    Loan Management
                </h2>

                <p className="text-sm text-blue-100 mt-1">
                    {isCentral
                        ? "Review loan requests and manage approved financial assistance."
                        : "Request additional financial assistance and track loan status."}
                </p>

            </div>


            {/* State Loan Request Form */}

            {!isCentral && (
                <LoanRequestForm onSuccess={reload} />
            )}


            {/* Summary Cards */}

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">

                {[
                    ["Pending", "PENDING", "text-yellow-700"],
                    ["Approved", "APPROVED", "text-green-700"],
                    ["Rejected", "REJECTED", "text-red-700"],
                    ["Released", "RELEASED", "text-blue-700"]
                ].map(([label, status, color]) => (

                    <button
                        key={status}
                        onClick={() => setStatusFilter(
                            statusFilter === status ? "ALL" : status
                        )}
                        className={`bg-white border rounded-xl p-4 text-left shadow-sm
                            ${statusFilter === status
                                ? "ring-2 ring-blue-500"
                                : ""}`}
                    >

                        <p className="text-sm text-gray-500">
                            {label}
                        </p>

                        <p className={`text-2xl font-bold mt-1 ${color}`}>

                            {loans.filter(
                                loan => loan.status === status
                            ).length}

                        </p>

                    </button>

                ))}

            </div>


            {/* Search and Status Filter */}

            <div className="bg-white border rounded-xl p-4 flex flex-col md:flex-row gap-3">

                <input
                    className={inputClass}
                    placeholder="Search loan type, state or purpose..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                />

                <select
                    className={`${inputClass} md:w-48`}
                    value={statusFilter}
                    onChange={e => setStatusFilter(e.target.value)}
                >

                    <option value="ALL">All Statuses</option>
                    <option value="PENDING">Pending</option>
                    <option value="APPROVED">Approved</option>
                    <option value="REJECTED">Rejected</option>
                    <option value="RELEASED">Released</option>

                </select>

            </div>


            {loading && (
                <p className="text-center text-gray-500 p-6">
                    Loading loan requests...
                </p>
            )}

            {error && (
                <p className="text-red-600">
                    Unable to load loan requests.
                </p>
            )}


            {/* Loan History */}

            {!loading && !error && (

                <div className="bg-white rounded-xl shadow-sm border overflow-x-auto">

                    <table className="w-full text-sm">

                        <thead className="bg-blue-50 text-blue-900">

                            <tr>

                                <th className="p-3 text-left">
                                    Loan Type
                                </th>

                                {isCentral && (
                                    <th className="p-3 text-left">
                                        State / UT
                                    </th>
                                )}

                                <th className="p-3">
                                    Requested Amount
                                </th>

                                <th className="p-3">
                                    Approved Amount
                                </th>

                                <th className="p-3">
                                    Requested Date
                                </th>

                                <th className="p-3">
                                    Status
                                </th>

                                <th className="p-3">
                                    Actions
                                </th>

                            </tr>

                        </thead>

                        <tbody className="divide-y">

                            {filteredLoans.length === 0 ? (

                                <tr>
                                    <td
                                        colSpan={isCentral ? 7 : 6}
                                        className="text-center p-8 text-gray-500"
                                    >
                                        No loan requests found
                                    </td>
                                </tr>

                            ) : (

                                filteredLoans.map(loan => (

                                    <tr
                                        key={loan.id}
                                        className="hover:bg-gray-50"
                                    >

                                        <td className="p-3 font-semibold text-gray-800">
                                            {loan.loanType}
                                        </td>

                                        {isCentral && (
                                            <td className="p-3">
                                                {loan.stateName}
                                            </td>
                                        )}

                                        <td className="p-3 text-center whitespace-nowrap">
                                            {money(loan.amount)}
                                        </td>

                                        <td className="p-3 text-center whitespace-nowrap">
                                            {money(loan.approvedAmount)}
                                        </td>

                                        <td className="p-3 text-center">
                                            {loan.createdAt?.split("T")[0]}
                                        </td>

                                        <td className="p-3 text-center">
                                            <StatusBadge status={loan.status} />
                                        </td>

                                        <td className="p-3">

                                            <div className="flex flex-wrap justify-center gap-2">

                                                <button
                                                    title="View Loan"
                                                    aria-label="View loan details"
                                                    onClick={() => viewLoan(loan.id)}
                                                    className="p-2 bg-blue-50 text-blue-700 rounded-lg"
                                                >
                                                    <Eye size={18} />
                                                </button>


                                                {isCentral &&
                                                    loan.status === "PENDING" && (

                                                        <>

                                                            <button
                                                                title="Approve Loan"
                                                                aria-label="Approve loan"
                                                                onClick={() =>
                                                                    viewLoan(loan.id, "APPROVED")
                                                                }
                                                                className="p-2 bg-green-50 text-green-700 rounded-lg"
                                                            >
                                                                <CheckCircle size={18} />
                                                            </button>

                                                            <button
                                                                title="Reject Loan"
                                                                aria-label="Reject loan"
                                                                onClick={() =>
                                                                    viewLoan(loan.id, "REJECTED")
                                                                }
                                                                className="p-2 bg-red-50 text-red-700 rounded-lg"
                                                            >
                                                                <XCircle size={18} />
                                                            </button>

                                                        </>

                                                    )}


                                                {isCentral &&
                                                    loan.status === "APPROVED" && (

                                                        <button
                                                            disabled={busy}
                                                            onClick={() => releaseLoan(loan)}
                                                            className="flex items-center gap-1 bg-blue-600 text-white px-3 py-2 rounded-lg whitespace-nowrap disabled:opacity-50"
                                                        >
                                                            <IndianRupee size={16} />
                                                            Release
                                                        </button>

                                                    )}

                                            </div>

                                        </td>

                                    </tr>

                                ))

                            )}

                        </tbody>

                    </table>

                </div>

            )}


            {/* Loan Details and Review Dialog */}

            {selected && (

                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">

                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Loan details"
                        className="bg-white rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto space-y-5"
                    >

                        <div className="flex justify-between items-start gap-3">

                            <h3 className="text-xl font-bold text-blue-800">
                                {selected.loanType}
                            </h3>

                            <StatusBadge status={selected.status} />

                        </div>


                        {/* Loan Information */}

                        <div className="grid sm:grid-cols-2 gap-4 text-sm">

                            {[
                                ["State / UT", selected.stateName],
                                ["Requested Amount", money(selected.amount)],
                                ["Approved Amount", money(selected.approvedAmount)],
                                ["Requested Date", selected.createdAt?.split("T")[0]],
                                ["Reviewed Date", selected.reviewedAt?.split("T")[0]],
                                ["Released Date", selected.releasedAt?.split("T")[0]],
                                ["Reviewed By", selected.centralEmail]
                            ].map(([label, value]) => (

                                <div key={label}>

                                    <p className="text-gray-500">
                                        {label}
                                    </p>

                                    <p className="font-semibold break-words">
                                        {value || "—"}
                                    </p>

                                </div>

                            ))}

                        </div>


                        <div>

                            <h4 className="font-semibold">
                                Loan Purpose
                            </h4>

                            <p className="mt-1 text-sm text-gray-600 whitespace-pre-wrap break-words">
                                {selected.purpose}
                            </p>

                        </div>


                        {selected.remarks && (

                            <div className="bg-gray-50 rounded-lg p-4">

                                <h4 className="font-semibold">
                                    Central Remarks
                                </h4>

                                <p className="text-sm text-gray-600 mt-1 whitespace-pre-wrap break-words">
                                    {selected.remarks}
                                </p>

                            </div>

                        )}


                        {/* Central Review Form */}

                        {isCentral &&
                            selected.status === "PENDING" && (

                                <form
                                    onSubmit={reviewLoan}
                                    className="border-t pt-4 space-y-4"
                                >

                                    <h4 className="font-bold text-blue-800">
                                        Review Loan Request
                                    </h4>

                                    <div className="flex gap-3">

                                        <button
                                            type="button"
                                            onClick={() =>
                                                setReviewStatus("APPROVED")
                                            }
                                            className={`px-4 py-2 rounded-lg border
                                                ${reviewStatus === "APPROVED"
                                                    ? "bg-green-600 text-white"
                                                    : "bg-green-50 text-green-700"
                                                }`}
                                        >
                                            Approve
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                setReviewStatus("REJECTED")
                                            }
                                            className={`px-4 py-2 rounded-lg border
                                                ${reviewStatus === "REJECTED"
                                                    ? "bg-red-600 text-white"
                                                    : "bg-red-50 text-red-700"
                                                }`}
                                        >
                                            Reject
                                        </button>

                                    </div>


                                    {reviewStatus === "APPROVED" && (

                                        <div>

                                            <label className="block text-sm font-semibold mb-2">
                                                Approved Amount (₹)
                                            </label>

                                            <input
                                                type="number"
                                                min="0.01"
                                                max={selected.amount}
                                                step="0.01"
                                                value={approvedAmount}
                                                onChange={e =>
                                                    setApprovedAmount(e.target.value)
                                                }
                                                required
                                                className={inputClass}
                                            />

                                            <p className="text-xs text-gray-500 mt-1">
                                                Maximum: {money(selected.amount)}
                                            </p>

                                        </div>

                                    )}


                                    {reviewStatus && (

                                        <>

                                            <textarea
                                                value={remarks}
                                                onChange={e =>
                                                    setRemarks(e.target.value)
                                                }
                                                rows={3}
                                                maxLength={2000}
                                                required={
                                                    reviewStatus === "REJECTED"
                                                }
                                                placeholder="Enter approval or rejection remarks..."
                                                className={inputClass}
                                            />

                                            <button
                                                type="submit"
                                                disabled={busy}
                                                className={primary}
                                            >
                                                {busy
                                                    ? "Processing..."
                                                    : "Confirm Review"}
                                            </button>

                                        </>

                                    )}

                                </form>

                            )}


                        {/* Dialog Footer */}

                        <div className="flex justify-end gap-3 border-t pt-4">

                            {isCentral &&
                                selected.status === "APPROVED" && (

                                    <button
                                        disabled={busy}
                                        onClick={() => releaseLoan(selected)}
                                        className={primary}
                                    >
                                        Confirm Fund Release
                                    </button>

                                )}

                            <button
                                disabled={busy}
                                onClick={() => setSelected(null)}
                                className={secondary}
                            >
                                Close
                            </button>

                        </div>

                    </div>

                </div>

            )}

        </div>
    );
}


// Main Component

function Loans() {

    const role = localStorage.getItem("loggedInRole");

    if (!["CENTRAL", "STATE"].includes(role)) {

        return (

            <div className="bg-white rounded-xl p-8 text-center">

                <Wallet
                    size={40}
                    className="mx-auto text-blue-600 mb-4"
                />

                <h2 className="text-xl font-bold text-blue-800">
                    Loan Management
                </h2>

                <p className="text-gray-500 mt-2">
                    This feature is available only to Central
                    and State users.
                </p>

            </div>
        );
    }

    return <LoanManagement key={role} role={role} />;
}

export default Loans;