import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { api, Header, Notice, useLoad, money, input, primary, secondary, errorText } from "./AllocationUI";

export function AllocationList({ agency = false }) {
    const nav = useNavigate();
    const result = useLoad(agency ? "/allocation/agency" : "/allocation/state");
    const [search,setSearch] = useState("");
    const [status,setStatus] = useState("ALL");
    const [selected,setSelected] = useState(null);
    const [busy,setBusy] = useState(false);
    const [error,setError] = useState("");
    const rows = (result.data ?? []).filter(a =>
        (status==="ALL" || a.status===status) &&
        [a.projectName,a.schemeName,a.agencyName,a.location].some(v =>
            String(v??"").toLowerCase().includes(search.toLowerCase()))
    );
    const cancel = async () => {
        if(!selected||busy)return;
        setBusy(true);setError("");
        try {
            await api.put("/allocation/cancel/"+selected.id);
            toast.success("Allocation cancelled successfully");
            setSelected(null); result.reload();
        }catch(e){setError(errorText(e));}
        finally{setBusy(false);}
    };
    return <div className="space-y-6">
        <Header title={agency?"Assigned Schemes":"Scheme Allocations"} description={agency?"View your assigned projects and funds.":"View and manage agency allocations."}>
            {!agency&&<button className="bg-white text-blue-800 px-4 py-2 rounded-lg font-semibold" onClick={()=>nav("/allocatescheme")}>Allocate Scheme</button>}
        </Header>
        <div className="bg-white p-4 rounded-xl border border-gray-200 flex flex-col md:flex-row gap-3">
            <input className={input} aria-label="Search allocations" placeholder="Search projects, schemes or agencies" value={search} onChange={e=>setSearch(e.target.value)}/>
            <select className={input+" md:w-48"} aria-label="Allocation status" value={status} onChange={e=>setStatus(e.target.value)}>
                {["ALL","ASSIGNED","IN_PROGRESS","COMPLETED","CANCELLED"].map(s=><option key={s} value={s}>{s.replaceAll("_"," ")}</option>)}
            </select>
        </div>
        <Notice {...result}/>
        {result.data&&<>
            <p className="text-sm text-gray-500">Showing {rows.length} of {result.data.length} allocations</p>
            {!rows.length&&<p className="bg-white rounded-xl p-8 text-center text-gray-500">No allocations found.</p>}
            <div className="grid xl:grid-cols-2 gap-5">
                {rows.map(a=><article key={a.id} className="bg-white border border-gray-200 rounded-xl p-5 space-y-4 shadow-sm">
                    <div className="flex justify-between gap-3">
                        <div><h3 className="font-bold text-lg text-gray-800 break-words">{a.projectName}</h3><p className="text-sm text-gray-500">{a.schemeName}</p></div>
                        <span className={"h-fit rounded-full px-3 py-1 text-xs font-semibold "+(a.status==="CANCELLED"?"bg-red-100 text-red-700":a.status==="COMPLETED"?"bg-green-100 text-green-700":"bg-blue-100 text-blue-700")}>{a.status.replaceAll("_"," ")}</span>
                    </div>
                    <p className="text-sm text-gray-600 whitespace-pre-wrap break-words">{a.workDescription}</p>
                    <div className="text-sm text-gray-700 space-y-1">
                        <p><b>Agency:</b> {a.agencyName}</p>
                        <p><b>Region:</b> {a.stateName}</p>
                        <p><b>Location:</b> {a.location}</p>
                        <p><b>Allocated on:</b> {a.allocationDate}</p>
                        <p><b>Project dates:</b> {a.startDate} – {a.expectedEndDate}</p>
                    </div>
                    <div className="grid sm:grid-cols-3 gap-2">
                        {[["Allocated",a.allocatedAmount],["Utilized",a.utilizedAmount],["Remaining (before pending claims)",a.remainingAmount]].map(([k,v])=><div key={k} className="bg-blue-50 rounded-lg p-3"><p className="text-xs text-gray-600">{k}</p><p className="font-semibold text-blue-900 break-words">{money(v)}</p></div>)}
                    </div>
                    {a.status==="CANCELLED"&&<p className="text-sm text-red-600">Cancelled allocation — original amount retained for history.</p>}
                    <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
                        {agency?<>
                            <button className={secondary} onClick={()=>nav("/expenditurehistory?allocationId="+a.id)}>Expenditure History</button>
                            <button className={secondary} onClick={()=>nav("/progresshistory?allocationId="+a.id)}>Progress History</button>
                            {["ASSIGNED","IN_PROGRESS"].includes(a.status)&&<button className={primary} onClick={()=>nav("/updateprogress?allocationId="+a.id)}>Update Progress</button>}
                            {["ASSIGNED","IN_PROGRESS"].includes(a.status)&&<button className={primary} onClick={()=>nav("/submitexpenditure?allocationId="+a.id)}>Submit Expenditure</button>}
                        </>:<>
                            <button className={secondary} onClick={()=>nav("/verifyexpenditure?allocationId="+a.id)}>View Expenditures</button>
                            <button className={secondary} onClick={()=>nav("/verifyprogress?allocationId="+a.id)}>View Progress</button>
                            <button className={secondary} onClick={()=>nav("/projecttracking?allocationId="+a.id)}>Track Project</button>
                            {["ASSIGNED","IN_PROGRESS"].includes(a.status)&&<button className={secondary} onClick={()=>nav("/editallocation/"+a.id)}>Edit Allocation</button>}
                            {a.status==="ASSIGNED"&&Number(a.utilizedAmount)===0&&<button className="border border-red-200 bg-red-50 text-red-700 rounded-lg px-4 py-2" onClick={()=>{setSelected(a);setError("");}}>Cancel Allocation</button>}
                        </>}
                    </div>
                </article>)}
            </div>
        </>}
        {selected&&<div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div role="dialog" aria-modal="true" aria-labelledby="cancel-title" className="bg-white rounded-xl p-6 max-w-md w-full space-y-4">
                <h3 id="cancel-title" className="text-xl font-bold">Cancel allocation?</h3>
                <p>{selected.projectName}</p>
                <p className="text-sm text-gray-600">If eligible, the allocation record will be retained and {money(selected.allocatedAmount)} will become available for other allocations. Allocations with expenditure records cannot be cancelled.</p>
                {error&&<p role="alert" className="text-red-700">{error}</p>}
                <div className="flex justify-end gap-3">
                    <button className={secondary} disabled={busy} onClick={()=>setSelected(null)}>Keep Allocation</button>
                    <button className="bg-red-600 text-white rounded-lg px-4 py-2 disabled:opacity-50" disabled={busy} onClick={cancel}>{busy?"Cancelling...":"Confirm Cancellation"}</button>
                </div>
            </div>
        </div>}
    </div>;
}
export default function SchemeAllocations(){return <AllocationList/>;}
