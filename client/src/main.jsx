import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider, Outlet, Navigate } from "react-router-dom";
import "./index.css";
import App from "./App.jsx";
import QuickAdd from "./QuickAdd.jsx";
import Login from "./Login.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import { AuthProvider } from "./AuthContext.jsx";

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").then((reg) => {
      // Reload once when a new version of the app is installed.
      reg.onupdatefound = () => {
        const worker = reg.installing;
        worker.onstatechange = () => {
          if (worker.state === "installed" && navigator.serviceWorker.controller) {
            window.location.reload();
          }
        };
      };
    });
  });
}

// One AuthProvider for every route, so login state is shared.
const router = createBrowserRouter([
  {
    element: (
      <AuthProvider>
        <Outlet />
      </AuthProvider>
    ),
    children: [
      { path: "/", element: <ProtectedRoute><App /></ProtectedRoute> },
      { path: "/quick-add", element: <ProtectedRoute><QuickAdd /></ProtectedRoute> },
      { path: "/login", element: <Login /> },
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
]);

createRoot(document.getElementById("root")).render(<RouterProvider router={router} />);
