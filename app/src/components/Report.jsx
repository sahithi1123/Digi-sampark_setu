import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";

import {
    FileText,
    Download,
    Eye,
    CheckCircle,
    XCircle,
    Sparkles,
    LoaderCircle
} from "lucide-react";

import { api, useLoad } from "./AllocationUI";

const inputClass =
    "w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400";

function money(amount) {
    return Number(amount ?? 0).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR"
    });
}

function getError(err) {
    const data = err.response?.data;

    return typeof data === "string"
        ? data
        : data?.message || "Something went wrong";
}


// Status Badge

function StatusBadge({ status }) {

    const colors = {
        APPROVED: "bg-green-100 text-green-700",
        PENDING: "bg-yellow-100 text-yellow-700",
        REJECTED: "bg-red-100 text-red-700"
    };

    return (
        <span
            className={`px-3 py-1 rounded-full text-xs font-semibold
            ${colors[status] || "bg-gray-100 text-gray-700"}`}
        >
            {status}
        </span>
    );
}


// Agency Report Submission Form

function SubmitReport({ onSuccess, reports }) {

    const { data, loading } = useLoad("/allocation/agency");

    const [form, setForm] = useState({
        allocationId: "",
        reportType: "PROGRESS",
        details: ""
    });

    const [submitting, setSubmitting] = useState(false);

    const [generating, setGenerating] = useState(false);

    const requestRef = useRef(null);

    const maxDetailsLength = 2000;

    useEffect(() => {
        return () => {
            requestRef.current?.abort();
            requestRef.current = null;
        };
    }, []);

    const allocations = (data ?? []).filter(a =>
        ["IN_PROGRESS", "COMPLETED"].includes(a.status)
    );

    const selected = allocations.find(
        a => String(a.id) === form.allocationId
    );

    const pending = reports.some(r =>
        String(r.allocationId) === form.allocationId &&
        r.status === "PENDING"
    );

    const completionSubmitted = reports.some(r =>
        String(r.allocationId) === form.allocationId &&
        r.reportType === "COMPLETION" &&
        r.status === "APPROVED"
    );


    // Change Project

    const changeAllocation = (e) => {

        const allocationId = e.target.value;

        if (allocationId === form.allocationId) return;

        if (
            form.details.trim() &&
            !window.confirm(
                "Changing the project will clear the current report details. Continue?"
            )
        ) {
            return;
        }

        const allocation = allocations.find(
            a => String(a.id) === allocationId
        );

        setForm({
            allocationId: allocationId,

            reportType: allocation?.status === "COMPLETED"
                ? "COMPLETION"
                : "PROGRESS",

            details: ""
        });
    };


    // Generate AI Report

    const generateAIReport = async () => {

        if (!selected) {
            toast.error("Please select a project first");
            return;
        }

        if (
            requestRef.current ||
            generating ||
            submitting ||
            pending ||
            completionSubmitted
        ) {
            return;
        }

        if (
            form.details.trim() &&
            !window.confirm(
                "Replace the current report details with an AI-generated draft?"
            )
        ) {
            return;
        }

        const controller = new AbortController();

        requestRef.current = controller;

        setGenerating(true);

        try {

            const res = await api.post(
                `/ai/report/${form.allocationId}`,
                null,
                {
                    withCredentials: true,
                    signal: controller.signal
                }
            );

            if (controller.signal.aborted) return;

            const report = res.data?.report;

            if (
                typeof report !== "string" ||
                !report.trim()
            ) {

                toast.error("AI returned an empty report");
                return;
            }

            setForm(prev => ({
                ...prev,
                details: report
            }));

            if (report.length > maxDetailsLength) {

                toast.warning(
                    "AI report generated. Shorten it to 2000 characters before submitting."
                );

            } else {

                toast.success(
                    "AI report generated successfully"
                );

            }

        } catch (err) {

            if (controller.signal.aborted) return;

            toast.error(getError(err));

        } finally {

            if (requestRef.current === controller) {

                requestRef.current = null;

                setGenerating(false);

            }
        }
    };


    // Submit Report

    const submit = async (e) => {

        e.preventDefault();

        if (
            !selected ||
            generating ||
            submitting ||
            pending ||
            completionSubmitted
        ) {
            return;
        }

        if (form.details.length > maxDetailsLength) {

            toast.error(
                "Report details cannot exceed 2000 characters"
            );

            return;
        }

        setSubmitting(true);

        try {

            await api.post("/report/submit", {
                ...form,
                allocationId: Number(form.allocationId)
            });

            toast.success("Report submitted successfully");

            setForm({
                allocationId: "",
                reportType: "PROGRESS",
                details: ""
            });

            onSuccess();

        } catch (err) {

            toast.error(getError(err));

        } finally {

            setSubmitting(false);

        }
    };


    return (

        <form
            onSubmit={submit}
            className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-4"
        >

            <h3 className="text-lg font-bold text-blue-800">
                Generate Project Report
            </h3>


            {/* Project Selection */}

            <div className="grid md:grid-cols-2 gap-4">

                <div>

                    <label className="block text-sm font-semibold mb-2">
                        Select Project
                    </label>

                    <select
                        className={inputClass}
                        value={form.allocationId}
                        onChange={changeAllocation}
                        required
                        disabled={
                            loading ||
                            generating ||
                            submitting
                        }
                    >

                        <option value="">
                            {loading
                                ? "Loading..."
                                : "Select Project"}
                        </option>

                        {allocations.map(a => (

                            <option key={a.id} value={a.id}>
                                {a.projectName}
                            </option>

                        ))}

                    </select>

                </div>


                {/* Report Type */}

                <div>

                    <label className="block text-sm font-semibold mb-2">
                        Report Type
                    </label>

                    <input
                        className={`${inputClass} bg-gray-50`}
                        value={form.reportType}
                        readOnly
                    />

                </div>

            </div>


            {/* Project Summary */}

            {selected && (

                <div className="bg-blue-50 rounded-lg p-4 grid sm:grid-cols-3 gap-4">

                    <div>
                        <p className="text-sm text-gray-500">
                            Allocated Funds
                        </p>

                        <p className="font-bold text-blue-800">
                            {money(selected.allocatedAmount)}
                        </p>
                    </div>

                    <div>
                        <p className="text-sm text-gray-500">
                            Utilized Funds
                        </p>

                        <p className="font-bold text-blue-800">
                            {money(selected.utilizedAmount)}
                        </p>
                    </div>

                    <div>
                        <p className="text-sm text-gray-500">
                            Project Progress
                        </p>

                        <p className="font-bold text-blue-800">

                            {selected.progressPercentage ??
                                selected.physicalProgressPercentage ??
                                0}%

                        </p>
                    </div>

                </div>

            )}


            {/* AI Report Generation */}

            <div>

                <div className="flex flex-wrap justify-between items-center gap-3 mb-3">

                    <label
                        htmlFor="report-details"
                        className="text-sm font-semibold"
                    >
                        Additional Report Details
                    </label>

                    <button

                        type="button"

                        onClick={generateAIReport}

                        disabled={
                            !selected ||
                            generating ||
                            submitting ||
                            pending ||
                            completionSubmitted
                        }

                        className="flex items-center gap-2 bg-purple-50 text-purple-700 border border-purple-200 px-4 py-2 rounded-lg font-semibold hover:bg-purple-100 transition disabled:opacity-50 disabled:cursor-not-allowed"

                    >

                        {generating ? (

                            <>

                                <LoaderCircle
                                    size={18}
                                    className="animate-spin"
                                />

                                Generating AI Report...

                            </>

                        ) : (

                            <>

                                <Sparkles size={18} />

                                Generate AI Report

                            </>

                        )}

                    </button>

                </div>


                {/* AI Loading Message */}

                {generating && (

                    <div
                        role="status"
                        className="bg-purple-50 border border-purple-200 rounded-lg p-3 mb-3"
                    >

                        <p className="text-sm text-purple-700">

                            Generating report using project progress
                            and fund utilization data. Please wait...

                        </p>

                    </div>

                )}


                {/* Report Details */}

                <textarea

                    id="report-details"

                    className={inputClass}

                    rows={10}

                    maxLength={maxDetailsLength}

                    placeholder="Enter project observations manually or generate an AI report..."

                    value={form.details}

                    disabled={generating || submitting}

                    onChange={e => setForm(prev => ({
                        ...prev,
                        details: e.target.value
                    }))}

                />


                {/* Character Counter */}

                <div className="flex flex-wrap justify-between items-center gap-2 mt-2">

                    <p className="text-xs text-gray-500">

                        Review and edit AI-generated content
                        before submitting.

                    </p>

                    <span className={`text-xs ${
                        form.details.length > maxDetailsLength
                            ? "text-red-600 font-semibold"
                            : "text-gray-500"
                    }`}>

                        {form.details.length}/{maxDetailsLength}

                    </span>

                </div>

                {form.details.length > maxDetailsLength && (

                    <p className="text-sm text-red-600 mt-2">

                        Please shorten the report to
                        2000 characters before submission.

                    </p>

                )}

            </div>


            {/* Pending Report Validation */}

            {pending && (

                <p className="text-sm text-yellow-700">

                    A report for this project is already
                    awaiting approval.

                </p>

            )}


            {/* Completion Report Validation */}

            {completionSubmitted && (

                <p className="text-sm text-green-700">

                    The completion report has already
                    been approved.

                </p>

            )}


            {/* Submit Button */}

            <button

                type="submit"

                disabled={
                    submitting ||
                    generating ||
                    !selected ||
                    pending ||
                    completionSubmitted ||
                    form.details.length > maxDetailsLength
                }

                className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed"

            >

                {submitting
                    ? "Submitting..."
                    : "Submit Report"}

            </button>

        </form>
    );
}


