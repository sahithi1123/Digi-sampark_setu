import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { api, Header, Notice, useLoad, input, secondary, errorText } from "./AllocationUI";
import { ProgressSummary, Badge, statusText } from "./ProgressUI";

function ProjectCard({data,state,onComplete}) {
    const nav=useNavigate();
    const id=data.allocationId;
    return <article className="bg-white border rounded-xl p-5 space-y-4 shadow-sm min-w-0">
        <div className="flex justify-between gap-3">
            <div className="min-w-0"><h3 className="font-bold text-gray-900 break-words">{data.projectName}</h3><p className="text-sm text-gray-500">{data.schemeName}</p></div>
            <Badge status={data.status}/>
        </div>
        <div className="text-sm space-y-1 text-gray-600"><p><b>Agency:</b> {data.agencyName}</p><p><b>Region:</b> {data.stateName}</p><p><b>Location:</b> {data.location}</p><p><b>Dates:</b> {data.startDate} – {data.expectedEndDate}</p></div>
        <ProgressSummary data={data}/>
        <p className="text-xs text-gray-500">Unutilized funds are before pending expense claims.</p>
        <div className="flex justify-end flex-wrap gap-2 pt-3 border-t">
            <button className={secondary} onClick={()=>nav((state?"/verifyprogress":"/centralprogress")+"?allocationId="+id)}>Progress History</button>
            {state&&<button className={secondary} onClick={()=>nav("/verifyexpenditure?allocationId="+id)}>Expenditures</button>}
            {state&&data.status==="IN_PROGRESS"&&Number(data.physicalProgressPercentage)===100&&<button className="bg-green-700 hover:bg-green-800 text-white font-semibold px-4 py-2 rounded-lg" onClick={()=>onComplete(data)}>Complete Project</button>}
        </div>
    </article>;
}
function StateProject({allocation,onComplete}) {
    // State has an allocation list but no bulk progress-summary endpoint.
    const result=useLoad("/progress/summary/"+allocation.id);
    return <div><Notice {...result}/>{result.data&&<ProjectCard data={result.data} state onComplete={onComplete}/>}</div>;
}
export default function ProjectMonitoring({state=false}) {
    const result=useLoad(state?"/allocation/state":"/progress/central/projects");
    const [params,setParams]=useSearchParams();
    const [status,setStatus]=useState("ALL"),[search,setSearch]=useState("");
    const [selected,setSelected]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
    const [revision,setRevision]=useState(0);
    const id=params.get("allocationId")||"";
    const records=Array.isArray(result.data)?result.data:[];
    const rows=records.filter(r=>(!id||String(state?r.id:r.allocationId)===id)&&
        (status==="ALL"||r.status===status)&&[r.projectName,r.schemeName,r.agencyName,r.stateName,r.location].some(v=>String(v??"").toLowerCase().includes(search.trim().toLowerCase())));
    const complete=async()=>{
        if(busy||!selected)return;
        setBusy(true);setError("");
        try {
            await api.put("/progress/complete/"+selected.allocationId);
            toast.success("Project completed successfully");
            setSelected(null);result.reload();setRevision(r=>r+1);
        }catch(e){setError(errorText(e));}finally{setBusy(false);}
    };
    return <div className="space-y-6">
        <Header title={state?"Project Tracking":"Project Monitoring"} description={state?"Track verified physical and financial progress and complete eligible projects.":"Monitor projects under your schemes across States and agencies."}/>
        <Notice {...result}/>
        {result.data&&<>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {[["Total projects",records.length],["In progress",records.filter(r=>r.status==="IN_PROGRESS").length],["Completed",records.filter(r=>r.status==="COMPLETED").length],["Assigned",records.filter(r=>r.status==="ASSIGNED").length]].map(([k,v])=><div key={k} className="bg-white border rounded-xl p-4"><p className="text-sm text-gray-600">{k}</p><p className="text-xl font-bold text-blue-900">{v}</p></div>)}
            </div>
            <div className="bg-white border rounded-xl p-4 grid md:grid-cols-2 gap-3">
                <input className={input} value={search} onChange={e=>setSearch(e.target.value)} aria-label="Search projects" placeholder="Search projects, schemes, agencies or States"/>
                <select className={input} value={status} onChange={e=>setStatus(e.target.value)} aria-label="Project status">{["ALL","ASSIGNED","IN_PROGRESS","COMPLETED","CANCELLED"].map(s=><option key={s} value={s}>{statusText(s)}</option>)}</select>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm text-gray-500">Showing {rows.length} of {records.length} projects</p><div className="flex gap-2">{id&&<button className={secondary} onClick={()=>setParams({})}>Show all projects</button>}<button className={secondary} onClick={()=>{result.reload();setRevision(r=>r+1);}}>Refresh</button></div></div>
            {!rows.length?<p className="bg-white text-center p-8 rounded-xl text-gray-500">No matching projects.</p>:<div className="grid xl:grid-cols-2 gap-4">
                {rows.map(r=>state?<StateProject key={r.id+"-"+revision} allocation={r} onComplete={row=>{setSelected(row);setError("");}}/>:<ProjectCard key={r.allocationId} data={r}/>)}
            </div>}
        </>}
        {selected&&<div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div role="dialog" aria-modal="true" aria-labelledby="complete-title" className="bg-white rounded-xl max-w-md w-full p-6 space-y-4">
                <h3 id="complete-title" className="text-xl font-bold">Complete project?</h3>
                <p>{selected.projectName}</p>
                <p className="text-sm text-gray-600">All pending progress updates and expenditure claims must be resolved. Completing the project prevents new submissions. Unused funds remain recorded.</p>
                {error&&<p role="alert" className="bg-red-50 p-3 text-red-700 rounded-lg">{error}</p>}
                <div className="flex justify-end gap-2"><button className={secondary} disabled={busy} onClick={()=>setSelected(null)}>Cancel</button><button className="bg-green-700 text-white rounded-lg px-4 py-2 disabled:opacity-50" disabled={busy} onClick={complete}>{busy?"Completing...":"Confirm Completion"}</button></div>
            </div>
        </div>}
    </div>;
}
