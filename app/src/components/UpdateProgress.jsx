import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { api, Header, Notice, useLoad, input, primary, secondary, errorText } from "./AllocationUI";
import { ProgressSummary, localToday } from "./ProgressUI";

function ProgressForm({allocation,onBusy}) {
    const nav=useNavigate();
    const summary=useLoad("/progress/summary/"+allocation.id);
    const history=useLoad("/progress/allocation/"+allocation.id);
    const [percentage,setPercentage]=useState("");
    const [work,setWork]=useState("");
    const [challenges,setChallenges]=useState("");
    const [photo,setPhoto]=useState(null);
    const [busy,setBusy]=useState(false),[error,setError]=useState("");
    const previous=Number(summary.data?.physicalProgressPercentage??0);
    const pending=Array.isArray(history.data)&&history.data.some(r=>r.status==="PENDING");
    const started=!!allocation.startDate&&allocation.startDate<=localToday();
    const ready=summary.data&&Array.isArray(history.data)&&!summary.loading&&!history.loading&&!summary.error&&!history.error&&!pending&&started&&["ASSIGNED","IN_PROGRESS"].includes(summary.data.status);
    const submit=async e=>{
        e.preventDefault();if(busy||!ready)return;
        setError("");
        const p=Number(percentage);
        if(percentage===""||!Number.isInteger(p)||p<previous||p>100)return setError("Progress must be a whole number between "+previous+" and 100.");
        if(!work.trim())return setError("Enter the completed work.");
        if(!photo||!photo.size||photo.size>5*1024*1024||! /\.(jpe?g|png)$/i.test(photo.name))return setError("Select a JPG, JPEG or PNG image up to 5 MB.");
        const body=new FormData();
        body.append("allocationId",String(allocation.id));body.append("progressPercentage",String(p));
        body.append("workCompleted",work.trim());body.append("challenges",challenges.trim());body.append("photo",photo);
        setBusy(true);onBusy(true);
        try{
            await api.post("/progress/submit",body);
            toast.success("Progress submitted for State verification");
            nav("/progresshistory?allocationId="+allocation.id);
        }catch(e){setError(errorText(e));summary.reload();history.reload();}
        finally{setBusy(false);onBusy(false);}
    };
    return <div className="space-y-5">
        <Notice {...summary}/><Notice {...history}/>
        {summary.data&&<div className="bg-white rounded-xl border p-5"><ProgressSummary data={summary.data}/></div>}
        {pending&&<p className="bg-amber-50 text-amber-800 rounded-lg p-4">A progress update is awaiting verification. Wait for the State to review it before submitting again.</p>}
        {!started&&<p className="bg-amber-50 text-amber-800 rounded-lg p-4">This project has not started yet. Start date: {allocation.startDate}</p>}
        <form className="bg-white rounded-xl border p-5 space-y-4" onSubmit={submit}>
            <fieldset disabled={busy||!ready} className="space-y-4 disabled:opacity-60">
                <label className="block text-sm font-semibold">New cumulative progress percentage
                    <input className={input+" mt-1"} type="number" min={previous} max={100} step={1} value={percentage} onChange={e=>setPercentage(e.target.value)} required placeholder={String(previous)}/>
                    <span className="block text-xs text-gray-500 mt-1">Previously approved: {previous}%. Enter total work completed, not only the increase.</span>
                </label>
                <label className="block text-sm font-semibold">Work completed<textarea className={input+" mt-1"} rows={4} maxLength={2000} required value={work} onChange={e=>setWork(e.target.value)}/></label>
                <label className="block text-sm font-semibold">Challenges / delays (optional)<textarea className={input+" mt-1"} rows={3} maxLength={2000} value={challenges} onChange={e=>setChallenges(e.target.value)}/></label>
                <label className="block border border-dashed rounded-lg p-4 text-sm font-semibold">Supporting photo<input type="file" className="block w-full mt-3" accept=".jpg,.jpeg,.png" required onChange={e=>setPhoto(e.target.files?.[0]||null)}/><span className="block text-xs font-normal text-gray-500 mt-2">JPG, JPEG or PNG, up to 5 MB.</span></label>
            </fieldset>
            {error&&<p role="alert" className="bg-red-50 text-red-700 rounded-lg p-3">{error}</p>}
            <div className="flex justify-end gap-2"><button type="button" className={secondary} disabled={busy} onClick={()=>nav("/assignedschemes")}>Cancel</button><button type="submit" className={primary} disabled={busy||!ready}>{busy?"Submitting...":"Submit for Verification"}</button></div>
        </form>
    </div>;
}
export default function UpdateProgress() {
    const result=useLoad("/allocation/agency");
    const [params,setParams]=useSearchParams(),[busy,setBusy]=useState(false);
    const id=params.get("allocationId")||"";
    const allocations=(Array.isArray(result.data)?result.data:[]).filter(a=>["ASSIGNED","IN_PROGRESS"].includes(a.status));
    const allocation=allocations.find(a=>String(a.id)===id);
    return <div className="space-y-6">
        <Header title="Update Project Progress" description="Submit cumulative physical progress and a supporting photo."/>
        <Notice {...result}/>
        {result.data&&<div className="bg-white border rounded-xl p-5">
            <label className="block text-sm font-semibold">Assigned project<select className={input+" mt-1"} disabled={busy} value={allocation?id:""} onChange={e=>setParams(e.target.value?{allocationId:e.target.value}:{})}><option value="">Select project</option>{allocations.map(a=><option key={a.id} value={a.id}>{a.projectName} ({a.schemeName})</option>)}</select></label>
            {!allocations.length&&<p className="mt-3 text-sm text-gray-500">No active allocations available.</p>}
            {id&&!allocation&&<p className="mt-3 text-sm text-amber-700">The selected project is not available for updates.</p>}
        </div>}
        {allocation&&<ProgressForm key={allocation.id} allocation={allocation} onBusy={setBusy}/>}
    </div>;
}
