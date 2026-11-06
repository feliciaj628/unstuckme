import { Link } from "react-router-dom";
import PageTitle from "../components/ui/PageTitle";

// catch-all route: a mistyped or stale link lands here instead of a blank page
export default function NotFound() {
  return (
    <div className="py-8 px-4">
      <PageTitle emoji="🧭" subtitle="This page doesn't exist, or it moved.">
        Page not found
      </PageTitle>
      <div className="flex flex-wrap justify-center gap-3">
        <Link to="/" className="button px-4 py-1.5 rounded text-sm">
          Go home
        </Link>
        <Link to="/hub" className="button px-4 py-1.5 rounded text-sm">
          Go to My Hub
        </Link>
      </div>
    </div>
  );
}
