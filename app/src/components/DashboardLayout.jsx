import { Outlet, useLocation, Navigate } from "react-router-dom";
import Header from "./Header";
import DashboardMenu from "./DashboardMenu";
import WelcomeBanner from "./WelcomeBanner";

function DashboardLayout() {

    const location = useLocation();

    const role = localStorage.getItem("loggedInRole");

    const dashboardPaths = [
        "/centraldash",
        "/statedash",
        "/agencydash",
        "/citizendash"
    ];

    const isDashboard = dashboardPaths.includes(location.pathname);

    if (!role) {
        return <Navigate to="/login" replace />;
    }

    return (
        <div className="min-h-screen bg-gray-50">

            {/* Common Header */}
            <Header />

            {isDashboard ? (

                /* Dashboard Home Layout */

                <div>

                    <WelcomeBanner role={role} />

                    <DashboardMenu role={role} />

                </div>

            ) : (

                /* Feature Page Layout */

                <div className="flex min-h-[80vh]">

                    <DashboardMenu
                        role={role}
                        isSidebar={true}
                    />

                    <main className="flex-1 min-w-0 p-4 md:p-6">

                        <Outlet />

                    </main>

                </div>

            )}

        </div>
    );
}

export default DashboardLayout;