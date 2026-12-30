import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { api, Header, Notice, useLoad, money, input, primary, secondary, errorText } from "./AllocationUI";

export const statusText = value => String(value??"").replaceAll("_"," ");
export const localToday = () => {
    const d = new Date();
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
};
export function ProgressBar({title,value,color="bg-blue-600"}) {
    const n = Number(value??0);
    return <div className="space-y-1">
        <div className="flex justify-between gap-2 text-sm"><span className="text-gray-600">{title}</span><span className="font-semibold">{n.toLocaleString("en-IN",{maximumFractionDigits:2})}%</span></div>
        <div className="h-2.5 rounded-full bg-gray-200 overflow-hidden" role="progressbar" aria-label={title} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.max(0,Math.min(100,n))}>
            <div className={"h-full rounded-full "+color} style={{width:Math.max(0,Math.min(100,n))+"%"}}/>
        </div>
    </div>;
}
export function ProgressSummary({data}) {
    if (!data) return null;
    return <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2">
            {[["Allocated",data.allocatedAmount],["Utilized",data.utilizedAmount],["Unutilized",data.remainingAmount]].map(([k,v])=><div key={k} className="bg-blue-50 rounded-lg p-3">
                <p className="text-xs text-gray-600">{k}</p><p className="font-semibold text-blue-900 break-words">{money(v)}</p>
            </div>)}
        </div>
        <ProgressBar title="Financial progress" value={data.financialProgressPercentage}/>
        <ProgressBar title="Approved physical progress" value={data.physicalProgressPercentage} color="bg-green-600"/>
    </div>;
}
export function Badge({status}) {
    const style = ["APPROVED","COMPLETED"].includes(status)?"bg-green-100 text-green-800":
        ["REJECTED","CANCELLED"].includes(status)?"bg-red-100 text-red-800":
        status==="PENDING"?"bg-amber-100 text-amber-800":"bg-blue-100 text-blue-800";
    return <span className={"h-fit rounded-full px-3 py-1 text-xs font-semibold "+style}>{statusText(status)}</span>;
}
function PhotoDownload({record}) {
    const [busy,setBusy]=useState(false);
    const download=async()=>{
        if(busy)return;
        setBusy(true);
        try {
            const res=await api.get("/progress/photo/"+record.id,{responseType:"blob"});
            const url=URL.createObjectURL(res.data);
            const a=document.createElement("a");
            a.href=url;a.download=record.photoName||"project-photo";
            document.body.appendChild(a);a.click();a.remove();
            setTimeout(()=>URL.revokeObjectURL(url),1000);
        }catch(e){toast.error("Unable to download the photo. Check your login and access.");}
        finally{setBusy(false);}
    };
    return <button className={secondary+" text-blue-700 text-sm"} disabled={busy} onClick={download}>{busy?"Downloading...":"Download supporting photo"}</button>;
}
function ProgressRecord({record:r,onReview}) {
    return <article className="bg-white border rounded-xl p-5 space-y-4 shadow-sm min-w-0">
        <div className="flex justify-between gap-3">
            <div className="min-w-0"><h3 className="font-bold text-gray-900 break-words">{r.projectName}</h3><p className="text-sm text-gray-500">{r.schemeName}</p></div>
            <Badge status={r.status}/>
        </div>
        <p className="text-sm text-gray-600">{r.agencyName} · {r.stateName}</p>
        <ProgressBar title="Submitted progress" value={r.progressPercentage}/>
        <ProgressBar title="Current approved progress" value={r.approvedProgressPercentage} color="bg-green-600"/>
        <div className="text-sm space-y-1"><p className="font-semibold">Work completed</p><p className="whitespace-pre-wrap break-words">{r.workCompleted}</p></div>
        <div className="text-sm space-y-1"><p className="font-semibold">Challenges / delays</p><p className="whitespace-pre-wrap break-words">{r.challenges||"None reported"}</p></div>
        <p className="text-xs text-gray-500">Submitted: {String(r.submittedDate??"").replace("T"," ").slice(0,16)}</p>
        <div className="border-t pt-3 space-y-2"><p className="text-xs text-gray-500 break-all">{r.photoName}</p><PhotoDownload record={r}/></div>
        {r.status!=="PENDING"&&<div className="bg-gray-50 rounded-lg p-3 space-y-1 text-sm">
            <p className="font-semibold">State remarks</p><p className="whitespace-pre-wrap break-words">{r.remarks||"No remarks"}</p>
            <p className="text-xs text-gray-500">{r.reviewedBy} {String(r.reviewedDate??"").replace("T"," ").slice(0,16)}</p>
        </div>}
        {onReview&&r.status==="PENDING"&&<div className="flex flex-wrap gap-2 border-t pt-4">
            <button className="bg-green-700 text-white rounded-lg px-4 py-2 font-semibold" onClick={()=>onReview(r,"APPROVED")}>Approve</button>
            <button className="bg-red-600 text-white rounded-lg px-4 py-2 font-semibold" onClick={()=>onReview(r,"REJECTED")}>Reject</button>
        </div>}
    </article>;
}

