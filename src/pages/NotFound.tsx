import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-emerald-pale">
      <div className="card max-w-md text-center">
        <p className="text-4xl font-bold text-emerald-700 mb-2">404</p>
        <h1 className="text-xl font-semibold text-gray-800 mb-2">Page not found</h1>
        <p className="text-sm text-gray-500 mb-5">The page you requested does not exist.</p>
        <Link to="/" className="btn-primary justify-center w-full">
          Go Home
        </Link>
      </div>
    </div>
  );
}
