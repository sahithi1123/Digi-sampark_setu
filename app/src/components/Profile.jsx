import axios from "axios"
import { useEffect, useState } from "react"

function Profile() {

    const [profile, setprofile] = useState({})

    useEffect(() => {

        const fetchprofile = async () => {
            try {
                const res = await axios.get(
                    "http://localhost:8082/api/user/profile",
                    {
                        withCredentials: true
                    }
                )

                setprofile(res.data)
                console.log(res.data)

            } catch (err) {
                console.log(err)
            }
        }

        fetchprofile()

    }, [])

    return (
        <div className="px-4 py-4">

            <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-lg overflow-hidden border border-blue-100">

                {/* Profile Header */}

                <div className="bg-gradient-to-r from-blue-700 to-blue-500 px-5 py-4 text-white text-center">

                    <div className="w-14 h-14 mx-auto bg-white text-blue-700 rounded-full flex items-center justify-center text-2xl font-bold shadow-md border-2 border-blue-200">
                        {profile.email?.charAt(0).toUpperCase()}
                    </div>

                    <h2 className="text-xl font-bold mt-2">
                        User Profile
                    </h2>

                    <p className="text-blue-100 text-sm mt-1">
                        Digi-Sampark Setu
                    </p>

                    <span className="inline-block mt-2 px-3 py-1 bg-white text-blue-700 rounded-full text-xs font-semibold">
                        {profile.role}
                    </span>

                </div>

                {/* Profile Details */}

                <div className="p-4 md:p-6">

                    <h3 className="text-lg font-bold text-blue-800 border-b border-blue-200 pb-2 mb-4">
                        Account Information
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">

                        {/* Common Fields */}

                        <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                            <p className="text-sm text-gray-500 font-medium">
                                Email Address
                            </p>
                            <p className="text-gray-800 font-semibold mt-1 break-all">
                                {profile.email}
                            </p>
                        </div>

                        <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                            <p className="text-sm text-gray-500 font-medium">
                                Role
                            </p>
                            <p className="text-gray-800 font-semibold mt-1">
                                {profile.role}
                            </p>
                        </div>

                        {/* State Profile */}

                        {profile.role === "STATE" && (
                            <>
                                <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                                    <p className="text-sm text-gray-500 font-medium">
                                        State
                                    </p>
                                    <p className="text-gray-800 font-semibold mt-1">
                                        {profile.state}
                                    </p>
                                </div>
                            </>
                        )}

                        {/* Agency Profile */}

                        {profile.role === "AGENCY" && (
                            <>
                                <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                                    <p className="text-sm text-gray-500 font-medium">
                                        Agency Name
                                    </p>
                                    <p className="text-gray-800 font-semibold mt-1">
                                        {profile.agencyName}
                                    </p>
                                </div>

                                <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                                    <p className="text-sm text-gray-500 font-medium">
                                        Agency Type
                                    </p>
                                    <p className="text-gray-800 font-semibold mt-1">
                                        {profile.agencyType}
                                    </p>
                                </div>

                                <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                                    <p className="text-sm text-gray-500 font-medium">
                                        Contact Person
                                    </p>
                                    <p className="text-gray-800 font-semibold mt-1">
                                        {profile.contactPerson}
                                    </p>
                                </div>

                                <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                                    <p className="text-sm text-gray-500 font-medium">
                                        Designation
                                    </p>
                                    <p className="text-gray-800 font-semibold mt-1">
                                        {profile.designation}
                                    </p>
                                </div>

                                <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                                    <p className="text-sm text-gray-500 font-medium">
                                        Phone Number
                                    </p>
                                    <p className="text-gray-800 font-semibold mt-1">
                                        {profile.phone}
                                    </p>
                                </div>

                                <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                                    <p className="text-sm text-gray-500 font-medium">
                                        State
                                    </p>
                                    <p className="text-gray-800 font-semibold mt-1">
                                        {profile.state}
                                    </p>
                                </div>

                                <div className="bg-blue-50 p-3 rounded-lg border border-blue-100 md:col-span-2">
                                    <p className="text-sm text-gray-500 font-medium">
                                        Address
                                    </p>
                                    <p className="text-gray-800 font-semibold mt-1">
                                        {profile.address}
                                    </p>
                                </div>
                            </>
                        )}

                        {/* Citizen Profile */}

                        {profile.role === "CITIZEN" && (
                            <>
                                <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                                    <p className="text-sm text-gray-500 font-medium">
                                        Full Name
                                    </p>
                                    <p className="text-gray-800 font-semibold mt-1">
                                        {profile.name}
                                    </p>
                                </div>

                                <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                                    <p className="text-sm text-gray-500 font-medium">
                                        Phone Number
                                    </p>
                                    <p className="text-gray-800 font-semibold mt-1">
                                        {profile.phone}
                                    </p>
                                </div>

                                <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                                    <p className="text-sm text-gray-500 font-medium">
                                        State
                                    </p>
                                    <p className="text-gray-800 font-semibold mt-1">
                                        {profile.state}
                                    </p>
                                </div>

                                <div className="bg-blue-50 p-3 rounded-lg border border-blue-100 md:col-span-2">
                                    <p className="text-sm text-gray-500 font-medium">
                                        Address
                                    </p>
                                    <p className="text-gray-800 font-semibold mt-1">
                                        {profile.address}
                                    </p>
                                </div>
                            </>
                        )}

                    </div>

                </div>

                {/* Footer */}

                <div className="bg-blue-50 border-t border-blue-100 px-3 py-2 text-center">
                    <p className="text-xs text-gray-500">
                        Digi-Sampark Setu | Ministry of Social Justice and Empowerment
                    </p>
                </div>

            </div>

        </div>
    )
}

export default Profile