import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import {
    MessageSquareWarning,
    Eye,
    Download,
    MapPin
} from "lucide-react";

import { api, useLoad } from "./AllocationUI";


const categories = [
    "PROJECT_DELAY",
    "POOR_QUALITY_OF_WORK",
    "FUND_MISUTILIZATION",
    "INFRASTRUCTURE_ISSUES",
    "LACK_OF_TRANSPARENCY",
    "BENEFICIARY_ISSUES",
    "INCOMPLETE_WORK",
    "OTHER"
];

const statuses = [
    "PENDING",
    "ASSIGNED",
    "IN_PROGRESS",
    "RESOLUTION_SUBMITTED",
    "RESOLVED",
    "REJECTED"
];

const inputClass =
    "w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400";

const primary =
    "bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-semibold disabled:opacity-50";

const secondary =
    "bg-gray-100 hover:bg-gray-200 px-4 py-2 rounded-lg";

const initialForm = {
    schemeId: "",
    allocationId: "",
    subject: "",
    description: "",
    location: "",
    category: ""
};


function formatText(value) {

    return String(value ?? "").replaceAll("_", " ");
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
        ASSIGNED: "bg-blue-100 text-blue-700",
        IN_PROGRESS: "bg-orange-100 text-orange-700",
        RESOLUTION_SUBMITTED: "bg-purple-100 text-purple-700",
        RESOLVED: "bg-green-100 text-green-700",
        REJECTED: "bg-red-100 text-red-700"
    };

    return (
        <span
            className={`rounded-full px-3 py-1 text-xs font-semibold
                ${colors[status] || "bg-gray-100 text-gray-700"}`}
        >
            {formatText(status)}
        </span>
    );
}


// Citizen Complaint Submission Form

