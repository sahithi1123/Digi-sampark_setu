import { Link, useNavigate } from "react-router-dom";
import emblem from "./ablem.jpeg";
import { toast } from "react-toastify";

function Header() {

    const navigate = useNavigate();

    const role = localStorage.getItem("loggedInRole");

    const dashboardPaths = {
        CENTRAL: "/centraldash",
        STATE: "/statedash",
        AGENCY: "/agencydash",
        CITIZEN: "/citizendash"
    };

    const homePath = dashboardPaths[role] || "/";

    const handleLogout = () => {

        localStorage.removeItem("loggedInRole");
        localStorage.removeItem("loggedInId");
        localStorage.removeItem("loggedInEmail");
        localStorage.removeItem("role");

        toast.success("Logged out from dashboard", {
            style: {
                background: "linear-gradient(to right, #4FC3F8, #BBDEFB)",
                color: "white",
                fontWeight: "600"
            }
        });

        navigate("/", { replace: true });
    };

    return (
        <header className="w-full bg-white">

            {/* Title and Government Emblem */}

            <div className="flex justify-between items-center flex-wrap gap-4 px-4 py-4">

                <div className="flex flex-col">

                    <p className="relative text-3xl md:text-4xl font-extrabold tracking-tight">

                        <span className="absolute top-[2.5px] left-[2.5px] text-black opacity-90">
                            <span>Digi-</span>
                            <span>Sampark </span>
                            <span>Setu</span>
                        </span>

                        <span className="relative">
                            <span className="text-orange-500">Digi-</span>
                            <span className="text-[#BBD3FF]">Sampark </span>
                            <span className="text-green-600">Setu</span>
                        </span>

                    </p>

                    <span className="block text-[11px] text-gray-500 md:text-xs mt-0.5">
                        Centralized Communication platform for Central-State-Agency coordination
                    </span>

                </div>

                <div className="flex items-center gap-4">

                    <img
                        src={emblem}
                        alt="Government Emblem"
                        className="h-12 w-12 object-contain"
                    />

                    <div className="text-left">

                        <p className="text-sm font-semibold">
                            Ministry of Social Justice and Empowerment
                        </p>

                        <p className="text-sm font-semibold">
                            Government of India
                        </p>

                    </div>

                </div>

            </div>

            {/* Navigation Bar */}

            <nav className="bg-blue-600 px-6 py-3 flex justify-between items-center flex-wrap gap-4">

                <div className="flex flex-wrap gap-6">

                    <Link
                        to={homePath}
                        className="text-white hover:text-gray-200 font-semibold"
                    >
                        Home
                    </Link>

                    <Link
                        to="/about"
                        className="text-white hover:text-gray-200 font-semibold"
                    >
                        About
                    </Link>

                    <Link
                        to="/contact"
                        className="text-white hover:text-gray-200 font-semibold"
                    >
                        Contact
                    </Link>

                    <Link
                        to="/report"
                        className="text-white hover:text-gray-200 font-semibold"
                    >
                        Report
                    </Link>

                </div>

                {/* Authentication Buttons */}

                <div className="flex gap-4">

                    {role ? (

                        <>
                            <Link
                                to="/profile"
                                className="px-4 py-2 bg-white text-blue-900 font-semibold rounded-full hover:bg-blue-50 transition"
                            >
                                Profile
                            </Link>

                            <button
                                onClick={handleLogout}
                                className="px-4 py-2 bg-white text-red-900 font-semibold rounded-full hover:bg-red-50 transition cursor-pointer"
                            >
                                Logout
                            </button>
                        </>

                    ) : (

                        <>
                            <Link
                                to="/login"
                                className="px-4 py-2 bg-white text-blue-900 font-semibold rounded-full hover:bg-blue-50 transition"
                            >
                                Login
                            </Link>

                            <Link
                                to="/citizenRegister"
                                className="px-4 py-2 bg-white text-blue-900 font-semibold rounded-full hover:bg-blue-50 transition"
                            >
                                Register
                            </Link>
                        </>

                    )}

                </div>

            </nav>

        </header>
    );
}

export default Header;