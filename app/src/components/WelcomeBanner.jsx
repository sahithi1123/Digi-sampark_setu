import { Landmark } from "lucide-react";

function WelcomeBanner({ role }) {

    return (
        <div className="max-w-6xl mx-auto px-6 pt-8">

            <div className="relative overflow-hidden bg-gradient-to-r
                from-blue-900 via-blue-800 to-blue-600
                rounded-2xl p-8 md:p-10 text-white shadow-lg">

                {/* Decorative Circles */}

                <div className="absolute -top-16 -right-16
                    w-64 h-64 rounded-full bg-white/10">
                </div>

                <div className="absolute -bottom-20 right-32
                    w-48 h-48 rounded-full bg-white/5">
                </div>

                <div className="relative flex items-center justify-between gap-6">

                    {/* Welcome Content */}

                    <div>

                        <span className="inline-block bg-white/20
                            px-4 py-1 rounded-full text-sm font-medium mb-4">

                            {role?.charAt(0).toUpperCase() +
                                role?.slice(1).toLowerCase()} Portal

                        </span>

                        <h1 className="text-2xl md:text-4xl font-bold mb-3">
                            Welcome to Digi-Sampark Setu
                        </h1>

                        <p className="text-blue-100 text-lg mb-2">
                            Connecting governance, empowering communities.
                        </p>

                        <p className="text-blue-200 text-sm md:text-base">
                            Access your services and manage your
                            responsibilities in one place.
                        </p>

                    </div>

                    {/* Government Icon */}

                    <div className="hidden md:flex items-center justify-center
                        w-36 h-36 bg-white/10 rounded-full shrink-0">

                        <Landmark
                            size={80}
                            strokeWidth={1.5}
                            className="text-blue-100"
                        />

                    </div>

                </div>

            </div>

        </div>
    );
}

export default WelcomeBanner;