export function ProgressList({role="AGENCY"}) {
    const state=role==="STATE", central=role==="CENTRAL";
    const result=useLoad("/progress/"+role.toLowerCase());
    const [params,setParams]=useSearchParams();
    const nav=useNavigate();
    const id=params.get("allocationId")||"";
    const [status,setStatus]=useState(state&&!id?"PENDING":"ALL");
    const [search,setSearch]=useState("");
    const [review,setReview]=useState(null),[remarks,setRemarks]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
    const records=Array.isArray(result.data)?result.data:[];
    const projects=[...new Map(records.map(r=>[String(r.allocationId),r.projectName])).entries()];
    if(id&&!projects.some(([k])=>k===id))projects.push([id,"Project #"+id]);
    const scope=records.filter(r=>!id||String(r.allocationId)===id);
    const rows=scope.filter(r=>(status==="ALL"||r.status===status)&&
        [r.projectName,r.schemeName,r.agencyName,r.stateName,r.workCompleted].some(v=>String(v??"").toLowerCase().includes(search.trim().toLowerCase())));
    const open=(record,action)=>{setReview({record,action});setRemarks("");setError("");};
    const submit=async e=>{
        e.preventDefault();
        if(busy||!review)return;
        if(review.action==="REJECTED"&&!remarks.trim())return setError("Rejection reason is required.");
        setBusy(true);setError("");
        try{
            await api.put("/progress/review/"+review.record.id,{status:review.action,remarks:remarks.trim()});
            toast.success(review.action==="APPROVED"?"Progress approved":"Progress rejected");
            setReview(null);result.reload();
        }catch(e){setError(errorText(e));}finally{setBusy(false);}
    };
    return <div className="space-y-6">
        <Header title={state?"Verify Progress":central?"Central Progress History":"Progress History"} description={state?"Review project updates and supporting photos.":central?"View progress submissions under your schemes.":"Track your submitted and verified physical progress."}>
            {!state&&!central&&<button className="bg-white text-blue-800 px-4 py-2 rounded-lg font-semibold" onClick={()=>nav("/updateprogress"+(id?"?allocationId="+encodeURIComponent(id):""))}>Update Progress</button>}
            {central&&<button className="bg-white text-blue-800 px-4 py-2 rounded-lg" onClick={()=>nav("/projectmonitoring")}>Back to Projects</button>}
        </Header>
        <Notice {...result}/>
        {result.data&&<>
            <div className="grid grid-cols-3 gap-3">
                {["PENDING","APPROVED","REJECTED"].map(s=><div key={s} className="bg-white border rounded-xl p-4"><p className="text-xs text-gray-600">{statusText(s)}</p><p className="text-xl font-bold text-blue-900">{scope.filter(r=>r.status===s).length}</p></div>)}
            </div>
            <div className="bg-white border rounded-xl p-4 grid lg:grid-cols-3 gap-3">
                <input className={input} aria-label="Search updates" placeholder="Search project, agency, state..." value={search} onChange={e=>setSearch(e.target.value)}/>
                <select className={input} aria-label="Project filter" value={id} onChange={e=>setParams(e.target.value?{allocationId:e.target.value}:{})}><option value="">All projects</option>{projects.map(([k,v])=><option key={k} value={k}>{v} (#{k})</option>)}</select>
                <select className={input} aria-label="Status filter" value={status} onChange={e=>setStatus(e.target.value)}>{["ALL","PENDING","APPROVED","REJECTED"].map(s=><option key={s}>{s}</option>)}</select>
            </div>
            <div className="flex justify-between items-center"><p className="text-sm text-gray-500">Showing {rows.length} of {scope.length} updates</p><button className={secondary} onClick={result.reload}>Refresh</button></div>
            {rows.length?<div className="grid xl:grid-cols-2 gap-4">{rows.map(r=><ProgressRecord key={r.id} record={r} onReview={state?open:null}/>)}</div>:<p className="bg-white rounded-xl p-8 text-center text-gray-500">No matching progress updates.</p>}
        </>}
        {review&&<div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <form role="dialog" aria-modal="true" aria-labelledby="review-progress-title" onSubmit={submit} className="bg-white rounded-xl p-6 max-w-md w-full space-y-4">
                <h3 id="review-progress-title" className="text-xl font-bold">{review.action==="APPROVED"?"Approve progress?":"Reject progress?"}</h3>
                <p>{review.record.projectName} · {review.record.progressPercentage}%</p>
                <p className="text-sm text-gray-600">{review.action==="APPROVED"?"Confirm after verifying the photo and work. This updates official physical progress.":"Rejected updates do not change official progress."}</p>
                <label className="block text-sm font-semibold">{review.action==="REJECTED"?"Rejection reason":"Verification remarks (optional)"}<textarea className={input+" mt-2"} value={remarks} onChange={e=>setRemarks(e.target.value)} rows={4} maxLength={2000} disabled={busy} required={review.action==="REJECTED"}/></label>
                {error&&<p role="alert" className="text-red-700 text-sm">{error}</p>}
                <div className="flex justify-end gap-2"><button type="button" className={secondary} disabled={busy} onClick={()=>setReview(null)}>Cancel</button><button type="submit" className={(review.action==="APPROVED"?"bg-green-700":"bg-red-600")+" text-white rounded-lg px-4 py-2 disabled:opacity-50"} disabled={busy}>{busy?"Saving...":"Confirm"}</button></div>
            </form>
        </div>}
    </div>;
}
