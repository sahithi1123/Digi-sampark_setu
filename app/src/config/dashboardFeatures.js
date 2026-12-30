import {
    FileText,
    FilePlus,
    ClipboardList,
    ClipboardPlus,
    ClipboardCheck,
    Building2,
    Wallet,
    MapPin,
    UserPlus,
    Activity,
    ShieldCheck,
    Receipt,
    TrendingUp,
    History,
    MessageSquareWarning
} from "lucide-react";
const dashboardFeatures = {
    CENTRAL: [
        { name: "Schemes", description: "View and manage government schemes.", path: "/schemes", icon: FileText },
        { name: "Add Scheme", description: "Create new government schemes.", path: "/addscheme", icon: FilePlus },
        { name: "Register State/UT", description: "Register States and Union Territories.", path: "/statereg", icon: MapPin },
        { name: "Project Monitoring", description: "Monitor physical and financial progress across projects.", path: "/projectmonitoring", icon: Activity },
        { name: "Loans", description: "Manage loan applications.", path: "/loans", icon: Wallet },
        { name: "Reports", description: "View and manage submitted reports.", path: "/report", icon: ClipboardList },
        { name: "Grievances", description: "Monitor citizen grievances across States and Union Territories.", path: "/complaints", icon: MessageSquareWarning}
    ],
    STATE: [
        { name: "Schemes", description: "View and manage assigned schemes.", path: "/schemes", icon: FileText },
        { name: "Allocate Scheme", description: "Assign schemes, projects and funds to implementing agencies.", path: "/allocatescheme", icon: ClipboardPlus },
        { name: "Scheme Allocations", description: "View, update and manage agency allocations.", path: "/schemeallocations", icon: ClipboardList },
        { name: "Agencies", description: "View and manage registered agencies.", path: "/agencies", icon: Building2 },
        { name: "Add Agency", description: "Register a new implementing agency.", path: "/agencyreg", icon: UserPlus },
        { name: "Verify Expenditure", description: "Review agency expenses, invoices and fund utilization.", path: "/verifyexpenditure", icon: ShieldCheck },
        { name: "Verify Progress", description: "Review agency progress updates and supporting photos.", path: "/verifyprogress", icon: ClipboardCheck },
        { name: "Project Tracking", description: "Track project progress and confirm completion.", path: "/projecttracking", icon: Activity },
        { name: "Loans", description: "View and manage loan applications.", path: "/loans", icon: Wallet },
        { name: "Reports", description: "View agency reports.", path: "/report", icon: ClipboardList },
        {
    name: "Manage Complaints",
    description: "Assign citizen complaints and verify corrective actions.",
    path: "/complaints",
    icon: MessageSquareWarning
}
    ],
    AGENCY: [
        { name: "Assigned Schemes", description: "View assigned projects, allocated funds and implementation details.", path: "/assignedschemes", icon: FileText },
        { name: "Submit Expenditure", description: "Submit project expenses and supporting documents.", path: "/submitexpenditure", icon: Receipt },
        { name: "Expenditure History", description: "Track approved, pending and rejected expenditure.", path: "/expenditurehistory", icon: History },
        { name: "Update Progress", description: "Submit physical progress and project photos.", path: "/updateprogress", icon: TrendingUp },
        { name: "Progress History", description: "Track verified progress and State remarks.", path: "/progresshistory", icon: History },
        { name: "Report", description: "Submit and manage project reports.", path: "/report", icon: ClipboardList },
        {
    name: "Assigned Complaints",
    description: "Address assigned grievances and submit resolution details.",
    path: "/complaints",
    icon: MessageSquareWarning
}
    ],
    CITIZEN: [
        { name: "Schemes", description: "Explore government welfare schemes.", path: "/schemes", icon: FileText },
        {
    name: "Complaints",
    description: "Submit grievances and track their resolution status.",
    path: "/complaints",
    icon: MessageSquareWarning
}
    ]
};
export default dashboardFeatures;
