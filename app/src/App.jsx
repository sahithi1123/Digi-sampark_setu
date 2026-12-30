import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "./components/Login";
import CitizenRegister from "./components/CitizenRegister";
import StateReg from "./components/StateReg";
import AgencyRegister from "./components/AgencyRegister";
import CentralRegister from "./components/CentralRegister";
import MainDashboard from "./components/MainDashboard";
import ProtectedRoute from "./components/ProtectRoute";
import Schemes from "./components/Schemes";
import AddScheme from "./components/AddScheme";
import SchemeState from "./components/SchemeState";
import SchemeUT from "./components/SelectUT";
import About from "./components/About";
import Contact from "./components/Contact";
import Report from "./components/Report";
import Loans from "./components/Loans";
import Agency from "./components/Agency";
import Profile from "./components/Profile";
import EditScheme from "./components/EditScheme";
import EditAgency from "./components/EditAgency";
import AllocateScheme from "./components/AllocateScheme";
import SchemeAllocations from "./components/SchemeAllocations";
import EditAllocation from "./components/EditAllocation";
import AssignedSchemes from "./components/AssignedSchemes";
import Complaints from "./components/Complaints";

import SubmitExpenditure from "./components/SubmitExpenditure";
import ExpenditureHistory from "./components/ExpenditureHistory";
import VerifyExpenditure from "./components/VerifyExpenditure";
import UpdateProgress from "./components/UpdateProgress";
import ProgressHistory from "./components/ProgressHistory";
import VerifyProgress from "./components/VerifyProgress";
import ProjectMonitoring from "./components/ProjectMonitoring";

import DashboardLayout from "./components/DashboardLayout";
import PublicLayout from "./components/PublicLayout";
import { ToastContainer } from "react-toastify";

function SharedLayout() {
    const role = localStorage.getItem("loggedInRole");
    return role ? <DashboardLayout/> : <PublicLayout/>;
}

function App() {
    return <>
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<MainDashboard/>}/>

                {/* Public pages */}
                <Route element={<PublicLayout/>}>
                    <Route path="/login" element={<Login/>}/>
                    <Route path="/citizenRegister" element={<CitizenRegister/>}/>
                    <Route path="/centralreg" element={<CentralRegister/>}/>
                </Route>

                {/* Role dashboards */}
                <Route path="/centraldash" element={<ProtectedRoute role="CENTRAL"><DashboardLayout/></ProtectedRoute>}/>
                <Route path="/statedash" element={<ProtectedRoute role="STATE"><DashboardLayout/></ProtectedRoute>}/>
                <Route path="/agencydash" element={<ProtectedRoute role="AGENCY"><DashboardLayout/></ProtectedRoute>}/>
                <Route path="/citizendash" element={<ProtectedRoute role="CITIZEN"><DashboardLayout/></ProtectedRoute>}/>

                {/* Shared pages */}
                <Route element={<SharedLayout/>}>
                    <Route path="/about" element={<About/>}/>
                    <Route path="/contact" element={<Contact/>}/>
                    <Route path="/report" element={<Report/>}/>
                </Route>

                {/* Dashboard features */}
                <Route element={<DashboardLayout/>}>
                    <Route path="/profile" element={<Profile/>}/>
                    <Route path="/schemes" element={<Schemes/>}/>
                    <Route path="/addscheme" element={<ProtectedRoute role="CENTRAL"><AddScheme/></ProtectedRoute>}/>
                    <Route path="/statereg" element={<ProtectedRoute role="CENTRAL"><StateReg/></ProtectedRoute>}/>
                    <Route path="/agencyreg" element={<ProtectedRoute role="STATE"><AgencyRegister/></ProtectedRoute>}/>
                    <Route path="/schemestate" element={<SchemeState/>}/>
                    <Route path="/schemeut" element={<SchemeUT/>}/>
                    <Route path="/loans" element={<Loans/>}/>
                    <Route path="/agencies" element={<ProtectedRoute role="STATE"><Agency/></ProtectedRoute>}/>
                    <Route path="/editscheme/:id" element={<ProtectedRoute role="CENTRAL"><EditScheme/></ProtectedRoute>}/>
                    <Route path="/editagency/:id" element={<ProtectedRoute role="STATE"><EditAgency/></ProtectedRoute>}/>

                    {/* Allocation pages */}
                    <Route path="/allocatescheme" element={<ProtectedRoute role="STATE"><AllocateScheme/></ProtectedRoute>}/>
                    <Route path="/schemeallocations" element={<ProtectedRoute role="STATE"><SchemeAllocations/></ProtectedRoute>}/>
                    <Route path="/editallocation/:id" element={<ProtectedRoute role="STATE"><EditAllocation/></ProtectedRoute>}/>
                    <Route path="/assignedschemes" element={<ProtectedRoute role="AGENCY"><AssignedSchemes/></ProtectedRoute>}/>

                    {/* Fund utilization pages */}
                    <Route path="/submitexpenditure" element={<ProtectedRoute role="AGENCY"><SubmitExpenditure/></ProtectedRoute>}/>
                    <Route path="/expenditurehistory" element={<ProtectedRoute role="AGENCY"><ExpenditureHistory/></ProtectedRoute>}/>
                    <Route path="/verifyexpenditure" element={<ProtectedRoute role="STATE"><VerifyExpenditure/></ProtectedRoute>}/>

                    {/* Project progress pages */}
                    <Route path="/updateprogress" element={<ProtectedRoute role="AGENCY"><UpdateProgress/></ProtectedRoute>}/>
                    <Route path="/progresshistory" element={<ProtectedRoute role="AGENCY"><ProgressHistory/></ProtectedRoute>}/>
                    <Route path="/verifyprogress" element={<ProtectedRoute role="STATE"><VerifyProgress/></ProtectedRoute>}/>
                    <Route path="/projecttracking" element={<ProtectedRoute role="STATE"><ProjectMonitoring state/></ProtectedRoute>}/>
                    <Route path="/projectmonitoring" element={<ProtectedRoute role="CENTRAL"><ProjectMonitoring/></ProtectedRoute>}/>
                    <Route path="/centralprogress" element={<ProtectedRoute role="CENTRAL"><ProgressHistory central/></ProtectedRoute>}/>
                    <Route path="/complaints" element={<Complaints />} />
                </Route>
            </Routes>
        </BrowserRouter>
        <ToastContainer/>
    </>;
}
export default App;
