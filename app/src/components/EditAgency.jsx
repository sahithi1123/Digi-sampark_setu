import { useState } from "react";
import axios from "axios";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import {
    Pencil,
    ArrowLeft,
    Save,
    LoaderCircle,
    MapPin,
    AlertCircle
} from "lucide-react";

function EditAgency() {

    const nav = useNavigate();
    const location = useLocation();

    const agency = location.state?.agency;

    const [loading, setLoading] = useState(false);

    const [form, setForm] = useState({

        agencyName: agency?.agencyName || "",
        agencyType: agency?.agencyType || "",
        contactPerson: agency?.contactPerson || "",
        designation: agency?.designation || "",
        email: agency?.email || "",
        phone: agency?.phone || "",
        address: agency?.address || ""

    });

    const change = (e) => {

        setForm(prev => ({
            ...prev,
            [e.target.name]: e.target.value
        }));

    };

    const submit = async (e) => {

        e.preventDefault();

        if (loading || !agency) return;

        // Required fields validation

        if (
            !form.agencyName.trim() ||
            !form.agencyType.trim() ||
            !form.contactPerson.trim() ||
            !form.designation.trim() ||
            !form.email.trim() ||
            !form.phone.trim() ||
            !form.address.trim()
        ) {

            toast.error("Please fill all required fields");
            return;

        }

        // Government email validation

        const emailPattern =
            /^[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+\.)*(gov\.in|nic\.in)$/i;

        if (!emailPattern.test(form.email.trim())) {

            toast.error("Only official government emails are allowed");
            return;

        }

        // Phone number validation

        if (!/^[6-9][0-9]{9}$/.test(form.phone)) {

            toast.error("Please enter a valid 10-digit mobile number");
            return;

        }

        setLoading(true);

        try {

            const requestData = {

                agencyName: form.agencyName.trim(),
                agencyType: form.agencyType.trim(),
                contactPerson: form.contactPerson.trim(),
                designation: form.designation.trim(),
                email: form.email.trim().toLowerCase(),
                phone: form.phone.trim(),
                address: form.address.trim()

            };

            const res = await axios.put(

                `http://localhost:8082/api/agency/update/${agency.id}`,

                requestData,

                {
                    withCredentials: true
                }

            );

            toast.success(
                typeof res.data === "string"
                    ? res.data
                    : "Agency updated successfully"
            );

            nav("/agencies");

        } catch (err) {

            const message = err.response?.data;
            const status = err.response?.status;

            const serverMessage =
                typeof message === "string"
                    ? message
                    : message?.message;

            if (status === 401) {

                toast.error("Please login first");
                nav("/login");

            } else if (status === 403) {

                toast.error("You are not allowed to update this agency");

            } else if (status === 409) {

                toast.error(
                    serverMessage ||
                    "Agency name or email already exists"
                );

            } else {

                toast.error(
                    serverMessage ||
                    "Failed to update agency"
                );

            }

        } finally {

            setLoading(false);

        }

    };


    // Handle direct URL access

    if (!agency) {

        return (

            <div className="bg-white border border-gray-200
                            rounded-xl p-12 text-center">

                <AlertCircle
                    size={45}
                    className="mx-auto text-orange-500 mb-4"
                />

                <h2 className="text-xl font-semibold text-gray-800">
                    No Agency Selected
                </h2>

                <p className="text-gray-500 mt-2">
                    Please select an agency from the Agencies page.
                </p>

                <button
                    onClick={() => nav("/agencies")}
                    className="mt-5 bg-blue-700 text-white
                               px-5 py-2.5 rounded-lg
                               hover:bg-blue-800"
                >
                    View Agencies
                </button>

            </div>

        );

    }


    const inputClass =
        "w-full border border-gray-300 rounded-lg px-4 py-2.5 " +
        "focus:outline-none focus:ring-2 focus:ring-blue-400";

    const labelClass =
        "block text-sm font-semibold text-gray-700 mb-2";

    const agencyTypes = [
        "Government Department",
        "Government Agency",
        "Local Body",
        "NGO",
        "Public Sector Undertaking",
        "Other"
    ];

    // Preserve older agency types

    if (
        agency.agencyType &&
        !agencyTypes.includes(agency.agencyType)
    ) {

        agencyTypes.push(agency.agencyType);

    }


    return (

        <div className="w-full max-w-4xl mx-auto space-y-5">

            {/* Back Button */}

            <button
                onClick={() => nav("/agencies")}
                disabled={loading}
                className="flex items-center gap-2
                           text-blue-700 font-medium
                           hover:text-blue-900 disabled:opacity-60"
            >

                <ArrowLeft size={18} />

                Back to Agencies

            </button>


            <div className="bg-white rounded-xl shadow-sm
                            border border-gray-200 overflow-hidden">

                {/* Page Header */}

                <div className="bg-gradient-to-r from-blue-900
                                to-blue-600 text-white p-6">

                    <div className="flex items-center gap-4">

                        <div className="bg-white/20 p-3 rounded-xl">

                            <Pencil size={28} />

                        </div>

                        <div>

                            <h2 className="text-2xl font-bold">
                                Edit Agency
                            </h2>

                            <p className="text-blue-100 text-sm mt-1">
                                Update registered agency information
                            </p>

                        </div>

                    </div>

                </div>


                <form onSubmit={submit} className="p-6">

                    {/* Registered Region */}

                    <div className="bg-blue-50 border border-blue-200
                                    rounded-lg p-4 mb-6">

                        <div className="flex items-center gap-3">

                            <MapPin
                                size={22}
                                className="text-blue-700"
                            />

                            <div>

                                <p className="text-xs text-gray-500">
                                    Registered State / Union Territory
                                </p>

                                <p className="font-semibold text-blue-800">

                                    {agency.stateName || "Not available"}

                                </p>

                            </div>

                        </div>

                    </div>


                    <h3 className="font-semibold text-gray-800 mb-4">
                        Agency Information
                    </h3>


                    <div className="grid grid-cols-1
                                    md:grid-cols-2 gap-5">

                        {/* Agency Name */}

                        <div>

                            <label className={labelClass}>
                                Agency Name
                            </label>

                            <input
                                type="text"
                                name="agencyName"
                                value={form.agencyName}
                                onChange={change}
                                required
                                className={inputClass}
                            />

                        </div>


                        {/* Agency Type */}

                        <div>

                            <label className={labelClass}>
                                Agency Type
                            </label>

                            <select
                                name="agencyType"
                                value={form.agencyType}
                                onChange={change}
                                required
                                className={`${inputClass} bg-white`}
                            >

                                <option value="">
                                    Select agency type
                                </option>

                                {agencyTypes.map(type => (

                                    <option key={type} value={type}>

                                        {type}

                                    </option>

                                ))}

                            </select>

                        </div>


                        {/* Contact Person */}

                        <div>

                            <label className={labelClass}>
                                Contact Person
                            </label>

                            <input
                                type="text"
                                name="contactPerson"
                                value={form.contactPerson}
                                onChange={change}
                                required
                                className={inputClass}
                            />

                        </div>


                        {/* Designation */}

                        <div>

                            <label className={labelClass}>
                                Designation
                            </label>

                            <input
                                type="text"
                                name="designation"
                                value={form.designation}
                                onChange={change}
                                required
                                className={inputClass}
                            />

                        </div>


                        {/* Official Email */}

                        <div>

                            <label className={labelClass}>
                                Official Email
                            </label>

                            <input
                                type="email"
                                name="email"
                                value={form.email}
                                onChange={change}
                                required
                                className={inputClass}
                            />

                            <p className="text-xs text-gray-500 mt-1">
                                Only gov.in or nic.in emails are allowed.
                            </p>

                        </div>


                        {/* Phone Number */}

                        <div>

                            <label className={labelClass}>
                                Phone Number
                            </label>

                            <input
                                type="tel"
                                name="phone"
                                inputMode="numeric"
                                value={form.phone}
                                onChange={e => {

                                    setForm(prev => ({

                                        ...prev,

                                        phone: e.target.value
                                            .replace(/\D/g, "")
                                            .slice(0, 10)

                                    }));

                                }}
                                maxLength={10}
                                required
                                className={inputClass}
                            />

                        </div>


                        {/* Address */}

                        <div className="md:col-span-2">

                            <label className={labelClass}>
                                Agency Address
                            </label>

                            <textarea
                                name="address"
                                value={form.address}
                                onChange={change}
                                rows={3}
                                required
                                className={`${inputClass} resize-none`}
                            />

                        </div>

                    </div>


                    {/* Email Change Warning */}

                    {form.email.trim().toLowerCase() !==
                        (agency.email || "").trim().toLowerCase() && (

                        <div className="flex items-start gap-3
                                        bg-yellow-50 border
                                        border-yellow-200
                                        rounded-lg p-4 mt-5">

                            <AlertCircle
                                size={20}
                                className="text-yellow-600 shrink-0"
                            />

                            <p className="text-sm text-yellow-800">

                                Changing the official email will also
                                change the agency's login email.
                                The existing password remains unchanged.

                            </p>

                        </div>

                    )}


                    {/* Form Buttons */}

                    <div className="flex flex-wrap justify-end
                                    gap-3 border-t border-gray-200
                                    mt-6 pt-5">

                        <button
                            type="button"
                            disabled={loading}
                            onClick={() => nav("/agencies")}
                            className="px-5 py-2.5 border
                                       border-gray-300 rounded-lg
                                       text-gray-700 hover:bg-gray-100
                                       disabled:opacity-60"
                        >

                            Cancel

                        </button>

                        <button
                            type="submit"
                            disabled={loading}
                            className="flex items-center gap-2
                                       bg-blue-700 text-white
                                       px-5 py-2.5 rounded-lg
                                       font-semibold hover:bg-blue-800
                                       disabled:opacity-60
                                       disabled:cursor-not-allowed"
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

export default EditAgency;