// Common Reports Component

function RoleReports({ role }) {

    const endpoint = {
        CENTRAL: "/report/central",
        STATE: "/report/state",
        AGENCY: "/report/agency"
    };

    const {
        data,
        loading,
        error,
        reload
    } = useLoad(endpoint[role]);

    const reports = data ?? [];

    const [search, setSearch] = useState("");

    const [status, setStatus] = useState("ALL");

    const [selected, setSelected] = useState(null);

    const [reviewStatus, setReviewStatus] = useState("");

    const [remarks, setRemarks] = useState("");

    const [busy, setBusy] = useState(false);


    // Filter Reports

    const filteredReports = reports.filter(r => {

        const matchesSearch = [
            r.title,
            r.projectName,
            r.schemeName,
            r.agencyName,
            r.stateName
        ].some(value =>

            String(value ?? "")
                .toLowerCase()
                .includes(search.toLowerCase())

        );

        const matchesStatus =
            status === "ALL" || r.status === status;

        return matchesSearch && matchesStatus;

    });


    // Download PDF

    const downloadPDF = async (id) => {

        try {

            const res = await api.get(
                `/report/pdf/${id}`,
                {
                    responseType: "blob"
                }
            );

            const url = URL.createObjectURL(

                new Blob([res.data], {
                    type: "application/pdf"
                })

            );

            const link = document.createElement("a");

            link.href = url;

            link.download = `Project_Report_${id}.pdf`;

            document.body.appendChild(link);

            link.click();

            link.remove();

            setTimeout(
                () => URL.revokeObjectURL(url),
                1000
            );

            toast.success("Report downloaded");

        } catch (err) {

            toast.error("Unable to download report");

        }
    };


    // View Report

    const viewReport = async (id) => {

        try {

            const res = await api.get(`/report/${id}`);

            setSelected(res.data);

            setReviewStatus("");

            setRemarks("");

        } catch (err) {

            toast.error(getError(err));

        }
    };


    // Approve or Reject Report

    const reviewReport = async (e) => {

        e.preventDefault();

        if (busy || !reviewStatus || !selected) return;

        if (
            reviewStatus === "REJECTED" &&
            !remarks.trim()
        ) {

            toast.error(
                "Please enter the reason for rejection"
            );

            return;

        }

        setBusy(true);

        try {

            await api.put(
                `/report/review/${selected.id}`,
                {
                    status: reviewStatus,
                    remarks: remarks.trim()
                }
            );

            toast.success(

                reviewStatus === "APPROVED"

                    ? "Report approved successfully"

                    : "Report rejected successfully"

            );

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


            {/* Page Heading */}

            <div className="bg-blue-600 rounded-xl px-5 py-4 text-white">

                <h2 className="text-xl font-bold flex items-center gap-2">

                    <FileText size={22} />

                    Project Reports

                </h2>

                <p className="text-sm text-blue-100 mt-1">

                    {role === "CENTRAL"

                        ? "Monitor approved project reports."

                        : role === "STATE"

                            ? "Review and verify agency reports."

                            : "Generate and manage your project reports."}

                </p>

            </div>


            {/* Agency Submission Form */}

            {role === "AGENCY" && (

                <SubmitReport
                    reports={reports}
                    onSuccess={reload}
                />

            )}


            {/* Search and Filters */}

            <div className="bg-white border rounded-xl p-4 flex flex-col md:flex-row gap-3">

                <input

                    className={inputClass}

                    placeholder="Search project, scheme, agency or state..."

                    value={search}

                    onChange={e => setSearch(e.target.value)}

                />

                {role !== "CENTRAL" && (

                    <select

                        className={`${inputClass} md:w-48`}

                        value={status}

                        onChange={e => setStatus(e.target.value)}

                    >

                        <option value="ALL">
                            All Statuses
                        </option>

                        <option value="PENDING">
                            Pending
                        </option>

                        <option value="APPROVED">
                            Approved
                        </option>

                        <option value="REJECTED">
                            Rejected
                        </option>

                    </select>

                )}

            </div>


            {/* Loading */}

            {loading && (

                <p className="text-center text-gray-500 p-6">

                    Loading reports...

                </p>

            )}


            {/* Error */}

            {error && (

                <p className="text-red-600">

                    Unable to load reports. Please try again.

                </p>

            )}


            {/* Reports Table */}

            {!loading && !error && (

                <div className="bg-white rounded-xl shadow-sm border overflow-x-auto">

                    <table className="w-full text-sm">

                        <thead className="bg-blue-50 text-blue-900">

                            <tr>

                                <th className="p-3 text-left">
                                    Project
                                </th>

                                <th className="p-3 text-left">
                                    Agency
                                </th>

                                <th className="p-3 text-left">
                                    Report Type
                                </th>

                                <th className="p-3">
                                    Progress
                                </th>

                                <th className="p-3">
                                    Submitted Date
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

                            {filteredReports.length === 0 ? (

                                <tr>

                                    <td
                                        colSpan={7}
                                        className="text-center p-8 text-gray-500"
                                    >

                                        No reports found

                                    </td>

                                </tr>

                            ) : (

                                filteredReports.map(r => (

                                    <tr
                                        key={r.id}
                                        className="hover:bg-gray-50"
                                    >

                                        <td className="p-3">

                                            <p className="font-semibold text-gray-800">

                                                {r.projectName}

                                            </p>

                                            <p className="text-xs text-gray-500">

                                                {r.schemeName}

                                            </p>

                                        </td>


                                        <td className="p-3">

                                            {r.agencyName}

                                            <p className="text-xs text-gray-500">

                                                {r.stateName}

                                            </p>

                                        </td>


                                        <td className="p-3">

                                            {r.reportType}

                                        </td>


                                        <td className="p-3 text-center">

                                            {r.physicalProgressPercentage}%

                                        </td>


                                        <td className="p-3 text-center whitespace-nowrap">

                                            {r.submissionDate}

                                        </td>


                                        <td className="p-3 text-center">

                                            <StatusBadge status={r.status} />

                                        </td>


                                        <td className="p-3">

                                            <div className="flex justify-center gap-3">

                                                <button

                                                    title="View Report"

                                                    onClick={() => viewReport(r.id)}

                                                    className="p-2 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100"

                                                >

                                                    <Eye size={18} />

                                                </button>


                                                <button

                                                    title="Download PDF"

                                                    onClick={() => downloadPDF(r.id)}

                                                    className="p-2 bg-green-50 text-green-700 rounded-lg hover:bg-green-100"

                                                >

                                                    <Download size={18} />

                                                </button>

                                            </div>

                                        </td>

                                    </tr>

                                ))

                            )}

                        </tbody>

                    </table>

                </div>

            )}


            {/* View and Review Dialog */}

            {selected && (

                <div className="fixed inset-0 z-50 bg-black/50 flex justify-center items-center p-4">

                    <div

                        role="dialog"

                        aria-modal="true"

                        aria-label="Report details"

                        className="bg-white rounded-xl p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto space-y-5"

                    >

                        <div className="flex justify-between items-start gap-4">

                            <div>

                                <h3 className="text-xl font-bold text-blue-800">

                                    {selected.title}

                                </h3>

                                <p className="text-sm text-gray-500">

                                    {selected.reportType} REPORT

                                </p>

                            </div>

                            <StatusBadge status={selected.status} />

                        </div>


                        {/* General Project Information */}

                        <div className="grid sm:grid-cols-2 gap-4 text-sm">

                            {[

                                ["Scheme", selected.schemeName],

                                ["Project", selected.projectName],

                                ["Agency", selected.agencyName],

                                ["State / UT", selected.stateName],

                                ["Location", selected.location],

                                ["Project Status", selected.projectStatus],

                                ["Start Date", selected.startDate],

                                ["Expected End Date", selected.expectedEndDate],

                                ["Submitted Date", selected.submissionDate],

                                ["Report Type", selected.reportType]

                            ].map(([label, value]) => (

                                <div key={label}>

                                    <p className="text-gray-500">

                                        {label}

                                    </p>

                                    <p className="font-semibold">

                                        {value || "—"}

                                    </p>

                                </div>

                            ))}

                        </div>


                        {/* Financial Details */}

                        <div className="grid sm:grid-cols-3 gap-3">

                            {[

                                ["Allocated", selected.allocatedAmount],

                                ["Utilized", selected.utilizedAmount],

                                ["Remaining", selected.remainingAmount]

                            ].map(([label, value]) => (

                                <div

                                    key={label}

                                    className="bg-blue-50 rounded-lg p-3"

                                >

                                    <p className="text-sm text-gray-600">

                                        {label}

                                    </p>

                                    <p className="font-bold text-blue-800">

                                        {money(value)}

                                    </p>

                                </div>

                            ))}

                        </div>


                        {/* Progress Bars */}

                        {[

                            [
                                "Physical Progress",
                                selected.physicalProgressPercentage
                            ],

                            [
                                "Financial Progress",
                                selected.financialProgressPercentage
                            ]

                        ].map(([label, value]) => (

                            <div key={label}>

                                <div className="flex justify-between text-sm font-semibold mb-2">

                                    <span>{label}</span>

                                    <span>{value ?? 0}%</span>

                                </div>

                                <div className="bg-gray-200 rounded-full h-3">

                                    <div

                                        className="bg-blue-600 h-3 rounded-full"

                                        style={{

                                            width: `${Math.min(
                                                100,
                                                Math.max(
                                                    0,
                                                    Number(value) || 0
                                                )
                                            )}%`

                                        }}

                                    />

                                </div>

                            </div>

                        ))}


                        {/* Report Information */}

                        {[

                            ["Work Completed", selected.workCompleted],

                            ["Challenges", selected.challenges],

                            ["Additional Details", selected.details],

                            ["Review Remarks", selected.remarks]

                        ].map(([label, value]) => (

                            <div key={label}>

                                <h4 className="font-semibold text-gray-800">

                                    {label}

                                </h4>

                                <p className="text-sm text-gray-600 whitespace-pre-wrap mt-1 break-words">

                                    {value || "Not specified"}

                                </p>

                            </div>

                        ))}


                        {/* State Report Review */}

                        {role === "STATE" &&
                            selected.status === "PENDING" && (

                                <form

                                    onSubmit={reviewReport}

                                    className="border-t pt-4 space-y-3"

                                >

                                    <h4 className="font-bold text-blue-800">

                                        Review Report

                                    </h4>


                                    <div className="flex gap-3">

                                        {/* Approve Button */}

                                        <button

                                            type="button"

                                            disabled={busy}

                                            onClick={() =>
                                                setReviewStatus("APPROVED")
                                            }

                                            className={`flex items-center gap-2 border rounded-lg px-4 py-2
                                                ${reviewStatus === "APPROVED"

                                                    ? "bg-green-600 text-white"

                                                    : "bg-green-50 text-green-700"

                                                }`}

                                        >

                                            <CheckCircle size={18} />

                                            Approve

                                        </button>


                                        {/* Reject Button */}

                                        <button

                                            type="button"

                                            disabled={busy}

                                            onClick={() =>
                                                setReviewStatus("REJECTED")
                                            }

                                            className={`flex items-center gap-2 border rounded-lg px-4 py-2
                                                ${reviewStatus === "REJECTED"

                                                    ? "bg-red-600 text-white"

                                                    : "bg-red-50 text-red-700"

                                                }`}

                                        >

                                            <XCircle size={18} />

                                            Reject

                                        </button>

                                    </div>


                                    {/* Review Remarks */}

                                    {reviewStatus && (

                                        <>

                                            <textarea

                                                className={inputClass}

                                                rows={3}

                                                maxLength={2000}

                                                placeholder="Enter review remarks..."

                                                value={remarks}

                                                disabled={busy}

                                                onChange={e =>
                                                    setRemarks(e.target.value)
                                                }

                                                required={
                                                    reviewStatus === "REJECTED"
                                                }

                                            />


                                            <button

                                                type="submit"

                                                disabled={busy}

                                                className="bg-blue-600 text-white rounded-lg px-4 py-2 disabled:opacity-50"

                                            >

                                                {busy

                                                    ? "Submitting..."

                                                    : "Confirm Review"}

                                            </button>

                                        </>

                                    )}

                                </form>

                            )}


                        {/* Dialog Actions */}

                        <div className="flex justify-end gap-3 border-t pt-4">

                            <button

                                onClick={() => downloadPDF(selected.id)}

                                className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg"

                            >

                                <Download size={18} />

                                Download PDF

                            </button>


                            <button

                                disabled={busy}

                                onClick={() => setSelected(null)}

                                className="bg-gray-100 hover:bg-gray-200 px-4 py-2 rounded-lg"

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


// Main Report Component

function Report() {

    const role = localStorage.getItem("loggedInRole");

    if (!["CENTRAL", "STATE", "AGENCY"].includes(role)) {

        return (

            <div className="bg-white rounded-xl p-8 text-center">

                <FileText

                    size={40}

                    className="mx-auto text-blue-600 mb-4"

                />

                <h2 className="text-xl font-bold text-blue-800">

                    Project Reports

                </h2>

                <p className="text-gray-500 mt-2">

                    Project reports are available to authorized
                    government officials and implementing agencies.

                </p>

                {!role && (

                    <Link

                        to="/login"

                        className="inline-block mt-4 bg-blue-600 text-white px-5 py-2 rounded-lg"

                    >

                        Login

                    </Link>

                )}

            </div>

        );
    }

    return <RoleReports key={role} role={role} />;

}

export default Report;