
import axios from "axios";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import {
    Pencil,
    Save,
    ArrowLeft,
    LoaderCircle,
    MapPin
} from "lucide-react";

function EditScheme() {

    const nav = useNavigate();
    const location = useLocation();

    const scheme = location.state?.scheme;

    const [form, setForm] = useState({
        name: scheme?.name || "",
        description: scheme?.description || "",
        budget: scheme?.budget ?? "",
        releasedAmount: scheme?.releasedAmount ?? "",
        status: scheme?.status === "Ongoing"
            ? "Active"
            : scheme?.status || "Active"
    });

    const [loading, setLoading] = useState(false);


    // Handle input changes

    const change = (e) => {

        setForm({
            ...form,
            [e.target.name]: e.target.value
        });

    };


    // Update scheme

    const submit = async (e) => {

        e.preventDefault();

        const budget = Number(form.budget);
        const releasedAmount = Number(form.releasedAmount);

        if (!form.name.trim()) {

            toast.error("Scheme name is required");
            return;

        }

        if (!form.description.trim()) {

            toast.error("Description is required");
            return;

        }

        if (
            form.budget === "" ||
            !Number.isFinite(budget) ||
            budget <= 0
        ) {

            toast.error("Enter a valid budget");
            return;

        }

        if (
            form.releasedAmount === "" ||
            !Number.isFinite(releasedAmount) ||
            releasedAmount < 0
        ) {

            toast.error("Enter a valid released amount");
            return;

        }

        if (releasedAmount > budget) {

            toast.error(
                "Released amount cannot exceed total budget"
            );

            return;

        }

        if (releasedAmount < scheme.releasedAmount) {

            toast.error(
                "Previously released funds cannot be reduced"
            );

            return;

        }

        if (releasedAmount < scheme.utilizedAmount) {

            toast.error(
                "Released amount cannot be less than utilized amount"
            );

            return;

        }

        setLoading(true);

        try {

            const res = await axios.put(
                `http://localhost:8082/api/scheme/update/${scheme.id}`,
                {
                    name: form.name.trim(),
                    description: form.description.trim(),
                    budget: budget,
                    releasedAmount: releasedAmount,
                    status: form.status
                },
                {
                    withCredentials: true
                }
            );

            toast.success(
                res.data || "Scheme updated successfully"
            );

            nav("/schemes");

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


    // Format currency

    const formatAmount = (amount) => {

        return Number(amount || 0).toLocaleString("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        });

    };


    const inputClass =
        "w-full border border-gray-300 rounded-lg px-4 py-2.5 " +
        "focus:outline-none focus:ring-2 focus:ring-blue-400";


    // Handle direct navigation without scheme data

    if (!scheme) {

        return (

            <div className="bg-white rounded-xl border p-10 text-center">

                <h2 className="text-xl font-bold text-gray-800">
                    No Scheme Selected
                </h2>

                <p className="text-gray-500 mt-2">
                    Please select a scheme from the Schemes page.
                </p>

                <button
                    onClick={() => nav("/schemes")}
                    className="mt-5 bg-blue-700 text-white
                               px-5 py-2 rounded-lg"
                >
                    View Schemes
                </button>

            </div>

        );

    }


    return (

        <div className="w-full flex justify-center py-4">

            <div className="w-full max-w-3xl bg-white
                            rounded-xl border border-gray-200
                            shadow-sm overflow-hidden">


                {/* Header */}

                <div className="bg-gradient-to-r from-blue-900
                                to-blue-600 p-6 text-white">

                    <div className="flex items-center gap-4">

                        <div className="bg-white/20 p-3 rounded-xl">
                            <Pencil size={28} />
                        </div>

                        <div>

                            <h2 className="text-2xl font-bold">
                                Edit Scheme
                            </h2>

                            <p className="text-sm text-blue-100 mt-1">
                                Update existing government scheme details
                            </p>

                        </div>

                    </div>

                </div>


                <form onSubmit={submit} className="p-6 space-y-5">


                    {/* Region - Read Only */}

                    <div className="bg-blue-50 border border-blue-100
                                    rounded-lg p-4 flex items-center gap-3">

                        <MapPin size={22} className="text-blue-700" />

                        <div>

                            <p className="text-xs text-blue-600">
                                Assigned Region
                            </p>

                            <p className="font-semibold text-blue-900">
                                {scheme.stateName}
                            </p>

                        </div>

                    </div>


                    {/* Scheme Name */}

                    <div>

                        <label className="block text-sm font-medium
                                          text-gray-700 mb-2">

                            Scheme Name

                        </label>

                        <input
                            type="text"
                            name="name"
                            value={form.name}
                            onChange={change}
                            className={inputClass}
                            required
                        />

                    </div>


                    {/* Description */}

                    <div>

                        <label className="block text-sm font-medium
                                          text-gray-700 mb-2">

                            Description

                        </label>

                        <textarea
                            name="description"
                            value={form.description}
                            onChange={change}
                            rows={4}
                            className={inputClass}
                            required
                        />

                    </div>


                    {/* Financial Details */}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">


                        <div>

                            <label className="block text-sm font-medium
                                              text-gray-700 mb-2">

                                Total Budget (₹)

                            </label>

                            <input
                                type="number"
                                name="budget"
                                value={form.budget}
                                onChange={change}
                                min="0.01"
                                step="0.01"
                                className={inputClass}
                                required
                            />

                        </div>


                        <div>

                            <label className="block text-sm font-medium
                                              text-gray-700 mb-2">

                                Released Amount (₹)

                            </label>

                            <input
                                type="number"
                                name="releasedAmount"
                                value={form.releasedAmount}
                                onChange={change}
                                min={scheme.releasedAmount}
                                step="0.01"
                                className={inputClass}
                                required
                            />

                            <p className="text-xs text-gray-500 mt-1">

                                Previously released:
                                {" "}
                                {formatAmount(scheme.releasedAmount)}

                            </p>

                        </div>


                        {/* Utilized Amount - Read Only */}

                        <div>

                            <label className="block text-sm font-medium
                                              text-gray-700 mb-2">

                                Utilized Amount

                            </label>

                            <input
                                type="text"
                                value={formatAmount(scheme.utilizedAmount)}
                                readOnly
                                className={`${inputClass} bg-gray-100
                                            cursor-not-allowed`}
                            />

                        </div>


                        {/* Remaining Amount */}

                        <div>

                            <label className="block text-sm font-medium
                                              text-gray-700 mb-2">

                                Remaining to Release

                            </label>

                            <input
                                type="text"
                                value={formatAmount(
                                    Number(form.budget) -
                                    Number(form.releasedAmount)
                                )}
                                readOnly
                                className={`${inputClass} bg-gray-100
                                            cursor-not-allowed`}
                            />

                        </div>

                    </div>


                    {/* Status */}

                    <div>

                        <label className="block text-sm font-medium
                                          text-gray-700 mb-2">

                            Scheme Status

                        </label>

                        <select
                            name="status"
                            value={form.status}
                            onChange={change}
                            className={`${inputClass} bg-white`}
                            required
                        >

                            <option value="Active">Active</option>
                            <option value="Inactive">Inactive</option>
                            <option value="Pending">Pending</option>
                            <option value="Completed">Completed</option>

                        </select>

                        {scheme.status === "Ongoing" && (

                            <p className="text-xs text-orange-600 mt-2">
                                The existing Ongoing status has been
                                mapped to Active. Verify before saving.
                            </p>

                        )}

                    </div>


                    {/* Action Buttons */}

                    <div className="flex flex-wrap justify-end gap-3
                                    border-t pt-5">

                        <button
                            type="button"
                            onClick={() => nav("/schemes")}
                            disabled={loading}
                            className="flex items-center gap-2 border
                                       border-gray-300 text-gray-700
                                       px-5 py-2.5 rounded-lg
                                       hover:bg-gray-100"
                        >

                            <ArrowLeft size={18} />

                            Cancel

                        </button>


                        <button
                            type="submit"
                            disabled={loading}
                            className="flex items-center gap-2 bg-blue-700
                                       text-white px-5 py-2.5 rounded-lg
                                       hover:bg-blue-800
                                       disabled:opacity-60"
                        >

                            {loading ? (

                                <>
                                    <LoaderCircle
                                        size={18}
                                        className="animate-spin"
                                    />

                                    Updating...
                                </>

                            ) : (

                                <>
                                    <Save size={18} />

                                    Save Changes
                                </>

                            )}

                        </button>

                    </div>

                </form>

            </div>

        </div>

    );

}

export default EditScheme;
