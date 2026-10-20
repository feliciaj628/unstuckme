import { Link, useLocation } from "react-router-dom";
import TaskWheel from "../components/play/TaskWheel";
import PageTitle from "../components/ui/PageTitle";

function Wheel({ tasks, projects }) {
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
      <PageTitle subtitle="Let the wheel choose what to start on.">
        Task Wheel
      </PageTitle>
      <TaskWheel tasks={tasks} projects={projects} />
    </div>
  );
}

export default Wheel;
