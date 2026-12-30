import axios from "axios";
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { toast } from "react-toastify";
import { UserPlus, Eye, EyeOff } from "lucide-react";

function CitizenRegister() {

    const nav = useNavigate();

    const [showPassword, setShowPassword] = useState(false);

    const [loading, setLoading] = useState(false);

    const [form, setform] = useState({
        name: "",
        username: "",
        email: "",
        address: "",
        phone: "",
        verificationId: "",
        cstate: "",
        password: ""
    });

    const change = (e) => {
        setform({
            ...form,
            [e.target.name]: e.target.value
        });
    };

    const submit = async (e) => {

        e.preventDefault();

        if (!/^[0-9]{10}$/.test(form.phone)) {
            toast.error("Please enter a valid 10-digit phone number");
            return;
        }

        setLoading(true);

        try {

            const result = await axios.post(
                "http://localhost:8082/api/citizen/register",
                form
            );

            toast.success(
                typeof result.data === "string"
                    ? result.data
                    : "Registration successful"
            );

            nav("/login");

        } catch (e) {

            console.log(e.response?.data);

            toast.error(
                typeof e.response?.data === "string"
                    ? e.response.data
                    : "Registration failed!"
            );

        } finally {

            setLoading(false);

        }
    };

    const inputClass = "w-full border border-blue-200 rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-blue-500 focus:outline-none";

    const labelClass = "block text-blue-700 text-sm font-semibold mb-2";

    return (

        <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-blue-100 via-white to-blue-50 px-4 py-8">

            <form
                onSubmit={submit}
                className="bg-white shadow-lg rounded-2xl p-6 md:p-8 w-full max-w-3xl border border-blue-100"
            >

                {/* Registration Heading */}

                <div className="text-center mb-6">

                    <div className="w-14 h-14 mx-auto bg-blue-100 rounded-full flex items-center justify-center mb-3">

                        <UserPlus size={26} className="text-blue-700" />

                    </div>

                    <h2 className="text-2xl font-bold text-blue-800">
                        Citizen Registration
                    </h2>

                    <p className="text-sm text-gray-500 mt-1">
                        Create your Digi-Sampark Setu account
                    </p>

                </div>

                {/* Registration Fields */}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                    {/* Name */}

                    <div>

                        <label htmlFor="name" className={labelClass}>
                            Full Name
                        </label>

                        <input
                            id="name"
                            name="name"
                            type="text"
                            placeholder="Enter your full name"
                            value={form.name}
                            onChange={change}
                            required
                            className={inputClass}
                        />

                    </div>

                    {/* Email */}

                    <div>

                        <label htmlFor="email" className={labelClass}>
                            Email Address
                        </label>

                        <input
                            id="email"
                            name="email"
                            type="email"
                            placeholder="Enter your email"
                            value={form.email}
                            onChange={change}
                            required
                            className={inputClass}
                        />

                    </div>

                    {/* Phone */}

                    <div>

                        <label htmlFor="phone" className={labelClass}>
                            Phone Number
                        </label>

                        <input
                            id="phone"
                            name="phone"
                            type="tel"
                            inputMode="numeric"
                            placeholder="Enter 10-digit phone number"
                            value={form.phone}
                            maxLength={10}
                            pattern="[0-9]{10}"
                            onChange={(e) => {
                                if (/^[0-9]{0,10}$/.test(e.target.value)) {
                                    change(e);
                                }
                            }}
                            required
                            className={inputClass}
                        />

                    </div>

                    {/* State */}

                    <div>

                        <label htmlFor="cstate" className={labelClass}>
                            State
                        </label>

                        <select
                            id="cstate"
                            name="cstate"
                            value={form.cstate}
                            onChange={change}
                            required
                            className={inputClass}
                        >

                            <option value="">Select State</option>
                            <option value="Andhrapradesh">Andhra Pradesh</option>
                            <option value="Arunachalpradesh">Arunachal Pradesh</option>
                            <option value="Assam">Assam</option>
                            <option value="Bihar">Bihar</option>
                            <option value="Chhattisgarh">Chhattisgarh</option>
                            <option value="Goa">Goa</option>
                            <option value="Gujarat">Gujarat</option>
                            <option value="Haryana">Haryana</option>
                            <option value="Himachalpradesh">Himachal Pradesh</option>
                            <option value="Jharkhand">Jharkhand</option>
                            <option value="Karnataka">Karnataka</option>
                            <option value="Kerala">Kerala</option>
                            <option value="Madhyapradesh">Madhya Pradesh</option>
                            <option value="Maharashtra">Maharashtra</option>
                            <option value="Manipur">Manipur</option>
                            <option value="Meghalaya">Meghalaya</option>
                            <option value="Mizoram">Mizoram</option>
                            <option value="Nagaland">Nagaland</option>
                            <option value="Odisha">Odisha</option>
                            <option value="Punjab">Punjab</option>
                            <option value="Rajasthan">Rajasthan</option>
                            <option value="Sikkim">Sikkim</option>
                            <option value="Tamilnadu">Tamil Nadu</option>
                            <option value="Telangana">Telangana</option>
                            <option value="Tripura">Tripura</option>
                            <option value="Uttarpradesh">Uttar Pradesh</option>
                            <option value="Uttarakhand">Uttarakhand</option>
                            <option value="Westbengal">West Bengal</option>
                            <option value="Jammuandkashmir">Jammu and Kashmir</option>

                        </select>

                    </div>

                    {/* Verification ID */}

                    <div className="md:col-span-2">

                        <label htmlFor="verificationId" className={labelClass}>
                            Aadhaar / Rice Card / Caste Certificate Number
                        </label>

                        <input
                            id="verificationId"
                            name="verificationId"
                            type="text"
                            placeholder="Enter verification ID"
                            value={form.verificationId}
                            onChange={change}
                            className={inputClass}
                        />

                    </div>

                    {/* Address */}

                    <div className="md:col-span-2">

                        <label htmlFor="address" className={labelClass}>
                            Address
                        </label>

                        <textarea
                            id="address"
                            name="address"
                            placeholder="Enter your complete address"
                            value={form.address}
                            onChange={change}
                            rows={2}
                            required
                            className={`${inputClass} resize-none`}
                        />

                    </div>

                    {/* Password */}

                    <div className="md:col-span-2">

                        <label htmlFor="password" className={labelClass}>
                            Password
                        </label>

                        <div className="relative">

                            <input
                                id="password"
                                name="password"
                                type={showPassword ? "text" : "password"}
                                placeholder="Create your password"
                                value={form.password}
                                onChange={change}
                                autoComplete="new-password"
                                required
                                className={`${inputClass} pr-12`}
                            />

                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-blue-600 cursor-pointer"
                            >

                                {showPassword ? (
                                    <EyeOff size={20} />
                                ) : (
                                    <Eye size={20} />
                                )}

                            </button>

                        </div>

                    </div>

                </div>

                {/* Register Button */}

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-blue-600 text-white font-semibold py-2.5 mt-6 rounded-lg hover:bg-blue-700 transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                    {loading ? "Registering..." : "Register"}
                </button>

                {/* Login Link */}

                <p className="text-center text-sm text-gray-600 mt-4">

                    Already have an account?{" "}

                    <Link
                        to="/login"
                        className="text-blue-600 font-semibold hover:underline"
                    >
                        Login
                    </Link>

                </p>

            </form>

        </div>
    );
}

export default CitizenRegister;