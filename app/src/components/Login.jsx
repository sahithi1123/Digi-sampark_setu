import { useState } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
import { toast } from "react-toastify";
import { Eye, EyeOff, LogIn } from "lucide-react";

function Login() {

    const nav = useNavigate();

    const [showPassword, setShowPassword] = useState(false);

    const [loading, setLoading] = useState(false);

    const [form, setform] = useState({
        email: "",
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

        setLoading(true);

        try {

            const res = await axios.post(
                "http://localhost:8082/api/user/login",
                form,
                {
                    withCredentials: true
                }
            );

            const role = res.data.role;

            localStorage.setItem("loggedInRole", role);
            localStorage.setItem("loggedInId", res.data.id);
            localStorage.setItem("loggedInEmail", res.data.email);
            localStorage.setItem("role", role);

            toast.success("Logged In Successfully", {
                style: {
                    background: "linear-gradient(to right, #4FC3F8, #BBDEFB)",
                    color: "#fff"
                }
            });

            if (role === "CITIZEN") {
                nav("/citizendash");
            }
            else if (role === "AGENCY") {
                nav("/agencydash");
            }
            else if (role === "STATE") {
                nav("/statedash");
            }
            else if (role === "CENTRAL") {
                nav("/centraldash");
            }

        } catch (e) {

            console.log(e.response?.data);

            toast.error(
                typeof e.response?.data === "string"
                    ? e.response.data
                    : "Login failed!"
            );

        } finally {

            setLoading(false);

        }
    };

    return (

        <div className="flex-1 flex justify-center items-center bg-gradient-to-br from-blue-100 via-white to-blue-50 px-4 py-10">

            <form
                onSubmit={submit}
                className="bg-white shadow-lg rounded-2xl w-full max-w-md p-8 border border-blue-100"
            >

                {/* Login Heading */}

                <div className="text-center mb-6">

                    <div className="w-14 h-14 mx-auto bg-blue-100 rounded-full flex items-center justify-center mb-3">

                        <LogIn size={26} className="text-blue-700" />

                    </div>

                    <h2 className="text-2xl font-bold text-blue-800">
                        Welcome Back
                    </h2>

                    <p className="text-sm text-gray-500 mt-1">
                        Login to your Digi-Sampark Setu account
                    </p>

                </div>

                {/* Email */}

                <div className="mb-4">

                    <label
                        htmlFor="email"
                        className="block text-blue-700 text-sm font-semibold mb-2"
                    >
                        Email
                    </label>

                    <input
                        id="email"
                        name="email"
                        type="email"
                        placeholder="Enter your email"
                        value={form.email}
                        onChange={change}
                        autoComplete="email"
                        required
                        className="w-full px-4 py-2.5 rounded-lg border border-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />

                </div>

                {/* Password */}

                <div className="mb-6">

                    <label
                        htmlFor="password"
                        className="block text-blue-700 text-sm font-semibold mb-2"
                    >
                        Password
                    </label>

                    <div className="relative">

                        <input
                            id="password"
                            name="password"
                            type={showPassword ? "text" : "password"}
                            placeholder="Enter your password"
                            value={form.password}
                            onChange={change}
                            autoComplete="current-password"
                            required
                            className="w-full pl-4 pr-12 py-2.5 rounded-lg border border-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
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

                {/* Login Button */}

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-semibold hover:bg-blue-700 transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                    {loading ? "Logging in..." : "Login"}
                </button>

                {/* Registration Link */}

                <p className="text-center text-sm text-gray-600 mt-5">

                    Don't have an account?{" "}

                    <Link
                        to="/citizenRegister"
                        className="text-blue-600 font-semibold hover:underline"
                    >
                        Register
                    </Link>

                </p>

            </form>

        </div>
    );
}

export default Login;