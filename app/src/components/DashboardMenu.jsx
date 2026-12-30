import { useState } from "react";
import { NavLink } from "react-router-dom";
import { Search, ArrowRight } from "lucide-react";
import dashboardFeatures from "../config/dashboardFeatures";

function DashboardMenu({ role, isSidebar = false }) {

    const [search, setSearch] = useState("");

    const features = dashboardFeatures[role] || [];

    const filteredFeatures = features.filter((feature) =>
        feature.name.toLowerCase().includes(search.toLowerCase())
    );

    // Sidebar Layout
    if (isSidebar) {
        return (
            <aside className="w-64 bg-blue-50 p-4 border-r border-blue-100 min-h-full">

                <h2 className="text-lg font-bold text-blue-900 mb-5">
                    Explore Services
                </h2>

                <div className="flex flex-col gap-3">

                    {features.map((feature) => {

                        const Icon = feature.icon;

                        return (
                            <NavLink
                                key={feature.name}
                                to={feature.path}
                                className={({ isActive }) =>
                                    `flex items-center gap-3 p-3 rounded-lg
                                    font-medium transition-all duration-300
                                    ${isActive
                                        ? "bg-blue-600 text-white shadow-md"
                                        : "bg-white text-blue-800 hover:bg-blue-100"
                                    }`
                                }
                            >
                                <Icon size={20} />

                                <span>{feature.name}</span>

                            </NavLink>
                        );
                    })}

                </div>

            </aside>
        );
    }

    // Dashboard Card Layout
    return (
        <div className="max-w-6xl mx-auto px-6 py-8">

            {/* Heading and Search */}

            <div className="flex flex-wrap justify-between items-center gap-4 mb-6">

                <h2 className="text-2xl font-bold text-blue-900">
                    Explore Services
                </h2>

                <div className="flex items-center gap-2 bg-white border
                    border-gray-300 rounded-lg px-4 py-2">

                    <Search size={18} className="text-gray-400" />

                    <input
                        type="text"
                        placeholder="Search services..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="outline-none bg-transparent"
                    />

                </div>

            </div>

            {/* Feature Cards */}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">

                {filteredFeatures.map((feature) => {

                    const Icon = feature.icon;

                    return (
                        <NavLink
                            key={feature.name}
                            to={feature.path}
                            className="group bg-white border border-blue-100
                            rounded-2xl p-6 shadow-sm hover:shadow-xl
                            hover:-translate-y-1 hover:border-blue-400
                            transition-all duration-300"
                        >

                            <div className="w-14 h-14 bg-blue-100
                                rounded-xl flex items-center justify-center
                                mb-4 group-hover:bg-blue-600 transition-colors">

                                <Icon
                                    size={28}
                                    className="text-blue-600 group-hover:text-white"
                                />

                            </div>

                            <h3 className="text-xl font-bold text-blue-900 mb-2">
                                {feature.name}
                            </h3>

                            <p className="text-gray-500 text-sm mb-5">
                                {feature.description}
                            </p>

                            <div className="flex items-center gap-2
                                text-blue-600 font-semibold">

                                Explore

                                <ArrowRight
                                    size={18}
                                    className="group-hover:translate-x-2 transition-transform"
                                />

                            </div>

                        </NavLink>
                    );
                })}

            </div>

            {filteredFeatures.length === 0 && (
                <p className="text-center text-gray-500 mt-8">
                    No matching services found.
                </p>
            )}

        </div>
    );
}

export default DashboardMenu;