function ComplaintForm({ onSuccess }) {

    const schemeResult = useLoad("/complaint/schemes");

    const schemes = schemeResult.data ?? [];

    const [projects, setProjects] = useState([]);

    const [form, setForm] = useState(initialForm);

    const [file, setFile] = useState(null);

    const [loadingProjects, setLoadingProjects] = useState(false);

    const [projectError, setProjectError] = useState("");

    const [busy, setBusy] = useState(false);

    const fileInput = useRef(null);


    // Load projects when scheme changes

    useEffect(() => {

        let active = true;

        setProjects([]);
        setProjectError("");

        if (!form.schemeId) {

            setLoadingProjects(false);
            return;
        }

        setLoadingProjects(true);

        api.get(`/complaint/projects/${form.schemeId}`)
            .then(res => {

                if (active) {
                    setProjects(res.data);
                }

            })
            .catch(err => {

                if (active) {
                    setProjectError(getError(err));
                }

            })
            .finally(() => {

                if (active) {
                    setLoadingProjects(false);
                }

            });

        return () => {
            active = false;
        };

    }, [form.schemeId]);


    // Handle input changes

    const change = (e) => {

        const { name, value } = e.target;

        setForm(prev => ({
            ...prev,
            [name]: value,
            ...(name === "schemeId"
                ? { allocationId: "" }
                : {})
        }));
    };


    // Validate selected photo

    const changeFile = (e) => {

        const selectedFile = e.target.files[0];

        if (!selectedFile) {

            setFile(null);
            return;
        }

        if (!["image/jpeg", "image/png"].includes(
            selectedFile.type)) {

            toast.error("Only JPG and PNG files are allowed");

            e.target.value = "";
            setFile(null);

            return;
        }

        if (selectedFile.size > 5 * 1024 * 1024) {

            toast.error("Photo cannot exceed 5 MB");

            e.target.value = "";
            setFile(null);

            return;
        }

        setFile(selectedFile);
    };


    // Submit complaint

    const submit = async (e) => {

        e.preventDefault();

        if (busy) return;

        setBusy(true);

        try {

            const complaintData = {
                ...form,

                schemeId: Number(form.schemeId),

                allocationId: form.allocationId
                    ? Number(form.allocationId)
                    : null
            };

            const formData = new FormData();

            formData.append(
                "data",
                JSON.stringify(complaintData)
            );

            if (file) {

                formData.append("evidence", file);
            }

            await api.post(
                "/complaint/submit",
                formData
            );

            toast.success("Complaint submitted successfully");

            setForm(initialForm);
            setFile(null);

            if (fileInput.current) {

                fileInput.current.value = "";
            }

            onSuccess();

        } catch (err) {

            toast.error(getError(err));

        } finally {

            setBusy(false);
        }
    };


    return (

        <form
            onSubmit={submit}
            className="bg-white border rounded-xl shadow-sm p-5 space-y-4"
        >

            <h3 className="text-lg font-bold text-blue-800">
                Submit a Complaint
            </h3>

            <div className="grid md:grid-cols-2 gap-4">

                {/* Scheme */}

                <div>

                    <label className="block text-sm font-semibold mb-2">
                        Select Scheme
                    </label>

                    <select
                        name="schemeId"
                        value={form.schemeId}
                        onChange={change}
                        className={inputClass}
                        disabled={schemeResult.loading}
                        required
                    >

                        <option value="">
                            {schemeResult.loading
                                ? "Loading schemes..."
                                : "Select Scheme"}
                        </option>

                        {schemes.map(scheme => (

                            <option
                                key={scheme.id}
                                value={scheme.id}
                            >
                                {scheme.name}
                            </option>

                        ))}

                    </select>

                    {schemeResult.error && (

                        <p className="text-red-600 text-sm mt-1">
                            Unable to load schemes.
                        </p>

                    )}

                </div>


                {/* Project */}

                <div>

                    <label className="block text-sm font-semibold mb-2">
                        Select Project (Optional)
                    </label>

                    <select
                        name="allocationId"
                        value={form.allocationId}
                        onChange={change}
                        disabled={
                            !form.schemeId || loadingProjects
                        }
                        className={inputClass}
                    >

                        <option value="">
                            {loadingProjects
                                ? "Loading projects..."
                                : "General scheme complaint"}
                        </option>

                        {projects.map(project => (

                            <option
                                key={project.id}
                                value={project.id}
                            >
                                {project.name}
                            </option>

                        ))}

                    </select>

                    {projectError && (

                        <p className="text-sm text-red-600 mt-1">
                            {projectError}
                        </p>

                    )}

                </div>


                {/* Category */}

                <div>

                    <label className="block text-sm font-semibold mb-2">
                        Complaint Category
                    </label>

                    <select
                        name="category"
                        value={form.category}
                        onChange={change}
                        className={inputClass}
                        required
                    >

                        <option value="">
                            Select Category
                        </option>

                        {categories.map(category => (

                            <option
                                key={category}
                                value={category}
                            >
                                {formatText(category)}
                            </option>

                        ))}

                    </select>

                </div>


                {/* Location */}

                <div>

                    <label className="block text-sm font-semibold mb-2">
                        Location
                    </label>

                    <input
                        name="location"
                        value={form.location}
                        onChange={change}
                        placeholder="Enter village, town or district"
                        className={inputClass}
                        maxLength={255}
                        required
                    />

                </div>

            </div>


            {/* Subject */}

            <div>

                <label className="block text-sm font-semibold mb-2">
                    Subject
                </label>

                <input
                    name="subject"
                    value={form.subject}
                    onChange={change}
                    placeholder="Enter complaint subject"
                    className={inputClass}
                    maxLength={255}
                    required
                />

            </div>


            {/* Description */}

            <div>

                <label className="block text-sm font-semibold mb-2">
                    Complaint Description
                </label>

                <textarea
                    name="description"
                    value={form.description}
                    onChange={change}
                    placeholder="Describe the issue in detail..."
                    rows={4}
                    maxLength={2000}
                    className={inputClass}
                    required
                />

                <p className="text-xs text-gray-500 text-right">
                    {form.description.length}/2000
                </p>

            </div>


            {/* Supporting Photo */}

            <div>

                <label className="block text-sm font-semibold mb-2">
                    Supporting Evidence (Optional)
                </label>

                <input
                    ref={fileInput}
                    type="file"
                    accept="image/jpeg,image/png"
                    onChange={changeFile}
                    className={inputClass}
                />

                <p className="text-xs text-gray-500 mt-1">
                    JPG or PNG, maximum file size 5 MB.
                </p>

            </div>


            <button
                type="submit"
                disabled={busy || loadingProjects}
                className={primary}
            >

                {busy ? "Submitting..." : "Submit Complaint"}

            </button>

        </form>
    );
}


