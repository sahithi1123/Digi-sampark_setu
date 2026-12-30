import { ProgressList } from "./ProgressUI";
export default function ProgressHistory({central=false}) {
    return <ProgressList role={central?"CENTRAL":"AGENCY"}/>;
}
