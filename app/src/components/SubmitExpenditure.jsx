import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { api, Header, Notice, useLoad, input, primary, secondary, errorText, money } from "./AllocationUI";
import { categories, label, today, FundSummary } from "./UtilizationUI";

function ExpenseForm({allocation}) {
    const nav = useNavigate();
    const summary = useLoad("/utilization/summary/"+allocation.id);
    const [form,setForm] = useState({expenseTitle:"",category:"",amount:"",expenseDate:today(),invoiceNumber:"",description:""});
    const [document,setDocument] = useState(null);
    const [busy,setBusy] = useState(false);
    const [error,setError] = useState("");
    const change = e => {setForm(f=>({...f,[e.target.name]:e.target.value}));setError("");};
    const ready = !!summary.data && !summary.loading && !summary.error && allocation.startDate<=today();
    const submit = async e => {
        e.preventDefault();
        if(busy||!ready)return;
        setError("");
        if(!form.expenseTitle.trim()||!form.invoiceNumber.trim()||!form.description.trim()||!form.category)return setError("Complete all required fields.");
        if(!/^\d+(\.\d{1,2})?$/.test(form.amount)||Number(form.amount)<=0||Number(form.amount)>Number(summary.data.availableAmount))return setError("Enter a positive amount within available funds, with at most two decimal places.");
        if(!form.expenseDate||form.expenseDate<allocation.startDate||form.expenseDate>today())return setError("Expense date must be from the project start date through today.");
        if(!document||document.size===0||document.size>5*1024*1024||! /\.(pdf|jpe?g|png)$/i.test(document.name))return setError("Select a PDF, JPG, JPEG or PNG file up to 5 MB.");
        const body = new FormData();
        body.append("allocationId",String(allocation.id));
        Object.entries(form).forEach(([k,v])=>body.append(k,v.trim()));
        body.append("document",document);
        setBusy(true);
        try {
            await api.post("/utilization/submit",body);
            toast.success("Expenditure submitted for State verification");
            nav("/expenditurehistory?allocationId="+allocation.id);
        } catch(e){setError(errorText(e));summary.reload();}
        finally{setBusy(false);}
    };
    const field = (name,title,props={}) => <label className="block text-sm font-semibold text-gray-700">{title}<input className={input+" mt-1"} name={name} value={form[name]} onChange={change} required {...props}/></label>;
    return <div className="space-y-5">
        <Notice {...summary}/><FundSummary data={summary.data}/>
        {allocation.startDate>today()&&<p className="bg-amber-50 p-3 rounded-lg text-amber-800">This project starts on {allocation.startDate}. You can submit expenditure once it starts.</p>}
        <form onSubmit={submit} className="bg-white border rounded-xl p-5 space-y-5">
            <fieldset disabled={busy||!ready} className="space-y-5 disabled:opacity-60">
                <div className="grid md:grid-cols-2 gap-4">
                    {field("expenseTitle","Expense Title",{maxLength:255,placeholder:"Purchase of construction materials"})}
                    <label className="block text-sm font-semibold text-gray-700">Category<select className={input+" mt-1"} name="category" required value={form.category} onChange={change}><option value="">Select category</option>{categories.map(c=><option key={c} value={c}>{label(c)}</option>)}</select></label>
                    {field("amount","Amount (₹)",{type:"number",min:"0.01",step:"0.01"})}
                    {field("expenseDate","Expense Date",{type:"date",min:allocation.startDate,max:today()})}
                    {field("invoiceNumber","Invoice Number",{maxLength:255})}
                </div>
                {form.amount&&summary.data&&<p className="text-sm text-gray-600">Available after submission: {money(Number(summary.data.availableAmount)-Number(form.amount))}</p>}
                <label className="block text-sm font-semibold text-gray-700">Description<textarea className={input+" mt-1"} rows={4} name="description" maxLength={2000} required value={form.description} onChange={change}/></label>
                <label className="block border border-dashed rounded-lg p-4 text-sm font-semibold">Supporting document
                    <input type="file" required accept=".pdf,.jpg,.jpeg,.png" className="block w-full mt-3 text-sm" onChange={e=>{setDocument(e.target.files?.[0]||null);setError("");}}/>
                    <span className="block mt-2 text-xs font-normal text-gray-500">PDF, JPG, JPEG or PNG, maximum 5 MB.</span>
                </label>
            </fieldset>
            {error&&<p role="alert" className="text-red-700 bg-red-50 p-3 rounded-lg">{error}</p>}
            <div className="flex justify-end gap-3">
                <button type="button" className={secondary} disabled={busy} onClick={()=>nav("/assignedschemes")}>Cancel</button>
                <button type="submit" className={primary} disabled={busy||!ready||Number(summary.data?.availableAmount)<=0}>{busy?"Submitting...":"Submit Expenditure"}</button>
            </div>
        </form>
    </div>;
}

export default function SubmitExpenditure() {
    const result = useLoad("/allocation/agency");
    const [params,setParams] = useSearchParams();
    const id = params.get("allocationId")||"";
    const allocations = (Array.isArray(result.data)?result.data:[]).filter(a=>["ASSIGNED","IN_PROGRESS"].includes(a.status));
    const allocation = allocations.find(a=>String(a.id)===id);
    return <div className="space-y-6">
        <Header title="Submit Expenditure" description="Submit project expenses and supporting documents for State verification."/>
        <Notice {...result}/>
        {result.data&&<div className="bg-white border rounded-xl p-5">
            <label className="block text-sm font-semibold">Assigned project
                <select className={input+" mt-1"} value={allocation?id:""} onChange={e=>setParams(e.target.value?{allocationId:e.target.value}:{})}>
                    <option value="">Select project</option>
                    {allocations.map(a=><option key={a.id} value={a.id}>{a.projectName} ({a.schemeName})</option>)}
                </select>
            </label>
            {!allocations.length&&<p className="mt-3 text-sm text-gray-500">No active project allocations are available.</p>}
            {id&&!allocation&&<p className="mt-3 text-sm text-amber-700">The selected allocation is not available for expenditure submission.</p>}
        </div>}
        {allocation&&<ExpenseForm key={allocation.id} allocation={allocation}/>}
    </div>;
}
