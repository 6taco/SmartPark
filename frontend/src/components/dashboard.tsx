"use client"

import { useState, lazy, Suspense, type Dispatch, type SetStateAction } from "react"
import { Sidebar } from "./sidebar"
import { Header } from "./header"

import { DashboardOverview } from "./dashboard-overview"
import { Layout } from "../app/layout"

// --- 代码分割：按模块懒加载，首屏只加载概览页 ---
const VehicleRegistration = lazy(() => import("./modules/vehicle-registration").then(m => ({ default: m.VehicleRegistration })))
const ExitAndBilling = lazy(() => import("./modules/exit-and-billing").then(m => ({ default: m.ExitAndBilling })))
const TicketHistory = lazy(() => import("./modules/ticket-history").then(m => ({ default: m.TicketHistory })))
const SpaceManagement = lazy(() => import("./modules/space-management").then(m => ({ default: m.SpaceManagement })))
const Administration = lazy(() => import("./modules/administration").then(m => ({ default: m.Administration })))
const ReportsModule = lazy(() => import("./modules/reports").then(m => ({ default: m.ReportsModule })))


interface DashboardProps {
  userName: string
  userRole: string
  onLogout: () => void
}

export function Dashboard({ userName, userRole, onLogout }: DashboardProps) {
  const [activeModule, setActiveModule] = useState("overview")

  // Cast Sidebar to a typed component so TypeScript knows which props it accepts
  const SidebarTyped = Sidebar as React.ComponentType<{
    activeModule: string
    onModuleChange: Dispatch<SetStateAction<string>>
    userRole: string
  }>

  const renderModule = () => {
    switch (activeModule) {
      case "overview":
        return <DashboardOverview />
      case "vehicles":
        return <VehicleRegistration />
      case "billing":
        return <ExitAndBilling />
      case "history":
        return <TicketHistory />
      case "spaces":
        return <SpaceManagement />
      case "reports":
        // Protección extra: Si no es admin, no renderiza
        if (userRole.toLowerCase() !== "administrador" && userRole.toLowerCase() !== "supervisor") return <DashboardOverview />
        else return <ReportsModule />
      case "admin":
        // Protección extra: Si no es admin, no renderiza
        if (userRole.toLowerCase() !== "administrador") return <DashboardOverview />
        else return <Administration />
      default:
        return <DashboardOverview />
    }
  }

  return (
    <Layout
      activeModule={activeModule}
      onModuleChange={setActiveModule}
      userRole={userRole}
      userName={userName}
      onLogout={onLogout}
    >
      <Suspense fallback={
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          <span className="ml-3 text-muted-foreground">加载模块中...</span>
        </div>
      }>
        {renderModule()}
      </Suspense>
    </Layout>
  )
}