import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { AuthProvider } from "./context/authContext";
import { ThemeProvider } from "./components/theme-provider";
import Notifications from "./components/Notifications";
import AppErrorBoundary from "./components/AppErrorBoundary";
import "./index.css";

ReactDOM.createRoot(
  document.getElementById("root")!
).render(
  <BrowserRouter>
    <ThemeProvider defaultTheme="dark">
      <AppErrorBoundary>
        <AuthProvider>
          <App />
          <Notifications />
        </AuthProvider>
      </AppErrorBoundary>
    </ThemeProvider>
  </BrowserRouter>
);
