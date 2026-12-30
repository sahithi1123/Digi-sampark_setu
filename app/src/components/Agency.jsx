import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import {
    Building2,
    Plus,
    Search,
    LoaderCircle,
    AlertCircle,
    Pencil,
    Trash2,
    X,
    AlertTriangle
} from "lucide-react";

function Agency() {

    const nav = useNavigate();

    const [agencies, setAgencies] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [selectedAgency, setSelectedAgency] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState("");

    useEffect(() => {
        fetchAgencies();
    }, []);


    // Fetch registered agencies

    const fetchAgencies = async () => {

        setLoading(true);
        setError("");

        try {

            const res = await axios.get(
                "http://localhost:8082/api/state/agencies",
                {
                    withCredentials: true
                }
            );

            setAgencies(res.data);

        } catch (err) {

            const message = err.response?.data;

            const errorMessage =
                typeof message === "string"
                    ? message
                    : message?.message ||
                      "Failed to retrieve agencies";

            setError(errorMessage);
            toast.error(errorMessage);
            setAgencies([]);

        } finally {

            setLoading(false);

        }

    };


    // Search agencies

    const filteredAgencies = agencies.filter(agency => {

        const searchText = search.trim().toLowerCase();

        return [
            agency.agencyName,
            agency.agencyType,
            agency.contactPerson,
            agency.designation,
            agency.email,
            agency.phone,
            agency.address
        ].some(value =>
            String(value || "")
                .toLowerCase()
                .includes(searchText)
        );

    });


    // Navigate to Edit Agency

    const editAgency = (agency) => {

        nav(`/editagency/${agency.id}`, {
            state: {
                agency: agency
            }
        });

    };


    // Open delete confirmation modal

    const openDeleteModal = (agency) => {

        setSelectedAgency(agency);
        setDeleteError("");

    };


    // Close delete confirmation modal

    const closeDeleteModal = () => {

        if (deleting) return;

        setSelectedAgency(null);
        setDeleteError("");

    };


    // Delete agency

    const deleteAgency = async () => {

        if (!selectedAgency || deleting) return;

        setDeleting(true);
        setDeleteError("");

        try {

            const res = await axios.delete(

                `http://localhost:8082/api/agency/delete/${selectedAgency.id}`,

                {
                    withCredentials: true
                }

            );

            toast.success(
                typeof res.data === "string"
                    ? res.data
                    : "Agency deleted successfully"
            );


            // Remove deleted agency from table

            setAgencies(prev =>
                prev.filter(
                    agency => agency.id !== selectedAgency.id
                )
            );

            setSelectedAgency(null);

        } catch (err) {

            const status = err.response?.status;
            const message = err.response?.data;

            const serverMessage =
                typeof message === "string"
                    ? message
                    : message?.message;

            let errorMessage;

            if (status === 401) {

                toast.error("Please login first");
                nav("/login");
                return;

            } else if (status === 403) {

                errorMessage =
                    "You are not allowed to delete this agency";

            } else if (status === 404) {

                errorMessage = "Agency not found";

            } else if (status === 409) {

                errorMessage =
                    serverMessage ||
                    "Agency cannot be deleted because it has " +
                    "associated records or an account conflict.";

            } else {

                errorMessage =
                    serverMessage ||
                    "Failed to delete agency";

            }

            setDeleteError(errorMessage);
            toast.error(errorMessage);

        } finally {

            setDeleting(false);

        }

    };


    return (

        <div className="w-full space-y-6">

            {/* Page Header */}

            <div className="bg-gradient-to-r from-blue-900
                            to-blue-600 rounded-xl p-6 text-white">

                <div className="flex flex-wrap items-center
                                justify-between gap-4">

                    <div className="flex items-center gap-4">

                        <div className="bg-white/20 p-3 rounded-xl">

                            <Building2 size={30} />

                        </div>

                        <div>

                            <h2 className="text-2xl font-bold">
                                Implementing Agencies
                            </h2>

                            <p className="text-blue-100 text-sm mt-1">
                                View and manage registered agencies
                            </p>

                        </div>

                    </div>

                    <button
                        onClick={() => nav("/agencyreg")}
                        className="flex items-center gap-2
                                   bg-white text-blue-800
                                   px-4 py-2.5 rounded-lg
                                   font-semibold hover:bg-blue-50
                                   transition-all"
                    >

                        <Plus size={20} />

                        Add Agency

                    </button>

                </div>

            </div>


            {/* Search Section */}

            <div className="bg-white border border-gray-200
                            rounded-xl shadow-sm p-4">

                <div className="flex flex-wrap items-center
                                justify-between gap-4">

                    <div className="relative flex-1 min-w-0">

                        <Search
                            size={20}
                            className="absolute left-3 top-3
                                       text-gray-400"
                        />

                        <input
                            type="text"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder="Search agencies..."
                            className="w-full border border-gray-300
                                       rounded-lg pl-10 pr-4 py-2.5
                                       focus:outline-none
                                       focus:ring-2 focus:ring-blue-400"
                        />

                    </div>

                    <p className="text-sm text-gray-600">

                        Total Agencies:

                        <span className="font-bold text-blue-700 ml-2">
                            {agencies.length}
                        </span>

                    </p>

                </div>

            </div>


            {/* Loading State */}

            {loading ? (

                <div className="flex flex-col items-center
                                justify-center py-20">

                    <LoaderCircle
                        size={40}
                        className="animate-spin text-blue-600"
                    />

                    <p className="text-gray-500 mt-4">
                        Loading agencies...
                    </p>

                </div>

            ) : error ? (

                /* Error State */

                <div className="bg-red-50 border border-red-200
                                rounded-xl p-8 text-center">

                    <AlertCircle
                        size={36}
                        className="mx-auto text-red-500 mb-3"
                    />

                    <h3 className="font-semibold text-red-700">
                        Unable to retrieve agencies
                    </h3>

                    <p className="text-sm text-red-600 mt-2">
                        {error}
                    </p>

                    <button
                        onClick={fetchAgencies}
                        className="mt-4 bg-red-600 text-white
                                   px-5 py-2 rounded-lg
                                   hover:bg-red-700"
                    >

                        Try Again

                    </button>

                </div>

            ) : filteredAgencies.length === 0 ? (

                /* Empty State */

                <div className="bg-white border border-gray-200
                                rounded-xl p-12 text-center">

                    <Building2
                        size={48}
                        className="mx-auto text-gray-300 mb-4"
                    />

                    <h3 className="text-lg font-semibold text-gray-700">
                        No Agencies Found
                    </h3>

                    <p className="text-gray-500 mt-2">

                        {search.trim()
                            ? "Try changing your search."
                            : "No agencies have been registered yet."}

                    </p>

                    {!search.trim() && (

                        <button
                            onClick={() => nav("/agencyreg")}
                            className="inline-flex items-center gap-2
                                       mt-5 bg-blue-600 text-white
                                       px-5 py-2.5 rounded-lg
                                       hover:bg-blue-700"
                        >

                            <Plus size={18} />

                            Register First Agency

                        </button>

                    )}

                </div>

            ) : (

                /* Agency Table */

                <div className="bg-white border border-gray-200
                                rounded-xl shadow-sm overflow-hidden">

                    <div className="px-5 py-4 border-b border-gray-200">

                        <h3 className="font-semibold text-gray-800">
                            Registered Agencies
                        </h3>

                        <p className="text-sm text-gray-500 mt-1">

                            Showing {filteredAgencies.length} of{" "}
                            {agencies.length} agencies

                        </p>

                    </div>

                    <div className="overflow-x-auto">

                        <table className="w-full text-sm">

                            <thead className="bg-blue-800 text-white">

                                <tr className="text-left">

                                    <th className="p-4">
                                        Agency Name
                                    </th>

                                    <th className="p-4">
                                        Agency Type
                                    </th>

                                    <th className="p-4">
                                        Contact Person
                                    </th>

                                    <th className="p-4">
                                        Designation
                                    </th>

                                    <th className="p-4">
                                        Email
                                    </th>

                                    <th className="p-4">
                                        Phone
                                    </th>

                                    <th className="p-4">
                                        Address
                                    </th>

                                    <th className="p-4">
                                        Actions
                                    </th>

                                </tr>

                            </thead>

                            <tbody>

                                {filteredAgencies.map(agency => (

                                    <tr
                                        key={agency.id}
                                        className="border-b border-gray-100
                                                   hover:bg-blue-50
                                                   transition-colors"
                                    >

                                        <td className="p-4 font-semibold
                                                       text-gray-800">

                                            {agency.agencyName}

                                        </td>

                                        <td className="p-4">

                                            <span className="inline-block
                                                             bg-blue-100
                                                             text-blue-700
                                                             px-3 py-1
                                                             rounded-full
                                                             text-xs">

                                                {agency.agencyType}

                                            </span>

                                        </td>

                                        <td className="p-4">

                                            {agency.contactPerson}

                                        </td>

                                        <td className="p-4">

                                            {agency.designation}

                                        </td>

                                        <td className="p-4">

                                            {agency.email}

                                        </td>

                                        <td className="p-4 whitespace-nowrap">

                                            {agency.phone}

                                        </td>

                                        <td className="p-4 min-w-40">

                                            {agency.address}

                                        </td>


                                        {/* Edit and Delete Buttons */}

                                        <td className="p-4">

                                            <div className="flex items-center
                                                            gap-2">

                                                <button
                                                    onClick={() =>
                                                        editAgency(agency)
                                                    }
                                                    className="inline-flex
                                                               items-center
                                                               gap-2
                                                               bg-blue-50
                                                               text-blue-700
                                                               border
                                                               border-blue-200
                                                               px-3 py-2
                                                               rounded-lg
                                                               font-medium
                                                               hover:bg-blue-100
                                                               transition-colors"
                                                >

                                                    <Pencil size={16} />

                                                    Edit

                                                </button>

                                                <button
                                                    onClick={() =>
                                                        openDeleteModal(agency)
                                                    }
                                                    className="inline-flex
                                                               items-center
                                                               gap-2
                                                               bg-red-50
                                                               text-red-700
                                                               border
                                                               border-red-200
                                                               px-3 py-2
                                                               rounded-lg
                                                               font-medium
                                                               hover:bg-red-100
                                                               transition-colors"
                                                >

                                                    <Trash2 size={16} />

                                                    Delete

                                                </button>

                                            </div>

                                        </td>

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                    </div>

                </div>

            )}


            {/* Delete Confirmation Modal */}

            {selectedAgency && (

                <div className="fixed inset-0 z-50
                                bg-black/50 backdrop-blur-sm
                                flex items-center justify-center p-4">

                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="delete-agency-title"
                        className="bg-white rounded-2xl shadow-2xl
                                   w-full max-w-md relative
                                   overflow-hidden"
                    >

                        {/* Close Button */}

                        <button
                            onClick={closeDeleteModal}
                            disabled={deleting}
                            aria-label="Close confirmation"
                            className="absolute top-4 right-4
                                       text-gray-400 hover:text-gray-700
                                       disabled:opacity-50"
                        >

                            <X size={22} />

                        </button>


                        <div className="p-6">

                            {/* Delete Icon */}

                            <div className="w-16 h-16 rounded-full
                                            bg-red-100 flex items-center
                                            justify-center mx-auto mb-4">

                                <Trash2
                                    size={30}
                                    className="text-red-600"
                                />

                            </div>


                            {/* Modal Title */}

                            <h2
                                id="delete-agency-title"
                                className="text-xl font-bold
                                           text-gray-800 text-center"
                            >

                                Delete Agency?

                            </h2>

                            <p className="text-gray-500 text-sm
                                          text-center mt-2">

                                Are you sure you want to delete
                                this agency?

                            </p>


                            {/* Selected Agency Details */}

                            <div className="bg-gray-50 border
                                            border-gray-200
                                            rounded-lg p-4 mt-5">

                                <p className="font-semibold text-gray-800">

                                    {selectedAgency.agencyName}

                                </p>

                                <p className="text-sm text-gray-500 mt-1">

                                    {selectedAgency.agencyType}

                                </p>

                                <p className="text-sm text-gray-500
                                              mt-1 break-all">

                                    {selectedAgency.email}

                                </p>

                            </div>


                            {/* Warning Message */}

                            <div className="flex items-start gap-3
                                            bg-yellow-50 border
                                            border-yellow-200
                                            rounded-lg p-3 mt-4">

                                <AlertTriangle
                                    size={20}
                                    className="text-yellow-600 shrink-0"
                                />

                                <div className="text-sm text-yellow-800">

                                    <p className="font-semibold mb-1">

                                        Important

                                    </p>

                                    <p>

                                        This will permanently remove the
                                        agency and its associated login
                                        account. This action cannot
                                        be undone.

                                    </p>

                                </div>

                            </div>


                            {/* Dependency Information */}

                            <p className="text-xs text-gray-500 mt-3">

                                Agencies with existing scheme allocations,
                                complaints or submitted reports cannot
                                be deleted.

                            </p>


                            {/* Delete Error */}

                            {deleteError && (

                                <div
                                    role="alert"
                                    className="flex items-start gap-2
                                               bg-red-50 border
                                               border-red-200
                                               rounded-lg p-3 mt-4"
                                >

                                    <AlertCircle
                                        size={20}
                                        className="text-red-600 shrink-0"
                                    />

                                    <p className="text-sm text-red-700">

                                        {deleteError}

                                    </p>

                                </div>

                            )}

                        </div>


                        {/* Modal Buttons */}

                        <div className="flex justify-end gap-3
                                        bg-gray-50 border-t
                                        border-gray-200 p-4">

                            <button
                                onClick={closeDeleteModal}
                                disabled={deleting}
                                className="px-5 py-2.5
                                           border border-gray-300
                                           bg-white rounded-lg
                                           text-gray-700 font-medium
                                           hover:bg-gray-100
                                           disabled:opacity-60"
                            >

                                Cancel

                            </button>

                            <button
                                onClick={deleteAgency}
                                disabled={deleting}
                                className="flex items-center gap-2
                                           bg-red-600 text-white
                                           px-5 py-2.5 rounded-lg
                                           font-semibold hover:bg-red-700
                                           disabled:opacity-60
                                           disabled:cursor-not-allowed"
                            >

                                {deleting ? (

                                    <>

                                        <LoaderCircle
                                            size={18}
                                            className="animate-spin"
                                        />

                                        Deleting...

                                    </>

                                ) : (

                                    <>

                                        <Trash2 size={18} />

                                        Delete Agency

                                    </>

                                )}

                            </button>

                        </div>

                    </div>

                </div>

            )}

        </div>

    );

}

export default Agency;