// Complaint Details and Management Dialog

function ComplaintDetails({
    complaint,
    role,
    onClose,
    onSuccess
}) {

    const [agencies, setAgencies] = useState([]);

    const [agencyId, setAgencyId] = useState("");

    const [loadingAgencies, setLoadingAgencies] = useState(false);

    const [agencyError, setAgencyError] = useState("");

    const [action, setAction] = useState("");

    const [remarks, setRemarks] = useState("");

    const [resolution, setResolution] = useState("");

    const [busy, setBusy] = useState(false);


    const statePending =
        role === "STATE" &&
        complaint.status === "PENDING";

    const stateReview =
        role === "STATE" &&
        complaint.status === "RESOLUTION_SUBMITTED";

    const agencyAssigned =
        role === "AGENCY" &&
        complaint.status === "ASSIGNED";

    const agencyWorking =
        role === "AGENCY" &&
        complaint.status === "IN_PROGRESS";


    // Load eligible agencies

    useEffect(() => {

        let active = true;

        if (!statePending) return;

        setLoadingAgencies(true);
        setAgencyError("");

        api.get(`/complaint/agencies/${complaint.id}`)
            .then(res => {

                if (active) {

                    setAgencies(res.data);

                    // Automatically select the only eligible agency

                    if (res.data.length === 1) {

                        setAgencyId(
                            String(res.data[0].id)
                        );
                    }
                }

            })
            .catch(err => {

                if (active) {
                    setAgencyError(getError(err));
                }

            })
            .finally(() => {

                if (active) {
                    setLoadingAgencies(false);
                }

            });

        return () => {
            active = false;
        };

    }, [complaint.id, statePending]);


    // Download evidence

    const downloadEvidence = async () => {

        try {

            const res = await api.get(
                `/complaint/evidence/${complaint.id}`,
                { responseType: "blob" }
            );

            const url = URL.createObjectURL(res.data);

            const link = document.createElement("a");

            link.href = url;

            link.download =
                complaint.evidenceName || "complaint-photo.jpg";

            document.body.appendChild(link);

            link.click();

            link.remove();

            setTimeout(() => URL.revokeObjectURL(url), 1000);

        } catch (err) {

            toast.error("Unable to download supporting evidence");
        }
    };


    // Perform complaint action

    const performAction = async (e) => {

        e.preventDefault();

        if (busy) return;

        setBusy(true);

        try {

            switch (action) {

                case "ASSIGN":

                    await api.put(
                        `/complaint/assign/${complaint.id}`,
                        {
                            agencyId: Number(agencyId)
                        }
                    );

                    toast.success("Complaint assigned successfully");

                    break;


                case "START":

                    await api.put(
                        `/complaint/start/${complaint.id}`
                    );

                    toast.success("Complaint marked in progress");

                    break;


                case "SUBMIT_RESOLUTION":

                    await api.put(
                        `/complaint/resolution/${complaint.id}`,
                        {
                            resolutionDetails: resolution.trim()
                        }
                    );

                    toast.success("Resolution submitted successfully");

                    break;


                case "RESOLVED":
                case "REJECTED":
                case "IN_PROGRESS":

                    await api.put(
                        `/complaint/review/${complaint.id}`,
                        {
                            status: action,
                            remarks: remarks.trim()
                        }
                    );

                    toast.success(
                        action === "IN_PROGRESS"
                            ? "Further corrective work requested"
                            : `Complaint ${action.toLowerCase()} successfully`
                    );

                    break;


                default:
                    return;
            }

            onSuccess();

        } catch (err) {

            toast.error(getError(err));

        } finally {

            setBusy(false);
        }
    };


    return (

        <div className="fixed inset-0 z-50 bg-black/50 flex justify-center items-center p-4">

            <div
                role="dialog"
                aria-modal="true"
                aria-label="Complaint details"
                className="bg-white rounded-xl p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto space-y-5"
            >

                {/* Header */}

                <div className="flex justify-between items-start gap-4">

                    <div>

                        <h3 className="text-xl font-bold text-blue-800">
                            {complaint.subject}
                        </h3>

                        <p className="text-sm text-gray-500">
                            Complaint #{complaint.id}
                        </p>

                    </div>

                    <StatusBadge status={complaint.status} />

                </div>


                {/* Details */}

                <div className="grid sm:grid-cols-2 gap-4 text-sm">

                    {[
                        ["Category", formatText(complaint.category)],
                        ["State / UT", complaint.stateName],
                        ["Scheme", complaint.schemeName],
                        ["Project", complaint.projectName || "General scheme complaint"],
                        ["Location", complaint.location],
                        ["Assigned Agency", complaint.agencyName || "Not assigned"],
                        ...(complaint.citizenName
                            ? [["Citizen", complaint.citizenName]]
                            : []),
                        ["Submitted Date", complaint.createdAt?.split("T")[0]]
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

                    <h4 className="font-semibold text-gray-800">
                        Complaint Description
                    </h4>

                    <p className="text-sm text-gray-600 whitespace-pre-wrap break-words mt-1">
                        {complaint.description}
                    </p>

                </div>


                {/* Evidence */}

                {complaint.evidenceUrl && (

                    <button
                        onClick={downloadEvidence}
                        className="flex gap-2 items-center bg-blue-50 text-blue-700 px-4 py-2 rounded-lg"
                    >

                        <Download size={18} />

                        Download Supporting Photo

                    </button>

                )}


                {/* Resolution */}

                {complaint.resolutionDetails && (

                    <div className="bg-green-50 border border-green-100 p-4 rounded-lg">

                        <h4 className="font-bold text-green-800">
                            Resolution Details
                        </h4>

                        <p className="text-sm text-gray-700 mt-2 whitespace-pre-wrap break-words">
                            {complaint.resolutionDetails}
                        </p>

                    </div>

                )}


                {/* State Remarks */}

                {complaint.remarks && (

                    <div className="bg-gray-50 p-4 rounded-lg">

                        <h4 className="font-bold text-gray-800">
                            State Remarks
                        </h4>

                        <p className="text-sm text-gray-600 mt-2 whitespace-pre-wrap break-words">
                            {complaint.remarks}
                        </p>

                    </div>

                )}


                {/* Timeline */}

                <div className="border rounded-lg p-4 space-y-3">

                    <h4 className="font-bold text-blue-800">
                        Complaint Timeline
                    </h4>

                    {[
                        ["Submitted", complaint.createdAt],
                        ["Assigned to agency", complaint.assignedAt],
                        ["Corrective work started", complaint.startedAt],
                        ["Resolution submitted", complaint.resolutionSubmittedAt],
                        ["Resolved", complaint.resolvedAt],
                        ["Rejected", complaint.rejectedAt]
                    ].filter(([, date]) => date)
                     .map(([label, date]) => (

                        <div
                            key={label}
                            className="flex gap-3 items-center"
                        >

                            <span className="w-3 h-3 rounded-full bg-green-500 shrink-0" />

                            <div>

                                <p className="text-sm font-semibold">
                                    {label}
                                </p>

                                <p className="text-xs text-gray-500">
                                    {date.replace("T", " ").split(".")[0]}
                                </p>

                            </div>

                        </div>

                    ))}

                </div>


                {/* Management Actions */}

                {(statePending ||
                    stateReview ||
                    agencyAssigned ||
                    agencyWorking) && (

                    <form
                        onSubmit={performAction}
                        className="border-t pt-4 space-y-4"
                    >

                        <h4 className="font-bold text-blue-800">
                            Manage Complaint
                        </h4>

                        <div className="flex flex-wrap gap-2">


                            {/* State Pending Complaint */}

                            {statePending && (

                                <>

                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => setAction("ASSIGN")}
                                        className={`border rounded-lg px-4 py-2
                                            ${action === "ASSIGN"
                                                ? "bg-blue-600 text-white"
                                                : "bg-blue-50 text-blue-700"}`}
                                    >
                                        Assign Agency
                                    </button>

                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => setAction("RESOLVED")}
                                        className={`border rounded-lg px-4 py-2
                                            ${action === "RESOLVED"
                                                ? "bg-green-600 text-white"
                                                : "bg-green-50 text-green-700"}`}
                                    >
                                        Resolve Directly
                                    </button>

                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => setAction("REJECTED")}
                                        className={`border rounded-lg px-4 py-2
                                            ${action === "REJECTED"
                                                ? "bg-red-600 text-white"
                                                : "bg-red-50 text-red-700"}`}
                                    >
                                        Reject
                                    </button>

                                </>

                            )}


                            {/* State Resolution Review */}

                            {stateReview && (

                                <>

                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => setAction("RESOLVED")}
                                        className={`border rounded-lg px-4 py-2
                                            ${action === "RESOLVED"
                                                ? "bg-green-600 text-white"
                                                : "bg-green-50 text-green-700"}`}
                                    >
                                        Accept Resolution
                                    </button>

                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => setAction("IN_PROGRESS")}
                                        className={`border rounded-lg px-4 py-2
                                            ${action === "IN_PROGRESS"
                                                ? "bg-orange-600 text-white"
                                                : "bg-orange-50 text-orange-700"}`}
                                    >
                                        Request Further Work
                                    </button>

                                </>

                            )}


                            {/* Agency Actions */}

                            {agencyAssigned && (

                                <button
                                    type="button"
                                    disabled={busy}
                                    className={secondary}
                                    onClick={() => setAction("START")}
                                >
                                    Start Corrective Work
                                </button>

                            )}

                            {agencyWorking && (

                                <button
                                    type="button"
                                    disabled={busy}
                                    className={secondary}
                                    onClick={() =>
                                        setAction("SUBMIT_RESOLUTION")
                                    }
                                >
                                    Submit Resolution
                                </button>

                            )}

                        </div>


                        {/* Agency Assignment Form */}

                        {action === "ASSIGN" && (

                            <div>

                                <label className="block text-sm font-semibold mb-2">
                                    Select Responsible Agency
                                </label>

                                <select
                                    className={inputClass}
                                    value={agencyId}
                                    onChange={e =>
                                        setAgencyId(e.target.value)
                                    }
                                    disabled={loadingAgencies}
                                    required
                                >

                                    <option value="">
                                        {loadingAgencies
                                            ? "Loading agencies..."
                                            : "Select Agency"}
                                    </option>

                                    {agencies.map(agency => (

                                        <option
                                            key={agency.id}
                                            value={agency.id}
                                        >
                                            {agency.name}
                                        </option>

                                    ))}

                                </select>

                                {agencyError && (

                                    <p className="text-sm text-red-600 mt-2">
                                        {agencyError}
                                    </p>

                                )}

                                {!loadingAgencies &&
                                    !agencyError &&
                                    agencies.length === 0 && (

                                        <p className="text-sm text-gray-500 mt-2">
                                            No eligible agencies available.
                                        </p>

                                    )}

                                {complaint.allocationId && (

                                    <p className="text-xs text-gray-500 mt-2">
                                        Only the project's implementing agency
                                        can be assigned.
                                    </p>

                                )}

                            </div>

                        )}


                        {/* Agency Start Confirmation */}

                        {action === "START" && (

                            <p className="text-sm text-gray-600">
                                Confirm that your agency has started
                                addressing this complaint.
                            </p>

                        )}


                        {/* Agency Resolution Form */}

                        {action === "SUBMIT_RESOLUTION" && (

                            <textarea
                                value={resolution}
                                onChange={e =>
                                    setResolution(e.target.value)
                                }
                                rows={4}
                                maxLength={2000}
                                placeholder="Describe the corrective actions taken..."
                                className={inputClass}
                                required
                            />

                        )}


                        {/* State Review Remarks */}

                        {["RESOLVED", "REJECTED", "IN_PROGRESS"]
                            .includes(action) && (

                                <textarea
                                    value={remarks}
                                    onChange={e =>
                                        setRemarks(e.target.value)
                                    }
                                    rows={4}
                                    maxLength={2000}
                                    placeholder="Enter review remarks..."
                                    className={inputClass}
                                    required
                                />

                            )}


                        {action && (

                            <button
                                type="submit"
                                disabled={
                                    busy ||
                                    (action === "ASSIGN" &&
                                        !agencyId)
                                }
                                className={primary}
                            >
                                {busy
                                    ? "Processing..."
                                    : "Confirm Action"}
                            </button>

                        )}

                    </form>

                )}


                {/* Footer */}

                <div className="flex justify-end border-t pt-4">

                    <button
                        disabled={busy}
                        onClick={onClose}
                        className={secondary}
                    >
                        Close
                    </button>

                </div>

            </div>

        </div>
    );
}


