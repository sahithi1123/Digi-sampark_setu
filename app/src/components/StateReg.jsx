import axios from "axios";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  MapPin,
  Landmark,
  Eye,
  EyeOff,
  UserPlus
} from "lucide-react";

import { states, unionTerritories } from "../config/regions";

function StateReg() {

  const nav = useNavigate();

  const [form, setform] = useState({
    name: "",
    email: "",
    password: "",
    regionType: "STATE"
  });

  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const change = (e) => {
    setform({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const changeRegion = (type) => {
    setform({
      ...form,
      regionType: type,
      name: ""
    });
  };

  const regions =
    form.regionType === "STATE"
      ? states
      : unionTerritories;

  const submit = async (e) => {

    e.preventDefault();

    const regex =
      /^[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+\.)*(gov\.in|nic\.in)$/;

    if (!regex.test(form.email)) {
      toast.error("Only official government emails are allowed");
      return;
    }

    setLoading(true);

    try {

      const result = await axios.post(
        "http://localhost:8082/api/state/register",
        form,
        {
          withCredentials: true
        }
      );

      toast.success(
        result.data || "Registered successfully"
      );

      nav("/centraldash");

    } catch (err) {

      const message = err.response?.data;

      toast.error(
        typeof message === "string"
          ? message
          : message?.message || "Registration failed"
      );

    } finally {

      setLoading(false);

    }
  };

  return (

    <div className="w-full flex justify-center py-6 px-2">

      <div className="w-full max-w-2xl bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200">

        {/* Header */}

        <div className="bg-gradient-to-r from-blue-700 to-blue-500 text-white px-6 py-5 text-center">

          <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mx-auto mb-2">

            <Landmark
              size={25}
              className="text-blue-700"
            />

          </div>

          <h2 className="text-xl font-bold">
            Register State / UT
          </h2>

          <p className="text-sm text-blue-100 mt-1">
            Register a State or Union Territory administration
          </p>

        </div>

        {/* Registration Form */}

        <form
          onSubmit={submit}
          className="p-6 space-y-5"
        >

          <h3 className="text-lg font-semibold text-blue-800 border-b border-blue-100 pb-2">
            Registration Details
          </h3>

          {/* Region Type */}

          <div>

            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Region Type
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

              <button
                type="button"
                onClick={() => changeRegion("STATE")}
                aria-pressed={form.regionType === "STATE"}
                className={`flex items-center justify-center gap-2 p-3 rounded-lg border transition-all ${
                  form.regionType === "STATE"
                    ? "bg-blue-50 border-blue-600 text-blue-700 ring-1 ring-blue-600"
                    : "bg-gray-50 border-gray-200 text-gray-600 hover:bg-blue-50"
                }`}
              >

                <MapPin size={19} />

                <span className="font-medium">
                  State
                </span>

              </button>

              <button
                type="button"
                onClick={() => changeRegion("UT")}
                aria-pressed={form.regionType === "UT"}
                className={`flex items-center justify-center gap-2 p-3 rounded-lg border transition-all ${
                  form.regionType === "UT"
                    ? "bg-blue-50 border-blue-600 text-blue-700 ring-1 ring-blue-600"
                    : "bg-gray-50 border-gray-200 text-gray-600 hover:bg-blue-50"
                }`}
              >

                <Landmark size={19} />

                <span className="font-medium">
                  Union Territory
                </span>

              </button>

            </div>

          </div>

          {/* Region Selection */}

          <div>

            <label
              htmlFor="regionName"
              className="block text-sm font-semibold text-gray-700 mb-2"
            >
              Select {
                form.regionType === "STATE"
                  ? "State"
                  : "Union Territory"
              }
            </label>

            <select
              id="regionName"
              name="name"
              value={form.name}
              onChange={change}
              required
              className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >

              <option value="">
                Select {
                  form.regionType === "STATE"
                    ? "State"
                    : "Union Territory"
                }
              </option>

              {regions.map((region) => (

                <option
                  key={region.value}
                  value={region.value}
                >
                  {region.label}
                </option>

              ))}

            </select>

          </div>

          {/* Email */}

          <div>

            <label
              htmlFor="stateEmail"
              className="block text-sm font-semibold text-gray-700 mb-2"
            >
              Official Government Email
            </label>

            <input
              id="stateEmail"
              name="email"
              type="email"
              value={form.email}
              placeholder="Enter official email"
              onChange={change}
              required
              className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            <p className="text-xs text-gray-500 mt-1">
              Only .gov.in and .nic.in email addresses are allowed.
            </p>

          </div>

          {/* Password */}

          <div>

            <label
              htmlFor="statePassword"
              className="block text-sm font-semibold text-gray-700 mb-2"
            >
              Password
            </label>

            <div className="relative">

              <input
                id="statePassword"
                name="password"
                type={showPassword ? "text" : "password"}
                value={form.password}
                placeholder="Enter password"
                onChange={change}
                autoComplete="new-password"
                required
                className="w-full px-4 py-2.5 pr-12 rounded-lg border border-gray-300 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={
                  showPassword ? "Hide password" : "Show password"
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-blue-600"
              >

                {showPassword
                  ? <EyeOff size={19} />
                  : <Eye size={19} />
                }

              </button>

            </div>

          </div>

          {/* Submit Button */}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex justify-center items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
          >

            <UserPlus size={19} />

            {loading
              ? "Registering..."
              : form.regionType === "STATE"
                ? "Register State"
                : "Register Union Territory"
            }

          </button>

        </form>

        {/* Footer */}

        <div className="bg-blue-50 border-t border-blue-100 text-center text-xs text-gray-500 py-3">

          Digi-Sampark Setu | Ministry of Social Justice and Empowerment

        </div>

      </div>

    </div>

  );
}

export default StateReg;