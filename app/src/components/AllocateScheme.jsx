import { useLocation } from 'react-router-dom';
import { Header, AllocationForm } from './AllocationUI';
export default function AllocateScheme(){const location=useLocation();return <div className="space-y-6"><Header title="Allocate Scheme" description="Assign projects and funds to implementing agencies."/><AllocationForm initial={{schemeId:location.state?.schemeId}}/></div>}