// Common Complaint Management

function ComplaintManagement({ role }) {

    const {
        data,
        loading,
        error,
        reload
    } = useLoad("/complaint");

    const complaints = data ?? [];

    const [search, setSearch] = useState("");

    const [statusFilter, setStatusFilter] = useState("ALL");

    const [selected, setSelected] = useState(null);

    const [opening, setOpening] = useState(false);


    // Search and status filtering

    const filteredComplaints = complaints.filter(complaint => {

        const matchesSearch = [
            complaint.subject,
            complaint.schemeName,
            complaint.projectName,
            complaint.agencyName,
            complaint.stateName,
            complaint.location,
            formatText(complaint.category)
        ].some(value =>

            String(value ?? "")
                .toLowerCase()
                .includes(search.toLowerCase())

        );

        const matchesStatus =
            statusFilter === "ALL" ||
            complaint.status === statusFilter;

        return matchesSearch && matchesStatus;
    });


    // View complaint details

    const viewComplaint = async (id) => {

        if (opening) return;

        setOpening(true);

        try {

            const res = await api.get(`/complaint/${id}`);

            setSelected(res.data);

        } catch (err) {

            toast.error(getError(err));

        } finally {

            setOpening(false);
        }
    };


    // Reload after action

    const handleSuccess = () => {

        setSelected(null);

        reload();
    };


    const descriptions = {
        CITIZEN: "Submit grievances and track their resolution.",
        STATE: "Assign and resolve complaints within your State.",
        AGENCY: "Manage assigned grievances and submit corrective actions.",
        CENTRAL: "Monitor grievances across States and Union Territories."
    };


    return (

        <div className="space-y-6">

            {/* Page Header */}

            <div className="bg-blue-600 text-white rounded-xl px-5 py-4">

                <h2 className="text-xl font-bold flex items-center gap-2">

                    <MessageSquareWarning size={22} />

                    Grievance Management

                </h2>

                <p className="text-sm text-blue-100 mt-1">
                    {descriptions[role]}
                </p>

            </div>


            {/* Citizen Complaint Form */}

            {role === "CITIZEN" && (

                <ComplaintForm onSuccess={reload} />

            )}


            {/* Summary Cards */}

            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">

                {statuses.map(status => (

                    <button
                        key={status}
                        onClick={() => setStatusFilter(
                            statusFilter === status
                                ? "ALL"
                                : status
                        )}
                        className={`bg-white border rounded-xl p-4 text-left shadow-sm
                            ${statusFilter === status
                                ? "ring-2 ring-blue-500"
                                : ""}`}
                    >

                        <p className="text-xs text-gray-500">
                            {formatText(status)}
                        </p>

                        <p className="text-2xl font-bold text-blue-800 mt-2">

                            {complaints.filter(
                                c => c.status === status
                            ).length}

                        </p>

                    </button>

                ))}

            </div>


            {/* Search and Filter */}

            <div className="bg-white border rounded-xl p-4 flex flex-col md:flex-row gap-3">

                <input
                    className={inputClass}
                    placeholder="Search complaint, scheme, project or location..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                />

                <select
                    className={`${inputClass} md:w-52`}
                    value={statusFilter}
                    onChange={e =>
                        setStatusFilter(e.target.value)
                    }
                >

                    <option value="ALL">All Statuses</option>

                    {statuses.map(status => (

                        <option
                            key={status}
                            value={status}
                        >
                            {formatText(status)}
                        </option>

                    ))}

                </select>

            </div>


            {loading && (

                <p className="text-center text-gray-500 p-6">
                    Loading complaints...
                </p>

            )}


            {error && (

                <p className="text-red-600">
                    Unable to load complaints.
                </p>

            )}


            {!loading && !error && (

                <>

                    <p className="text-sm text-gray-500">

                        Showing {filteredComplaints.length}
                        {" of "}
                        {complaints.length} complaints

                    </p>


                    {filteredComplaints.length === 0 && (

                        <div className="bg-white border rounded-xl p-8 text-center text-gray-500">
                            No complaints found.
                        </div>

                    )}


                    {/* Complaint Cards */}

                    <div className="grid xl:grid-cols-2 gap-4">

                        {filteredComplaints.map(complaint => (

                            <article
                                key={complaint.id}
                                className="bg-white border rounded-xl p-5 shadow-sm space-y-3"
                            >

                                <div className="flex justify-between items-start gap-3">

                                    <div>

                                        <p className="text-xs text-gray-500">
                                            Complaint #{complaint.id}
                                        </p>

                                        <h3 className="font-bold text-lg text-gray-800 break-words">
                                            {complaint.subject}
                                        </h3>

                                    </div>

                                    <StatusBadge
                                        status={complaint.status}
                                    />

                                </div>


                                <p className="text-sm text-blue-700 font-semibold">
                                    {complaint.schemeName}
                                </p>

                                <p className="text-sm text-gray-500">
                                    {formatText(complaint.category)}
                                </p>

                                <p className="text-sm text-gray-600 flex gap-1 items-center">

                                    <MapPin size={15} />

                                    {complaint.location},
                                    {" "}
                                    {complaint.stateName}

                                </p>

                                <p className="text-sm text-gray-600 line-clamp-3 break-words">
                                    {complaint.description}
                                </p>


                                <div className="text-sm space-y-1">

                                    <p>
                                        <b>Agency:</b>{" "}
                                        {complaint.agencyName || "Not assigned"}
                                    </p>

                                    <p>
                                        <b>Submitted:</b>{" "}
                                        {complaint.createdAt?.split("T")[0]}
                                    </p>

                                </div>


                                <div className="flex justify-between items-center border-t pt-3">

                                    {complaint.evidenceUrl ? (

                                        <span className="text-xs text-blue-600">
                                            Photo attached
                                        </span>

                                    ) : <span />}

                                    <button
                                        disabled={opening}
                                        onClick={() =>
                                            viewComplaint(complaint.id)
                                        }
                                        className="flex items-center gap-2 bg-blue-50 hover:bg-blue-100 text-blue-700 px-4 py-2 rounded-lg font-semibold disabled:opacity-50"
                                    >

                                        <Eye size={17} />

                                        View Details

                                    </button>

                                </div>

                            </article>

                        ))}

                    </div>

                </>

            )}


            {/* Complaint Details */}

            {selected && (

                <ComplaintDetails
                    key={selected.id}
                    complaint={selected}
                    role={role}
                    onClose={() => setSelected(null)}
                    onSuccess={handleSuccess}
                />

            )}

        </div>
    );
}


// Main Component

function Complaints() {

    const role = localStorage.getItem("loggedInRole");

    if (!["CENTRAL", "STATE", "AGENCY", "CITIZEN"]
        .includes(role)) {

        return (

            <div className="text-center p-8">

                <h2 className="text-xl font-bold text-blue-800">
                    Grievance Management
                </h2>

                <p className="text-gray-600 mt-2">
                    Please login to access complaints.
                </p>

            </div>

        );
    }

    return (
        <ComplaintManagement
            key={role}
            role={role}
        />
    );
}

export default Complaints;