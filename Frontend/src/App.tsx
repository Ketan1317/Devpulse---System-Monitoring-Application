import { Routes, Route, Navigate } from "react-router-dom"

import Login from "@/pages/Login"
import Register from "@/pages/Register"
import Dashboard from "@/pages/Dashboard"
import AIInsights from "@/pages/AIInsights"
import Monitors from "@/pages/Monitors"
import CreateMonitor from "@/pages/CreateMonitor"
import Incidents from "@/pages/Incidents"
import MonitorChecks from "@/pages/MonitorChecks"
import Settings from "@/pages/Settings"

import { StatePanel } from "@/components/workspace"
import { Button } from "@/components/ui/button"
import { Link } from "react-router-dom"
import ProtectedRoute from "@/routes/ProtectedRoute"
import DashboardLayout from "./components/DashboardLayout"
import MonitorDetails from "./pages/MonitorDetails"

function App() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/auth/success" element={<Login />} />
        <Route path="/auth/failure" element={<Login />} />
        

        {/* Protected Routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/ai-insights" element={<AIInsights />} />
            <Route path="/monitors" element={<Monitors />} />
            <Route path="/monitors/:id" element={<MonitorDetails />} />
            <Route path="/monitors/create" element={<CreateMonitor />} />
            <Route path="/incidents" element={<Incidents />} />
            <Route path="/monitor-checks" element={<MonitorChecks />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Route>

        {/* 404 */}
        <Route
          path="*"
          element={
            <main className="grid min-h-screen place-items-center p-4"><div className="w-full max-w-md"><StatePanel title="Page not found" description="Check the address or return to DevPulse." action={<Button asChild><Link to="/dashboard">Go to overview</Link></Button>} /></div></main>
          }
        />
      </Routes>
    </div>
  )
}

export default App
