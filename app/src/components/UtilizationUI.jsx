import { useState } from "react";
import { toast } from "react-toastify";
import { api, money, input, secondary, Notice, useLoad, Header, errorText } from "./AllocationUI";
import { useSearchParams, useNavigate } from "react-router-dom";

export const categories = ["MATERIALS","LABOUR","EQUIPMENT","TRANSPORTATION","INFRASTRUCTURE","TRAINING","ADMINISTRATIVE","MAINTENANCE","OTHER"];
export const label = value => String(value ?? "").replaceAll("_", " ");
export const today = () => {
    const d = new Date();
    return [d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"), String(d.getDate()).padStart(2,"0")].join("-");
};

export function FundSummary({ data }) {
    if (!data) return null;
    return <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {[
            ["Allocated", data.allocatedAmount, "text-blue-900"],
            ["Approved", data.approvedAmount, "text-green-700"],
            ["Pending", data.pendingAmount, "text-amber-700"],
            ["Available to submit", data.availableAmount, "text-blue-700"]
        ].map(([name,amount,color]) => <div key={name} className="bg-blue-50 rounded-lg p-4">
            <p className="text-xs text-gray-600">{name}</p>
            <p className={"font-bold break-words "+color}>{money(amount)}</p>
        </div>)}
    </div>;
}

export function StatusBadge({status}) {
    const color = status==="APPROVED" ? "bg-green-100 text-green-800" :
        status==="REJECTED" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800";
    return <span className={"rounded-full px-3 py-1 text-xs font-semibold "+color}>{label(status)}</span>;
}

function DownloadDocument({ record }) {
    const [busy,setBusy] = useState(false);
    const download = async () => {
        if(busy) return;
        setBusy(true);
        try {
            const res = await api.get("/utilization/document/"+record.id, {responseType:"blob"});
            const url = URL.createObjectURL(res.data);
            const anchor = document.createElement("a");
            anchor.href = url;
            anchor.download = record.documentName || "supporting-document";
            document.body.appendChild(anchor);
            anchor.click();
            anchor.remove();
            setTimeout(()=>URL.revokeObjectURL(url), 1000);
        } catch(e) {
            toast.error("Unable to download supporting document. Check your login and access.");
        } finally { setBusy(false); }
    };
    return <button type="button" className={secondary+" text-blue-700 text-sm"} disabled={busy} onClick={download}>
        {busy?"Downloading...":"Download supporting document"}
    </button>;
}

function ExpenseCard({ record:r, review }) {
    return <article className="bg-white rounded-xl border border-gray-200 p-5 space-y-4 shadow-sm min-w-0">
        <div className="flex justify-between items-start gap-2">
            <div className="min-w-0">
                <h3 className="font-bold text-gray-900 break-words">{r.expenseTitle}</h3>
                <p className="text-sm text-gray-500 break-words">{r.projectName} · {r.schemeName}</p>
            </div>
            <StatusBadge status={r.status}/>
        </div>
        <p className="text-xl font-bold text-blue-900">{money(r.amount)}</p>
        <dl className="grid sm:grid-cols-2 gap-3 text-sm">
            {[
                ["Agency",r.agencyName],["Region",r.stateName],["Category",label(r.category)],
                ["Expense date",r.expenseDate],["Invoice number",r.invoiceNumber],
                ["Submitted",String(r.submittedDate??"").replace("T"," ").slice(0,16)]
            ].map(([k,v])=><div key={k}><dt className="text-gray-500">{k}</dt><dd className="font-medium break-words">{v||"—"}</dd></div>)}
        </dl>
        <p className="text-sm text-gray-700 whitespace-pre-wrap break-words">{r.description}</p>
        <div className="border-t pt-3 space-y-2">
            <p className="text-xs text-gray-500 break-all">{r.documentName}</p>
            <DownloadDocument record={r}/>
        </div>
        {r.status!=="PENDING"&&<div className="bg-gray-50 p-3 rounded-lg text-sm space-y-1">
            <p className="font-semibold">State remarks</p>
            <p className="whitespace-pre-wrap break-words">{r.remarks||"No remarks"}</p>
            <p className="text-gray-500 text-xs">{r.reviewedBy} {String(r.reviewedDate??"").replace("T"," ").slice(0,16)}</p>
        </div>}
        {review && r.status==="PENDING" && <div className="flex gap-2 flex-wrap border-t pt-4">
            <button className="bg-green-700 text-white rounded-lg px-4 py-2 font-semibold" onClick={()=>review(r,"APPROVED")}>Approve</button>
            <button className="bg-red-600 text-white rounded-lg px-4 py-2 font-semibold" onClick={()=>review(r,"REJECTED")}>Reject</button>
        </div>}
    </article>;
}

export function ExpenditureList({state=false}) {
    const result = useLoad(state?"/utilization/state":"/utilization/agency");
    const [params,setParams] = useSearchParams();
    const nav = useNavigate();
    const allocationId = params.get("allocationId") || "";
    const [status,setStatus] = useState(state && !allocationId?"PENDING":"ALL");
    const [search,setSearch] = useState("");
    const [review,setReview] = useState(null);
    const [remarks,setRemarks] = useState("");
    const [busy,setBusy] = useState(false);
    const [error,setError] = useState("");
    const records = Array.isArray(result.data)?result.data:[];
    const projects = [...new Map(records.map(r=>[String(r.allocationId),r.projectName])).entries()];
    if(allocationId&&!projects.some(([id])=>id===allocationId)) projects.push([allocationId,"Project #"+allocationId]);
    const scoped = records.filter(r=>!allocationId||String(r.allocationId)===allocationId);
    const rows = scoped.filter(r=>(status==="ALL"||r.status===status)&&
        [r.expenseTitle,r.invoiceNumber,r.projectName,r.schemeName,r.agencyName].some(v=>String(v??"").toLowerCase().includes(search.trim().toLowerCase())));
    const total = s => scoped.filter(r=>r.status===s).reduce((acc,r)=>acc+Number(r.amount||0),0);
    const open = (record,action) => {setReview({record,action});setRemarks("");setError("");};
    const submitReview = async e => {
        e.preventDefault();
        if(!review||busy)return;
        if(review.action==="REJECTED"&&!remarks.trim()){setError("Rejection reason is required.");return;}
        setBusy(true);setError("");
        try {
            await api.put("/utilization/review/"+review.record.id,{status:review.action,remarks:remarks.trim()});
            toast.success(review.action==="APPROVED"?"Expenditure approved":"Expenditure rejected");
            setReview(null);result.reload();
        } catch(e){setError(errorText(e));}
        finally{setBusy(false);}
    };
    return <div className="space-y-6">
        <Header title={state?"Verify Expenditure":"Expenditure History"} description={state?"Review submitted expenditure and supporting invoices.":"Track your submitted expenses and State verification."}>
            {!state&&<button className="bg-white text-blue-800 px-4 py-2 rounded-lg font-semibold" onClick={()=>nav("/submitexpenditure"+(allocationId?"?allocationId="+encodeURIComponent(allocationId):""))}>Submit Expenditure</button>}
        </Header>
        <Notice {...result}/>
        {result.data&&<>
            <div className="grid sm:grid-cols-3 gap-3">
                {[["APPROVED","text-green-700"],["PENDING","text-amber-700"],["REJECTED","text-red-700"]].map(([s,color])=>
                    <div key={s} className="bg-white border rounded-xl p-4"><p className="text-sm text-gray-600">{label(s)}</p><p className={"font-bold text-lg "+color}>{money(total(s))}</p></div>)}
            </div>
            <div className="bg-white rounded-xl border p-4 grid lg:grid-cols-3 gap-3">
                <input aria-label="Search expenditures" className={input} placeholder="Search expense, agency, invoice..." value={search} onChange={e=>setSearch(e.target.value)}/>
                <select aria-label="Filter project" className={input} value={allocationId} onChange={e=>setParams(e.target.value?{allocationId:e.target.value}:{})}>
                    <option value="">All projects</option>{projects.map(([id,name])=><option key={id} value={id}>{name} (#{id})</option>)}
                </select>
                <select aria-label="Filter status" className={input} value={status} onChange={e=>setStatus(e.target.value)}>
                    {["ALL","PENDING","APPROVED","REJECTED"].map(s=><option key={s} value={s}>{label(s)}</option>)}
                </select>
            </div>
            <div className="flex justify-between items-center"><p className="text-sm text-gray-500">Showing {rows.length} of {scoped.length} expenditures</p><button className={secondary} onClick={result.reload}>Refresh</button></div>
            {!rows.length?<p className="bg-white p-8 rounded-xl text-center text-gray-500">No matching expenditures found.</p>:
                <div className="grid xl:grid-cols-2 gap-4">{rows.map(r=><ExpenseCard key={r.id} record={r} review={state?open:null}/>)}</div>}
        </>}
        {review&&<div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <form onSubmit={submitReview} role="dialog" aria-modal="true" aria-labelledby="review-title" className="bg-white w-full max-w-md rounded-xl p-6 space-y-4">
                <h3 id="review-title" className="text-xl font-bold">{review.action==="APPROVED"?"Approve expenditure?":"Reject expenditure?"}</h3>
                <p>{review.record.expenseTitle} · {money(review.record.amount)}</p>
                <p className="text-sm text-gray-600">{review.action==="APPROVED"?"Confirm only after verifying the supporting document. This will update utilized funds.":"Rejected funds become available again."}</p>
                <label className="block text-sm font-semibold">{review.action==="REJECTED"?"Rejection reason":"Verification remarks (optional)"}
                    <textarea className={input+" mt-2"} rows={4} maxLength={2000} value={remarks} onChange={e=>setRemarks(e.target.value)} required={review.action==="REJECTED"} disabled={busy}/>
                </label>
                {error&&<p role="alert" className="text-red-700 text-sm">{error}</p>}
                <div className="flex justify-end gap-2">
                    <button type="button" className={secondary} disabled={busy} onClick={()=>setReview(null)}>Cancel</button>
                    <button type="submit" disabled={busy} className={(review.action==="APPROVED"?"bg-green-700":"bg-red-600")+" text-white px-4 py-2 rounded-lg disabled:opacity-50"}>{busy?"Saving...":"Confirm"}</button>
                </div>
            </form>
        </div>}
    </div>;
}
