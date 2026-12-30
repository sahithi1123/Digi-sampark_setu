
import axios from "axios";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import {
    FilePlus,
    MapPin,
    Landmark,
    IndianRupee,
    LoaderCircle,
    PlusCircle
} from "lucide-react";

import { states, unionTerritories } from "../config/regions";

function AddScheme() {

    const nav = useNavigate();

    const [form, setform] = useState({
        regionType: "STATE",
        stateId: "",
        name: "",
        description: "",
        budget: "",
        releasedAmount: ""
    });

    const [regions, setRegions] = useState([]);
    const [loadingRegions, setLoadingRegions] = useState(true);
    const [loading, setLoading] = useState(false);
    const [regionError, setRegionError] = useState(false);

    // Retrieve registered States or Union Territories

    useEffect(() => {

        const controller = new AbortController();

        const fetchRegions = async () => {

            setLoadingRegions(true);
            setRegionError(false);
            setRegions([]);

            try {

                const res = await axios.get(
                    "http://localhost:8082/api/state/regions",
                    {
                        params: {
                            type: form.regionType
                        },
                        withCredentials: true,
                        signal: controller.signal
                    }
                );

                setRegions(res.data);

            } catch (err) {

    if (err.response?.status === 409) {

        toast.error(
            "A scheme with this name already exists in the selected region"
        );

    } else {

        const message = err.response?.data;

        toast.error(
            typeof message === "string"
                ? message
                : message?.message || "Something went wrong"
        );

    }

}
        };

        fetchRegions();

        return () => controller.abort();

    }, [form.regionType]);


    // Handle input changes

    const change = (e) => {

        setform(prev => ({
            ...prev,
            [e.target.name]: e.target.value
        }));

    };


    // Handle State or UT selection

    const changeRegion = (type) => {

        if (form.regionType === type) return;

        setRegions([]);
        setLoadingRegions(true);

        setform(prev => ({
            ...prev,
            regionType: type,
            stateId: ""
        }));

    };


    // Display readable region names

    const getRegionName = (name) => {

        const allRegions = [...states, ...unionTerritories];

        const region = allRegions.find(
            item => item.value.toLowerCase() === name.toLowerCase()
        );

        return region ? region.label : name;

    };


    // Calculate remaining funds

    const remainingAmount =
        Number(form.budget) - Number(form.releasedAmount);


    // Submit scheme

    const submit = async (e) => {

        e.preventDefault();

        const budget = Number(form.budget);
        const releasedAmount = Number(form.releasedAmount);

        if (!form.stateId) {
            toast.error("Please select a State or Union Territory");
            return;
        }

        if (!form.name.trim()) {
            toast.error("Please enter scheme name");
            return;
        }

        if (!form.description.trim()) {
            toast.error("Please enter scheme description");
            return;
        }

        if (!Number.isFinite(budget) || budget <= 0) {
            toast.error("Budget must be greater than zero");
            return;
        }

        if (
            form.releasedAmount === "" ||
            !Number.isFinite(releasedAmount) ||
            releasedAmount < 0
        ) {
            toast.error("Please enter a valid released amount");
            return;
        }

        if (releasedAmount > budget) {
            toast.error("Released amount cannot exceed total budget");
            return;
        }

        setLoading(true);

        try {

            const res = await axios.post(
                `http://localhost:8082/api/scheme/add/${form.stateId}`,
                {
                    name: form.name.trim(),
                    description: form.description.trim(),
                    budget: budget,
                    releasedAmount: releasedAmount
                },
                {
                    withCredentials: true
                }
            );

            toast.success(res.data || "Scheme added successfully");

            // Retain compatibility with existing Schemes.jsx

            const selectedRegion = regions.find(
                region => String(region.id) === String(form.stateId)
            );

            if (selectedRegion) {
                localStorage.setItem("state", selectedRegion.name);
            }

            nav("/schemes");

        } catch (err) {

            console.log(err);

            const message = err.response?.data;

            toast.error(
                typeof message === "string"
                    ? message
                    : message?.message || "Failed to add scheme"
            );

        } finally {

            setLoading(false);

        }

    };


    const inputClass =
        "w-full border border-gray-300 rounded-lg px-4 py-2.5 " +
        "focus:outline-none focus:ring-2 focus:ring-blue-400 " +
        "focus:border-blue-500 transition-all";


    const labelClass =
        "block text-sm font-semibold text-gray-700 mb-2";


    return (

        <div className="w-full flex justify-center py-6 px-2">

            <div className="w-full max-w-2xl bg-white rounded-2xl
                            shadow-md border border-gray-200 overflow-hidden">

                {/* Header */}

                <div className="bg-gradient-to-r from-blue-900
                                to-blue-600 px-6 py-5 text-white">

                    <div className="flex items-center gap-4">

                        <div className="bg-white/20 rounded-xl p-3">
                            <FilePlus size={28} />
                        </div>

                        <div>

                            <h2 className="text-2xl font-bold">
                                Add New Scheme
                            </h2>

                            <p className="text-sm text-blue-100 mt-1">
                                Create a government scheme for a State
                                or Union Territory
                            </p>

                        </div>

                    </div>

                </div>


                {/* Form */}

                <form onSubmit={submit} className="p-6 space-y-5">

                    {/* Region Type */}

                    <div>

                        <label className={labelClass}>
                            Region Type
                        </label>

                        <div className="grid grid-cols-2 gap-3">

                            <button
                                type="button"
                                disabled={loading}
                                onClick={() => changeRegion("STATE")}
                                className={`flex items-center justify-center
                                    gap-2 border rounded-lg py-3
                                    font-medium transition-all
                                    ${
                                        form.regionType === "STATE"
                                            ? "bg-blue-50 border-blue-600 text-blue-700"
                                            : "border-gray-300 text-gray-600 hover:bg-gray-50"
                                    }`}
                            >

                                <MapPin size={18} />

                                State

                            </button>

                            <button
                                type="button"
                                disabled={loading}
                                onClick={() => changeRegion("UT")}
                                className={`flex items-center justify-center
                                    gap-2 border rounded-lg py-3
                                    font-medium transition-all
                                    ${
                                        form.regionType === "UT"
                                            ? "bg-blue-50 border-blue-600 text-blue-700"
                                            : "border-gray-300 text-gray-600 hover:bg-gray-50"
                                    }`}
                            >

                                <Landmark size={18} />

                                Union Territory

                            </button>

                        </div>

                    </div>


                    {/* Registered Regions */}

                    <div>

                        <label className={labelClass} htmlFor="stateId">

                            Select {
                                form.regionType === "STATE"
                                    ? "State"
                                    : "Union Territory"
                            }

                            <span className="text-red-500"> *</span>

                        </label>

                        <select
                            id="stateId"
                            name="stateId"
                            value={form.stateId}
                            onChange={change}
                            disabled={
                                loading ||
                                loadingRegions ||
                                regions.length === 0
                            }
                            required
                            className={`${inputClass} bg-white
                                disabled:bg-gray-100
                                disabled:cursor-not-allowed`}
                        >

                            <option value="">

                                {
                                    loadingRegions
                                        ? "Loading registered regions..."
                                        : regionError
                                            ? "Unable to load regions"
                                            : regions.length === 0
                                                ? "No registered regions found"
                                                : "Select a registered region"
                                }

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

                        {!loadingRegions &&
                            !regionError &&
                            regions.length === 0 && (

                            <p className="text-sm text-amber-600 mt-2">
                                Please register a State or Union Territory
                                before adding a scheme.
                            </p>

                        )}

                    </div>


                    <hr className="border-gray-200" />


                    {/* Scheme Name */}

                    <div>

                        <label className={labelClass} htmlFor="name">
                            Scheme Name
                            <span className="text-red-500"> *</span>
                        </label>

                        <input
                            id="name"
                            type="text"
                            name="name"
                            value={form.name}
                            onChange={change}
                            placeholder="Enter scheme name"
                            required
                            disabled={loading}
                            className={inputClass}
                        />

                    </div>


                    {/* Description */}

                    <div>

                        <label className={labelClass} htmlFor="description">
                            Scheme Description
                            <span className="text-red-500"> *</span>
                        </label>

                        <textarea
                            id="description"
                            name="description"
                            value={form.description}
                            onChange={change}
                            placeholder="Enter scheme description and objectives"
                            rows={4}
                            required
                            disabled={loading}
                            className={`${inputClass} resize-y`}
                        />

                    </div>


                    {/* Budget Details */}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                        <div>

                            <label className={labelClass} htmlFor="budget">
                                Total Budget (₹)
                                <span className="text-red-500"> *</span>
                            </label>

                            <div className="relative">

                                <IndianRupee
                                    size={17}
                                    className="absolute left-3 top-3
                                               text-gray-400"
                                />

                                <input
                                    id="budget"
                                    type="number"
                                    name="budget"
                                    value={form.budget}
                                    onChange={change}
                                    placeholder="Enter total budget"
                                    min="0.01"
                                    step="0.01"
                                    required
                                    disabled={loading}
                                    className={`${inputClass} pl-10`}
                                />

                            </div>

                        </div>


                        <div>

                            <label className={labelClass} htmlFor="releasedAmount">
                                Released Amount (₹)
                                <span className="text-red-500"> *</span>
                            </label>

                            <div className="relative">

                                <IndianRupee
                                    size={17}
                                    className="absolute left-3 top-3
                                               text-gray-400"
                                />

                                <input
                                    id="releasedAmount"
                                    type="number"
                                    name="releasedAmount"
                                    value={form.releasedAmount}
                                    onChange={change}
                                    placeholder="Enter released amount"
                                    min="0"
                                    step="0.01"
                                    required
                                    disabled={loading}
                                    className={`${inputClass} pl-10`}
                                />

                            </div>

                        </div>

                    </div>


                    {/* Budget Validation */}

                    {remainingAmount < 0 && (

                        <p className="text-sm text-red-600">
                            Released amount cannot exceed total budget.
                        </p>

                    )}


                    {/* Budget Summary */}

                    {Number(form.budget) > 0 &&
                        remainingAmount >= 0 && (

                        <div className="bg-blue-50 border border-blue-100
                                        rounded-xl p-4">

                            <p className="text-sm text-blue-700">
                                Remaining Amount to Release
                            </p>

                            <p className="text-2xl font-bold text-blue-900 mt-1">

                                ₹{remainingAmount.toLocaleString("en-IN", {
                                    maximumFractionDigits: 2
                                })}

                            </p>

                        </div>

                    )}


                    {/* Default Values */}

                    <div className="flex flex-wrap items-center
                                    justify-between gap-3 bg-gray-50
                                    rounded-lg p-4">

                        <div>

                            <p className="text-xs text-gray-500">
                                Initial Utilized Amount
                            </p>

                            <p className="font-semibold text-gray-800">
                                ₹0
                            </p>

                        </div>

                        <div>

                            <p className="text-xs text-gray-500 mb-1">
                                Initial Status
                            </p>

                            <span className="bg-green-100 text-green-700
                                             px-3 py-1 rounded-full
                                             text-xs font-semibold">

                                Active

                            </span>

                        </div>

                    </div>


                    {/* Submit Button */}

                    <button
                        type="submit"
                        disabled={
                            loading ||
                            loadingRegions ||
                            regions.length === 0 ||
                            remainingAmount < 0
                        }
                        className="w-full flex items-center justify-center
                                   gap-2 bg-blue-700 hover:bg-blue-800
                                   text-white font-semibold py-3
                                   rounded-lg transition-all
                                   disabled:opacity-50
                                   disabled:cursor-not-allowed"
                    >

                        {loading ? (

                            <>
                                <LoaderCircle
                                    size={20}
                                    className="animate-spin"
                                />

                                Adding Scheme...
                            </>

                        ) : (

                            <>
                                <PlusCircle size={20} />

                                Add Scheme
                            </>

                        )}

                    </button>

                    <p className="text-xs text-gray-500 text-center">
                        The scheme will be assigned to the selected
                        State or Union Territory.
                    </p>

                </form>

            </div>

        </div>

    );

}

export default AddScheme;
