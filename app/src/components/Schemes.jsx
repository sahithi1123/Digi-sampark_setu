import axios from "axios";
import { useEffect, useRef, useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { toast } from "react-toastify";

import {
    FileText,
    Plus,
    Search,
    MapPin,
    Landmark,
    LoaderCircle,
    Wallet,
    IndianRupee,
    AlertCircle,
    Pencil,
    Trash2,
    Sparkles,
    X
} from "lucide-react";

import { states, unionTerritories } from "../config/regions";

// Generate and display insights for one scheme at a time.
function SchemeAIInsights({ schemeId }) {
    const [insights, setInsights] = useState("");
    const [generating, setGenerating] = useState(false);
    const [error, setError] = useState("");
    const requestRef = useRef(null);

    useEffect(() => {
        return () => {
            requestRef.current?.abort();
            requestRef.current = null;
        };
    }, []);

    const generateInsights = async () => {
        if (requestRef.current) return;

        const controller = new AbortController();
        requestRef.current = controller;
        setGenerating(true);
        setError("");
        setInsights("");

        try {
            const res = await axios.post(
                `http://localhost:8082/api/ai/insights/${schemeId}`,
                null,
                {
                    withCredentials: true,
                    signal: controller.signal
                }
            );

            if (typeof res.data?.insights !== "string" ||
                !res.data.insights.trim()) {
                throw new Error("The AI returned an empty response.");
            }

            if (!controller.signal.aborted) {
                setInsights(res.data.insights);
            }
        } catch (err) {
            if (controller.signal.aborted || axios.isCancel(err)) return;

            const status = err.response?.status;
            const data = err.response?.data;
            const fallback = status === 401
                ? "Please log in again."
                : status === 403
                    ? "You do not have permission to view this scheme's insights."
                    : status === 502
                        ? "AI insights are temporarily unavailable. Please try again."
                        : "Unable to generate AI insights. Please try again.";

            const message = typeof data === "string" && data.trim()
                ? data
                : typeof data?.message === "string" && data.message.trim()
                    ? data.message
                    : !err.response && err.message === "The AI returned an empty response."
                        ? err.message
                        : fallback;

            setError(message);
        } finally {
            if (requestRef.current === controller) {
                requestRef.current = null;
                setGenerating(false);
            }
        }
    };

    return (
        <section className="mt-5 border-t border-gray-200 pt-4 space-y-3"
                 aria-busy={generating}>
            <div className="flex flex-wrap justify-end gap-2">
                <button
                    type="button"
                    onClick={generateInsights}
                    disabled={generating}
                    className="inline-flex items-center gap-2 bg-purple-50
                               text-purple-800 border border-purple-200
                               px-4 py-2 rounded-lg font-medium
                               hover:bg-purple-100 transition-all
                               disabled:opacity-60 disabled:cursor-not-allowed"
                >
                    {generating ? (
                        <>
                            <LoaderCircle size={17} className="animate-spin" />
                            Generating insights...
                        </>
                    ) : (
                        <>
                            <Sparkles size={17} />
                            {insights ? "Regenerate AI Insights" : "Generate AI Insights"}
                        </>
                    )}
                </button>
            </div>

            {error && (
                <div role="alert"
                     className="rounded-lg border border-red-200 bg-red-50
                                p-3 text-sm text-red-700">
                    {error}
                </div>
            )}

            <div aria-live="polite">
                {insights && (
                    <div className="bg-purple-50/60 border border-purple-200
                                    rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between gap-3">
                            <h4 className="flex items-center gap-2 font-semibold text-purple-900">
                                <Sparkles size={18} />
                                AI Budget Insights
                            </h4>
                            <button
                                type="button"
                                onClick={() => setInsights("")}
                                aria-label="Close AI insights"
                                className="text-gray-500 hover:text-gray-800"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <p className="text-sm leading-relaxed text-gray-700
                                      whitespace-pre-wrap break-words">
                            {insights}
                        </p>

                        <p className="text-xs text-purple-700">
                            AI-generated analysis. Verify against official scheme
                            records before making decisions.
                        </p>
                    </div>
                )}
            </div>
        </section>
    );
}

function Schemes() {

    const nav = useNavigate();

    const role = localStorage.getItem("loggedInRole");

    const [schemes, setSchemes] = useState([]);
    const [regions, setRegions] = useState([]);

    const [regionType, setRegionType] = useState("STATE");
    const [stateId, setStateId] = useState("");

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");

    const [loading, setLoading] = useState(false);
    const [loadingRegions, setLoadingRegions] = useState(false);

    const [error, setError] = useState("");
    const [regionError, setRegionError] = useState("");

    const [retry, setRetry] = useState(0);
    const [selectedScheme, setSelectedScheme] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const canDelete = selectedScheme !== null &&
        selectedScheme.releasedAmount === 0 &&
        selectedScheme.utilizedAmount === 0;

    // Delete selected scheme
    const deleteScheme = async () => {
        if (role !== "CENTRAL" || !canDelete || deleting) return;

        setDeleting(true);
        try {
            const res = await axios.delete(
                `http://localhost:8082/api/scheme/delete/${selectedScheme.id}`,
                { withCredentials: true }
            );
            setSchemes(prev => prev.filter(scheme => scheme.id !== selectedScheme.id));
            setSelectedScheme(null);
            toast.success(typeof res.data === "string" && res.data
                ? res.data : "Scheme deleted successfully");
        } catch (err) {
            const message = err.response?.data;
            toast.error(typeof message === "string" ? message :
                message?.message || (err.response?.status === 409
                    ? "Cannot delete this scheme because funds or dependent records exist."
                    : "Failed to delete scheme"));
        } finally {
            setDeleting(false);
        }
    };


    // Format region name

    const getRegionName = (name) => {

        if (!name) return "";

        const allRegions = [...states, ...unionTerritories];

        const region = allRegions.find(
            item => item.value.toLowerCase() === name.toLowerCase()
        );

        return region ? region.label : name;
    };


    // Format currency

    const formatAmount = (amount) => {

        return Number(amount || 0).toLocaleString("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        });

    };


    // Calculate percentage

    const getPercentage = (amount, total) => {

        if (!total || total <= 0) return 0;

        return Math.round((amount / total) * 100);

    };


    // Retrieve registered regions for Central users

    useEffect(() => {

        if (role !== "CENTRAL") return;

        const controller = new AbortController();

        const fetchRegions = async () => {

            setLoadingRegions(true);
            setRegionError("");
            setRegions([]);

            try {

                const res = await axios.get(
                    "http://localhost:8082/api/state/regions",
                    {
                        params: {
                            type: regionType
                        },
                        withCredentials: true,
                        signal: controller.signal
                    }
                );

                setRegions(res.data);

                // Select previously viewed region if available

                const previousState = localStorage.getItem("state");

                const selectedRegion = res.data.find(
                    region => region.name === previousState
                );

                if (selectedRegion) {

                    setStateId(String(selectedRegion.id));

                } else {

                    setStateId("");

                }

            } catch (err) {

                if (axios.isCancel(err)) return;

                console.error(err);

                setRegionError("Unable to load registered regions");

                toast.error("Failed to retrieve regions");

            } finally {

                if (!controller.signal.aborted) {
                    setLoadingRegions(false);
                }

            }

        };

        fetchRegions();

        return () => controller.abort();

    }, [regionType, role, retry]);


    // Retrieve schemes according to logged-in role

    useEffect(() => {

        if (role === "CENTRAL" && !stateId) {

            setSchemes([]);
            setLoading(false);
            return;

        }

        if (role === "AGENCY") return;

        const controller = new AbortController();

        const fetchSchemes = async () => {

            setLoading(true);
            setError("");
            setSchemes([]);

            try {

                const res = await axios.get(
                    "http://localhost:8082/api/scheme",
                    {
                        params: role === "CENTRAL"
                            ? { stateId: stateId }
                            : {},

                        withCredentials: true,
                        signal: controller.signal
                    }
                );

                setSchemes(res.data);

            } catch (err) {

                if (axios.isCancel(err)) return;

                console.error(err);

                const message = err.response?.data;

                setError(
                    typeof message === "string"
                        ? message
                        : message?.message || "Failed to retrieve schemes"
                );

            } finally {

                if (!controller.signal.aborted) {
                    setLoading(false);
                }

            }

        };

        fetchSchemes();

        return () => controller.abort();

    }, [stateId, role, retry]);


    // Change region type

    const changeRegionType = (type) => {

        if (regionType === type) return;

        setStateId("");
        setSchemes([]);
        setRegions([]);
        setError("");
        setLoadingRegions(true);

        setRegionType(type);

    };


    // Change selected region

    const changeRegion = (e) => {

        setStateId(e.target.value);
        setSchemes([]);
        setError("");

        const selectedRegion = regions.find(
            region => String(region.id) === e.target.value
        );

        if (selectedRegion) {

            localStorage.setItem("state", selectedRegion.name);

        } else {

            localStorage.removeItem("state");

        }

    };


    // Search and filter schemes

    const filteredSchemes = schemes.filter(scheme => {

        const searchText = search.trim().toLowerCase();

        const matchesSearch =
            (scheme.name || "").toLowerCase().includes(searchText) ||
            (scheme.description || "").toLowerCase().includes(searchText);

        const matchesStatus =
            statusFilter === "ALL" ||
            (scheme.status || "").toUpperCase() === statusFilter;

        return matchesSearch && matchesStatus;

    });


    // Status badge colors

    const getStatusColor = (status) => {

        switch ((status || "").toLowerCase()) {

            case "active":
                return "bg-green-100 text-green-700";

            case "completed":
                return "bg-blue-100 text-blue-700";

            case "pending":
                return "bg-yellow-100 text-yellow-700";

            case "inactive":
                return "bg-red-100 text-red-700";

            default:
                return "bg-gray-100 text-gray-700";

        }

    };


    const inputClass =
        "w-full border border-gray-300 rounded-lg px-4 py-2.5 " +
        "focus:outline-none focus:ring-2 focus:ring-blue-400";


    if (role === "AGENCY") return <Navigate to="/assignedschemes" replace />;

    return (

        <div className="w-full space-y-6">


            {/* Page Header */}

            <div className="bg-gradient-to-r from-blue-900
                            to-blue-600 rounded-xl p-6 text-white">

                <div className="flex flex-wrap items-center
                                justify-between gap-4">

                    <div className="flex items-center gap-4">

                        <div className="bg-white/20 p-3 rounded-xl">
                            <FileText size={30} />
                        </div>

                        <div>

                            <h2 className="text-2xl font-bold">
                                Government Schemes
                            </h2>

                            <p className="text-blue-100 text-sm mt-1">

                                {role === "CENTRAL"
                                    ? "View and manage government welfare schemes"
                                    : "Explore government welfare schemes in your region"}

                            </p>

                        </div>

                    </div>


                    {role === "CENTRAL" && (

                        <button
                            onClick={() => nav("/addscheme")}
                            className="flex items-center gap-2 bg-white
                                       text-blue-800 px-4 py-2.5 rounded-lg
                                       font-semibold hover:bg-blue-50
                                       transition-all"
                        >

                            <Plus size={20} />

                            Add Scheme

                        </button>

                    )}

                </div>

            </div>



            {/* Region Selection - Central Only */}

            {role === "CENTRAL" && (

                <div className="bg-white border border-gray-200
                                rounded-xl shadow-sm p-5">

                    <h3 className="font-semibold text-gray-800 mb-4">
                        Select Region
                    </h3>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

                        <div>

                            <label className="block text-sm font-medium
                                              text-gray-700 mb-2">

                                Region Type

                            </label>

                            <div className="grid grid-cols-2 gap-3">

                                <button
                                    onClick={() => changeRegionType("STATE")}
                                    className={`flex items-center justify-center
                                        gap-2 border rounded-lg py-2.5
                                        transition-all ${
                                            regionType === "STATE"
                                                ? "bg-blue-50 border-blue-600 text-blue-700"
                                                : "border-gray-300 text-gray-600 hover:bg-gray-50"
                                        }`}
                                >

                                    <MapPin size={18} />

                                    State

                                </button>

                                <button
                                    onClick={() => changeRegionType("UT")}
                                    className={`flex items-center justify-center
                                        gap-2 border rounded-lg py-2.5
                                        transition-all ${
                                            regionType === "UT"
                                                ? "bg-blue-50 border-blue-600 text-blue-700"
                                                : "border-gray-300 text-gray-600 hover:bg-gray-50"
                                        }`}
                                >

                                    <Landmark size={18} />

                                    Union Territory

                                </button>

                            </div>

                        </div>


                        <div>

                            <label className="block text-sm font-medium
                                              text-gray-700 mb-2">

                                Select {
                                    regionType === "STATE"
                                        ? "State"
                                        : "Union Territory"
                                }

                            </label>

                            <select
                                value={stateId}
                                onChange={changeRegion}
                                disabled={loadingRegions || regions.length === 0}
                                className={`${inputClass} bg-white
                                            disabled:bg-gray-100`}
                            >

                                <option value="">

                                    {loadingRegions
                                        ? "Loading regions..."
                                        : regionError
                                            ? "Failed to load regions"
                                            : regions.length === 0
                                                ? "No registered regions"
                                                : "Select a region"}

                                </option>

                                {regions.map(region => (

                                    <option
                                        key={region.id}
                                        value={region.id}
                                    >

                                        {getRegionName(region.name)}

                                    </option>

                                ))}

                            </select>

                        </div>

                    </div>

                    {regionError && (

                        <div className="mt-3 flex items-center gap-3">

                            <p className="text-sm text-red-600">
                                {regionError}
                            </p>

                            <button
                                onClick={() => setRetry(prev => prev + 1)}
                                className="text-sm text-blue-700 font-medium"
                            >
                                Retry
                            </button>

                        </div>

                    )}

                </div>

            )}



            {/* Search and Status Filter */}

            {role !== "AGENCY" && (

                <div className="bg-white border border-gray-200
                                rounded-xl p-4 shadow-sm">

                    <div className="flex flex-col md:flex-row gap-4">

                        <div className="relative flex-1">

                            <Search
                                size={20}
                                className="absolute left-3 top-3 text-gray-400"
                            />

                            <input
                                type="text"
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                                placeholder="Search schemes by name or description..."
                                className={`${inputClass} pl-10`}
                            />

                        </div>

                        {role !== "CITIZEN" && (

                            <select
                                value={statusFilter}
                                onChange={e => setStatusFilter(e.target.value)}
                                className={`${inputClass} md:w-44 bg-white`}
                            >

                                <option value="ALL">All Status</option>
                                <option value="ACTIVE">Active</option>
                                <option value="COMPLETED">Completed</option>
                                <option value="PENDING">Pending</option>
                                <option value="INACTIVE">Inactive</option>

                            </select>

                        )}

                    </div>

                </div>

            )}



            {/* Loading */}

            {loading ? (

                <div className="flex flex-col items-center
                                justify-center py-20">

                    <LoaderCircle
                        size={40}
                        className="animate-spin text-blue-600"
                    />

                    <p className="text-gray-500 mt-4">
                        Loading schemes...
                    </p>

                </div>

            ) : error ? (


                /* Error State */

                <div className="bg-red-50 border border-red-200
                                rounded-xl p-8 text-center">

                    <AlertCircle
                        size={36}
                        className="mx-auto text-red-500 mb-3"
                    />

                    <h3 className="font-semibold text-red-700">
                        Unable to retrieve schemes
                    </h3>

                    <p className="text-red-600 text-sm mt-2">
                        {error}
                    </p>

                    <button
                        onClick={() => setRetry(prev => prev + 1)}
                        className="mt-4 bg-red-600 text-white
                                   px-5 py-2 rounded-lg hover:bg-red-700"
                    >

                        Try Again

                    </button>

                </div>

            ) : role === "AGENCY" ? (


                /* Agency Placeholder */

                <div className="bg-white border border-gray-200
                                rounded-xl p-12 text-center">

                    <FileText
                        size={48}
                        className="mx-auto text-gray-400 mb-4"
                    />

                    <h3 className="text-lg font-semibold text-gray-700">
                        Assigned Schemes
                    </h3>

                    <p className="text-gray-500 mt-2">
                        Assigned schemes will appear here after the
                        allocation functionality is implemented.
                    </p>

                </div>

            ) : role === "CENTRAL" && !stateId ? (


                /* No Region Selected */

                <div className="bg-white border border-gray-200
                                rounded-xl p-12 text-center">

                    <MapPin
                        size={48}
                        className="mx-auto text-blue-300 mb-4"
                    />

                    <h3 className="text-lg font-semibold text-gray-700">
                        Select a Region
                    </h3>

                    <p className="text-gray-500 mt-2">
                        Choose a registered State or Union Territory
                        to view its schemes.
                    </p>

                </div>

            ) : filteredSchemes.length === 0 ? (


                /* No Schemes Found */

                <div className="bg-white border border-gray-200
                                rounded-xl p-12 text-center">

                    <FileText
                        size={48}
                        className="mx-auto text-gray-300 mb-4"
                    />

                    <h3 className="text-lg font-semibold text-gray-700">
                        No Schemes Found
                    </h3>

                    <p className="text-gray-500 mt-2">

                        {search || statusFilter !== "ALL"
                            ? "Try changing your search or filter."
                            : "No schemes are currently available for this region."}

                    </p>

                </div>

            ) : (


                /* Scheme Cards */

                <div>

                    <p className="text-sm text-gray-500 mb-4">

                        Showing {filteredSchemes.length} of {schemes.length} schemes

                    </p>

                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">

                        {filteredSchemes.map(scheme => {

                            const releasePercentage = getPercentage(
                                scheme.releasedAmount,
                                scheme.budget
                            );

                            const utilizationPercentage = getPercentage(
                                scheme.utilizedAmount,
                                scheme.releasedAmount
                            );

                            return (

                                <div
                                    key={scheme.id}
                                    className="bg-white border border-gray-200
                                               rounded-xl shadow-sm p-5
                                               hover:shadow-md transition-all"
                                >


                                    {/* Scheme Header */}

                                    <div className="flex items-start gap-3">

                                        <div className="bg-blue-100 text-blue-700
                                                        rounded-lg p-3">

                                            <FileText size={24} />

                                        </div>

                                        <div className="flex-1 min-w-0">

                                            <h3 className="text-lg font-bold
                                                           text-gray-800 break-words">

                                                {scheme.name}

                                            </h3>

                                            <p className="flex items-center
                                                          gap-1 text-sm
                                                          text-gray-500 mt-1">

                                                <MapPin size={14} />

                                                {getRegionName(scheme.stateName)}

                                            </p>

                                        </div>

                                        <span className={`px-3 py-1 rounded-full
                                            text-xs font-semibold
                                            ${getStatusColor(scheme.status)}`}>

                                            {scheme.status}

                                        </span>

                                    </div>


                                    {/* Description */}

                                    <p className="text-sm text-gray-600
                                                  leading-relaxed my-4
                                                  break-words">

                                        {scheme.description}

                                    </p>


                                    {/* Financial Details */}

                                    <div className="grid grid-cols-2 gap-3">

                                        <div className="bg-blue-50 rounded-lg p-3">

                                            <p className="flex items-center gap-1
                                                          text-xs text-blue-700">

                                                <Wallet size={14} />

                                                Total Budget

                                            </p>

                                            <p className="font-bold text-blue-900
                                                          mt-2 break-words">

                                                {formatAmount(scheme.budget)}

                                            </p>

                                        </div>


                                        <div className="bg-green-50 rounded-lg p-3">

                                            <p className="flex items-center gap-1
                                                          text-xs text-green-700">

                                                <IndianRupee size={14} />

                                                Funds Released

                                            </p>

                                            <p className="font-bold text-green-800
                                                          mt-2 break-words">

                                                {formatAmount(scheme.releasedAmount)}

                                            </p>

                                        </div>


                                        <div className="bg-purple-50 rounded-lg p-3">

                                            <p className="text-xs text-purple-700">
                                                Funds Utilized
                                            </p>

                                            <p className="font-bold text-purple-800
                                                          mt-2 break-words">

                                                {formatAmount(scheme.utilizedAmount)}

                                            </p>

                                        </div>


                                        <div className="bg-orange-50 rounded-lg p-3">

                                            <p className="text-xs text-orange-700">
                                                Remaining to Release
                                            </p>

                                            <p className="font-bold text-orange-800
                                                          mt-2 break-words">

                                                {formatAmount(
                                                    scheme.budget -
                                                    scheme.releasedAmount
                                                )}

                                            </p>

                                        </div>

                                    </div>


                                    {/* Fund Release Progress */}

                                    <div className="mt-5">

                                        <div className="flex justify-between
                                                        text-xs text-gray-600 mb-2">

                                            <span>Fund Release Progress</span>

                                            <span>{releasePercentage}%</span>

                                        </div>

                                        <div className="w-full bg-gray-200
                                                        rounded-full h-2">

                                            <div
                                                className="bg-blue-600 h-2
                                                           rounded-full transition-all"
                                                style={{
                                                    width: `${Math.max(
                                                        0,
                                                        Math.min(releasePercentage, 100)
                                                    )}%`
                                                }}
                                            />

                                        </div>

                                    </div>


                                    {/* Fund Utilization Progress */}

                                    <div className="mt-4">

                                        <div className="flex justify-between
                                                        text-xs text-gray-600 mb-2">

                                            <span>Released Fund Utilization</span>

                                            <span>{utilizationPercentage}%</span>

                                        </div>

                                        <div className="w-full bg-gray-200
                                                        rounded-full h-2">

                                            <div
                                                className="bg-green-500 h-2
                                                           rounded-full transition-all"
                                                style={{
                                                    width: `${Math.max(
                                                        0,
                                                        Math.min(utilizationPercentage, 100)
                                                    )}%`
                                                }}
                                            />

                                        </div>

                                    </div>
                                    
                                    {/* AI Budget Insights - Central and State only */}
                                    {(role === "CENTRAL" || role === "STATE") && (
                                        <SchemeAIInsights schemeId={scheme.id} />
                                    )}

                                    {role === "STATE" && (scheme.status || "").toUpperCase() === "ACTIVE" && (
                                        <div className="flex justify-end border-t border-gray-200 mt-5 pt-4">
                                            <button onClick={() => nav("/allocatescheme", { state: { schemeId: scheme.id } })}
                                                className="flex items-center gap-2 bg-blue-700 text-white px-4 py-2 rounded-lg hover:bg-blue-800">
                                                <Plus size={17} /> Allocate Scheme
                                            </button>
                                        </div>
                                    )}

                                    {/* Central Actions */}
                                    {role === "CENTRAL" && (
                                        <div className="flex flex-wrap justify-end gap-3 border-t border-gray-200 mt-5 pt-4">
                                            <button
                                                onClick={() => nav(`/editscheme/${scheme.id}`, { state: { scheme } })}
                                                className="flex items-center gap-2 bg-blue-50 text-blue-700 border border-blue-200 px-4 py-2 rounded-lg hover:bg-blue-100 transition-all"
                                            >
                                                <Pencil size={17} />
                                                Edit Scheme
                                            </button>
                                            <button
                                                onClick={() => setSelectedScheme(scheme)}
                                                className="flex items-center gap-2 bg-red-50 text-red-700 border border-red-200 px-4 py-2 rounded-lg hover:bg-red-100 transition-all"
                                            >
                                                <Trash2 size={17} />
                                                Delete
                                            </button>
                                        </div>
                                    )}

                                </div>

                            );

                        })}

                    </div>

                </div>

            )}

            {/* Delete Confirmation Modal */}
            {role === "CENTRAL" && selectedScheme && (
                <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
                    <div role="dialog" aria-modal="true" aria-labelledby="delete-title"
                         className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
                        <div className="flex justify-between items-start">
                            <div className="bg-red-100 text-red-600 rounded-full p-3">
                                <Trash2 size={26} />
                            </div>
                            <button onClick={() => setSelectedScheme(null)} disabled={deleting}
                                    aria-label="Close dialog" className="text-gray-400 hover:text-gray-700">
                                <X size={22} />
                            </button>
                        </div>
                        <h2 id="delete-title" className="text-xl font-bold text-gray-800 mt-4">
                            Delete Scheme?
                        </h2>
                        <p className="font-semibold text-gray-700 mt-3">{selectedScheme.name}</p>
                        {!canDelete ? (
                            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mt-4">
                                <p className="text-sm text-red-700">
                                    This scheme cannot be deleted because its released and utilized amounts must both be zero.
                                </p>
                                <p className="text-sm text-red-700 mt-2">
                                    You can change its status to Inactive using Edit Scheme instead.
                                </p>
                            </div>
                        ) : (
                            <p className="text-sm text-gray-600 mt-3">
                                Are you sure you want to permanently delete this scheme? This action cannot be undone.
                            </p>
                        )}
                        <div className="flex justify-end gap-3 mt-6">
                            <button onClick={() => setSelectedScheme(null)} disabled={deleting}
                                    className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100">
                                {canDelete ? "Cancel" : "Close"}
                            </button>
                            {canDelete && (
                                <button onClick={deleteScheme} disabled={deleting}
                                        className="flex items-center gap-2 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 disabled:opacity-60">
                                    {deleting ? (
                                        <><LoaderCircle size={18} className="animate-spin" /> Deleting...</>
                                    ) : (
                                        <><Trash2 size={18} /> Delete Scheme</>
                                    )}
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

        </div>

    );

}

export default Schemes;
