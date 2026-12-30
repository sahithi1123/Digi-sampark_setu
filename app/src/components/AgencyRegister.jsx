import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import {
    Building2,
    ArrowLeft,
    Eye,
    EyeOff,
    UserPlus,
    LoaderCircle
} from "lucide-react";

function AgencyRegister() {

    const nav = useNavigate();

    const [loading, setLoading] = useState(false);

    const [showPassword, setShowPassword] = useState(false);

    const [form, setform] = useState({

        agencyName: "",
        agencyType: "",
        contactPerson: "",
        designation: "",
        email: "",
        phone: "",
        address: "",
        password: ""

    });

    const change = (e) => {

        setform(prev => ({

            ...prev,
            [e.target.name]: e.target.value

        }));

    };


    /* Registration Function */

    const submit = async (e) => {

        e.preventDefault();

        if (loading) return;


        // Required field validation

        if (
            !form.agencyName.trim() ||
            !form.agencyType.trim() ||
            !form.contactPerson.trim() ||
            !form.designation.trim() ||
            !form.email.trim() ||
            !form.phone.trim() ||
            !form.address.trim() ||
            !form.password
        ) {

            toast.error("Please fill all required fields");

            return;

        }


        // Government email validation

        const emailPattern =
            /^[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+\.)*(gov\.in|nic\.in)$/i;

        if (!emailPattern.test(form.email.trim())) {

            toast.error(
                "Only official government emails are allowed"
            );

            return;

        }


        // Phone number validation

        if (!/^[6-9][0-9]{9}$/.test(form.phone)) {

            toast.error("Please enter a valid 10-digit mobile number");

            return;

        }


        // Password validation

        if (form.password.length < 8) {

            toast.error("Password must contain at least 8 characters");

            return;

        }

        if (new TextEncoder().encode(form.password).length > 72) {

            toast.error("Password must not exceed 72 bytes");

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

                address: form.address.trim(),

                password: form.password

            };


            // Session-based API

            const res = await axios.post(

                "http://localhost:8082/api/agency/register",

                requestData,

                {
                    withCredentials: true
                }

            );

            toast.success(
                typeof res.data === "string"
                    ? res.data
                    : "Agency registered successfully"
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

                toast.error("Only State users can register agencies");

            } else if (status === 409) {

                toast.error(
                    serverMessage ||
                    "Agency name or email already exists"
                );

            } else {

                toast.error(
                    serverMessage ||
                    "Agency registration failed"
                );

            }

        } finally {

            setLoading(false);

        }

    };


    const inputClass =
        "w-full border border-gray-300 rounded-lg px-4 py-2.5 " +
        "focus:outline-none focus:ring-2 focus:ring-blue-400";

    const labelClass =
        "block text-sm font-semibold text-gray-700 mb-2";


    return (

        <div className="w-full max-w-4xl mx-auto space-y-5">

            {/* Back Button */}

            {/* <button
                onClick={() => nav("/agencies")}
                disabled={loading}
                className="flex items-center gap-2
                           text-blue-700 font-medium
                           hover:text-blue-900 disabled:opacity-60"
            >

                <ArrowLeft size={18} />

                Back to Agencies

            </button> */}


            {/* Registration Container */}

            <div className="bg-white rounded-xl
                            shadow-sm border border-gray-200
                            overflow-hidden">

                {/* Form Header */}

                <div className="bg-gradient-to-r from-blue-900
                                to-blue-600 text-white p-6">

                    <div className="flex items-center gap-4">

                        <div className="bg-white/20 p-3 rounded-xl">

                            <Building2 size={30} />

                        </div>

                        <div>

                            <h2 className="text-2xl font-bold">
                                Agency Registration
                            </h2>

                            <p className="text-sm text-blue-100 mt-1">

                                Register a new implementing agency
                                under your State or Union Territory

                            </p>

                        </div>

                    </div>

                </div>


                {/* Registration Form */}

                <form
                    onSubmit={submit}
                    className="p-6"
                >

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
                                name="agencyName"
                                type="text"
                                placeholder="Enter agency name"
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

                                <option value="Government Department">
                                    Government Department
                                </option>

                                <option value="Government Agency">
                                    Government Agency
                                </option>

                                <option value="Local Body">
                                    Local Body
                                </option>

                                <option value="NGO">
                                    NGO
                                </option>

                                <option value="Public Sector Undertaking">
                                    Public Sector Undertaking
                                </option>

                                <option value="Other">
                                    Other
                                </option>

                            </select>

                        </div>


                        {/* Contact Person */}

                        <div>

                            <label className={labelClass}>
                                Contact Person
                            </label>

                            <input
                                name="contactPerson"
                                type="text"
                                placeholder="Enter contact person name"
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
                                name="designation"
                                type="text"
                                placeholder="Enter designation"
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
                                name="email"
                                type="email"
                                placeholder="agency@example.gov.in"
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
                                name="phone"
                                type="tel"
                                inputMode="numeric"
                                placeholder="Enter 10-digit mobile number"
                                value={form.phone}
                                onChange={e => {

                                    setform(prev => ({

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
                                rows={3}
                                placeholder="Enter complete agency address"
                                value={form.address}
                                onChange={change}
                                required
                                className={`${inputClass} resize-none`}
                            />

                        </div>

                    </div>


                    {/* Account Information */}

                    <div className="border-t border-gray-200
                                    mt-6 pt-5">

                        <h3 className="font-semibold text-gray-800 mb-4">
                            Account Information
                        </h3>

                        <div className="max-w-md">

                            <label className={labelClass}>
                                Password
                            </label>

                            <div className="relative">

                                <input
                                    name="password"
                                    type={
                                        showPassword
                                            ? "text"
                                            : "password"
                                    }
                                    placeholder="Enter account password"
                                    value={form.password}
                                    onChange={change}
                                    required
                                    minLength={8}
                                    autoComplete="new-password"
                                    className={`${inputClass} pr-12`}
                                />

                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowPassword(prev => !prev)
                                    }
                                    aria-label={
                                        showPassword
                                            ? "Hide password"
                                            : "Show password"
                                    }
                                    className="absolute right-3 top-3
                                               text-gray-500"
                                >

                                    {showPassword
                                        ? <EyeOff size={20} />
                                        : <Eye size={20} />}

                                </button>

                            </div>

                            <p className="text-xs text-gray-500 mt-1">
                                Password must contain at least 8 characters.
                            </p>

                        </div>

                    </div>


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
                                       transition-all disabled:opacity-60
                                       disabled:cursor-not-allowed"
                        >

                            {loading ? (

                                <>

                                    <LoaderCircle
                                        size={18}
                                        className="animate-spin"
                                    />

                                    Registering...

                                </>

                            ) : (

                                <>

                                    <UserPlus size={18} />

                                    Register Agency

                                </>

                            )}

                        </button>

                    </div>

                </form>

            </div>

        </div>

    );

}

export default AgencyRegister;