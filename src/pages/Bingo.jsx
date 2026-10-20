import { Link, useLocation } from "react-router-dom";
import BingoBoard from "../components/play/BingoBoard";
import PageTitle from "../components/ui/PageTitle";

function Bingo({ tasks, setTasks, projects }) {
  const { state } = useLocation();
  const backTo = state?.from === "/hub" ? "/hub" : "/play";
  return (
    <div className="py-8 px-4">
      <div className="mx-auto max-w-3xl px-6 mb-4">
        <Link
          to={backTo}
          className="text-sm page-link"
        >
          ← Back
        </Link>
      </div>
      <PageTitle subtitle="Finish goals, mark squares, get bingo." className="mb-6">
        Bingo
      </PageTitle>
      <BingoBoard tasks={tasks} setTasks={setTasks} projects={projects} />
    </div>
  );
}

export default Bingo;
