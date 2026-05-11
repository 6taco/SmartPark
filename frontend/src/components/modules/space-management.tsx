"use client"

import { useState, useEffect, useMemo, useCallback, memo } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Car, Lock, CheckCircle, ParkingCircle, X, AlertTriangle, Map } from "lucide-react"

// --- Importar el servicio de espacios ---
// RUTA CORREGIDA: Incluimos .js para asegurar que el compilador resuelva el módulo transpuesto.
import { getMapaOcupacion, reservarEspacio, liberarEspacio } from "@/services/espaciosService"

// --- CONFIGURACIÓN BASE ---
const USER_ID = 1; // HARDCODED: Esto debe ser dinámico desde el contexto de autenticación

// --- TIPOS DE DATOS ---

// Definimos el estado de un espacio
type SpaceStatus = "libre" | "ocupado" | "reservado"

// Definimos la estructura de un espacio de estacionamiento
interface Space {
  id: string // Código del espacio, Ej: "A-01" (Viene de e.codigo en la BD)
  // 'dbId' es el id_espacio numérico de la base de datos
  dbId?: number;
  status: SpaceStatus
  vehiclePlate?: string // Placa del vehículo si está ocupado
  reservedFor?: string // Motivo de la reserva
  reservedUntil?: string // Duración de la reserva
}

// --- Importamos createPortal para renders fuera del flujo normal ---
import { createPortal } from "react-dom";

// --- COMPONENTE MODAL DE RESERVA (para HU8) ---

function ReserveModal({ space, onClose, onConfirm }: any) {
  const [reason, setReason] = useState("")
  const [duration, setDuration] = useState("")
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    return () => setMounted(false)
  }, [])

  if (!space || !mounted) return null

  const handleConfirm = () => {
    if (reason && duration) {
      onConfirm(space.id, reason, duration)
      onClose()
    } else {
      console.log("请输入预约原因和时长")
      alert("请输入预约原因和时长")
    }
  }

  return createPortal(
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] p-4">
      <Card className="w-full max-w-md bg-card border border-border p-6 animate-slide-up">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">预约车位: {space.id}</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium">预约原因</label>
            <Input
              placeholder="例如：维护、VIP客户"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="bg-input border-border"
            />
          </div>
          <div>
            <label className="text-sm font-medium">时长（小时）</label>
            <Input
              type="number"
              min="1"
              max="24"
              placeholder="例如：2"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="bg-input border-border"
            />
          </div>
          <div className="flex gap-2 mt-6">
            <Button
              onClick={handleConfirm}
              className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90"
            >
              确认预约
            </Button>
            <Button
              onClick={onClose}
              variant="outline"
              className="flex-1 bg-transparent"
            >
              取消
            </Button>
          </div>
        </div>
      </Card>
    </div>,
    document.body
  )
}


// --- COMPONENTE MODAL DE DETALLE DE RESERVA ---
function ReservationDetailsModal({ space, onClose, onCancel }: any) {
  const [mounted, setMounted] = useState(false)
  const [timeLeft, setTimeLeft] = useState("计算中...");

  useEffect(() => {
    setMounted(true)
    return () => setMounted(false)
  }, [])

  // Efecto del timer rediseñado (El usuario lo había revertido, lo restauramos)
  useEffect(() => {
    if (!space?.reservedUntil) {
      setTimeLeft("N/A");
      return;
    }

    const updateTimer = () => {
      const end = new Date(space.reservedUntil);

      // Validar fecha
      if (isNaN(end.getTime())) {
        setTimeLeft("日期无效");
        return;
      }

      const now = new Date();
      const diffMs = end.getTime() - now.getTime();

      if (diffMs <= 0) {
        setTimeLeft("已过期");
        return;
      }

      const hours = Math.floor(diffMs / (1000 * 60 * 60));
      const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      setTimeLeft(`${hours}h ${minutes}m`);
    };

    updateTimer(); // Ejecutar inmediatamente
    const interval = setInterval(updateTimer, 60000); // Actualizar cada minuto

    return () => clearInterval(interval);
  }, [space]);

  if (!space || !mounted) return null

  return createPortal(
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] p-4">
      <Card className="w-full max-w-md bg-card border border-border p-6 animate-slide-up">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">预约详情: {space.id}</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>
        <div className="space-y-4">
          <div className="p-4 bg-muted rounded-md space-y-2">
            <div className="flex justify-between">
              <span className="font-medium">原因：</span>
              <span>{space.reservedFor || "N/A"}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-medium">到期时间：</span>
              <span>{space.reservedUntil ? new Date(space.reservedUntil).toLocaleString() : "N/A"}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-medium">剩余时间：</span>
              <span className="font-bold text-primary">{timeLeft}</span>
            </div>
          </div>

          <div className="flex gap-2 mt-6">
            <Button
              onClick={() => onCancel(space.id)}
              variant="destructive"
              className="flex-1"
            >
              释放车位
            </Button>
            <Button onClick={onClose} variant="outline" className="flex-1">
              关闭
            </Button>
          </div>
        </div>
      </Card>
    </div>,
    document.body
  )
}

// --- COMPONENTE ALERTA DE CAPACIDAD (para HU9) ---
function CapacityAlert({ show, onClose }: { show: boolean, onClose: () => void }) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    return () => setMounted(false)
  }, [])

  if (!show || !mounted) return null

  return createPortal(
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] p-4">
      <Card className="w-full max-w-md bg-destructive border-destructive p-6 animate-slide-up">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-destructive-foreground flex items-center">
            <AlertTriangle className="w-6 h-6 mr-2" />
            车位已满！
          </h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="text-destructive-foreground hover:bg-destructive/80"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
        <p className="text-destructive-foreground mb-4">
          停车场已达到100%容量。在释放车位之前，无法登记新的入场车辆。
        </p>
        <Button
          onClick={onClose}
          className="w-full bg-destructive-foreground text-destructive hover:bg-destructive-foreground/90"
        >
          知道了
        </Button>
      </Card>
    </div>,
    document.body
  )
}

// --- 车位按钮组件（React.memo 优化，避免40个车位不必要的重渲染） ---
const SpaceButton = memo(function SpaceButton({
  space,
  onClick,
}: {
  space: Space
  onClick: (space: Space) => void
}) {
  const getSpaceClass = (status: SpaceStatus) => {
    switch (status) {
      case "libre":
        return "bg-green-100 text-green-700 hover:bg-green-200"
      case "ocupado":
        return "bg-red-100 text-red-700 opacity-80 cursor-not-allowed"
      case "reservado":
        return "bg-yellow-100 text-yellow-700 hover:bg-yellow-200"
    }
  }

  const getSpaceIcon = (status: SpaceStatus) => {
    switch (status) {
      case "libre":
        return <CheckCircle className="w-4 h-4" />
      case "ocupado":
        return <Car className="w-4 h-4" />
      case "reservado":
        return <Lock className="w-4 h-4" />
    }
  }

  return (
    <Button
      variant="outline"
      className={`h-20 flex flex-col items-center justify-center p-2 text-center ${getSpaceClass(space.status)}`}
      onClick={() => onClick(space)}
      disabled={space.status === "ocupado"}
    >
      <span className="font-bold text-lg">{space.id}</span>
      <div className="mt-1">{getSpaceIcon(space.status)}</div>
      {space.status === "ocupado" && (
        <span className="text-xs font-mono mt-1">{space.vehiclePlate}</span>
      )}
    </Button>
  )
})

// --- COMPONENTE PRINCIPAL: GESTIÓN DE ESPACIOS ---

export function SpaceManagement() {
  const [spaces, setSpaces] = useState<Space[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [modalSpace, setModalSpace] = useState<Space | null>(null)
  const [detailsSpace, setDetailsSpace] = useState<Space | null>(null)
  const [showAlert, setShowAlert] = useState(false)

  // --- Función de Carga de Datos (HU7) ---
  const fetchSpaces = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      // USANDO EL SERVICIO
      const data = await getMapaOcupacion();

      // Mapeamos los datos del backend y los guardamos
      setSpaces(data.map(s => ({ ...s, dbId: s.dbId })));
    } catch (err: any) {
      console.error("Error al cargar espacios:", err)
      setError(err.message || "无法连接后端加载车位地图")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchSpaces()
    // Implementar polling para actualización en tiempo real (HU7)
    // const interval = setInterval(fetchSpaces, 5000); 

    // return () => clearInterval(interval); 
  }, [fetchSpaces])

  // --- Cálculos de Estadísticas (HU7) ---
  const stats = useMemo(() => {
    const total = spaces.length
    const occupied = spaces.filter((s) => s.status === "ocupado").length
    const reserved = spaces.filter((s) => s.status === "reservado").length
    const free = total - occupied - reserved
    const capacityPercent = total > 0 ? Math.round(((occupied + reserved) / total) * 100) : 0

    return { total, occupied, reserved, free, capacityPercent }
  }, [spaces])

  // --- Efecto para Alerta de Capacidad (HU9) ---
  useEffect(() => {
    // Si la capacidad es 100% y no estamos cargando, disparamos la alerta
    if (stats.capacityPercent === 100 && !loading) {
      setShowAlert(true)
    } else {
      setShowAlert(false)
    }
  }, [stats.capacityPercent, loading])

  // --- Manejadores de Eventos ---

  // Manejador para reservar (HU8)
  const handleConfirmReservation = async (
    spaceId: string, // Código del espacio
    reason: string,
    duration: string,
  ) => {
    try {
      await reservarEspacio(spaceId, reason, parseInt(duration), USER_ID);
      fetchSpaces();
      setModalSpace(null);
      console.log(`车位 ${spaceId} 预约成功`)

    } catch (err: any) {
      console.error("Error al confirmar reserva:", err);
      alert(`预约失败: ${err.message || '连接错误'}`);
    }
  }
  const handleCancelReservation = async (spaceId: string) => {
    const spaceToFree = spaces.find(s => s.id === spaceId);
    if (!spaceToFree || !spaceToFree.dbId) {
      alert("错误：未找到车位的数字ID");
      return;
    }

    try {
      if (window.confirm(`确定释放并取消车位 ${spaceId} 的预约吗？`)) {
        await liberarEspacio(spaceToFree.dbId);
        fetchSpaces(); // Actualizar el mapa
        setDetailsSpace(null); // Cerrar modal de detalle
        console.log(`车位 ${spaceId} 释放成功`);
      }
    } catch (err: any) {
      console.error("Error al cancelar reserva:", err);
      alert(`取消预约失败: ${err.message || '连接错误'}`);
    }
  }

  // Manejador para clic en un espacio del mapa（useCallback 保证引用稳定，配合 React.memo）
  const handleSpaceClick = useCallback((space: Space) => {
    if (space.status === "libre") {
      setModalSpace(space) // Abrir modal de reserva (HU8)
    }
    if (space.status === "reservado") {
      setDetailsSpace(space) // Abrir modal de detalles
    }
  }, [])

  if (loading) {
    return (
      <Card className="p-6 text-center text-muted-foreground">
        加载车位地图中...
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="p-6 text-center text-destructive border-destructive">
        <AlertTriangle className="w-5 h-5 mx-auto mb-2" />
        {error}
        <Button className="mt-4" onClick={fetchSpaces}>重新加载</Button>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground mb-2">
          车位管理
        </h1>
        <p className="text-muted-foreground">
          实时查看和管理停车场车位
        </p>
      </div>

      {/* --- Panel de Estadísticas (HU7) --- */}
      <Card className="p-6 bg-card border border-border">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="flex items-center gap-4">
            <ParkingCircle className="w-10 h-10 text-primary" />
            <div>
              <p className="text-sm text-muted-foreground">空闲车位</p>
              <p className="text-3xl font-bold">{stats.free}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Car className="w-10 h-10 text-destructive" />
            <div>
              <p className="text-sm text-muted-foreground">已占用</p>
              <p className="text-3xl font-bold">{stats.occupied}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Lock className="w-10 h-10 text-yellow-500" />
            <div>
              <p className="text-sm text-muted-foreground">已预约</p>
              <p className="text-3xl font-bold">{stats.reserved}</p>
            </div>
          </div>
          {/* --- Panel de Capacidad (HU9) --- */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <p className="text-sm text-muted-foreground">容量</p>
              <p
                className={`text-lg font-bold ${stats.capacityPercent === 100 ? "text-destructive" : "text-foreground"
                  }`}
              >
                {stats.capacityPercent}%
              </p>
            </div>
            <div className="w-full bg-input rounded-full h-2.5">
              <div
                className={`h-2.5 rounded-full ${stats.capacityPercent === 100
                  ? "bg-destructive"
                  : "bg-primary"
                  }`}
                style={{ width: `${stats.capacityPercent}%` }}
              ></div>
            </div>
            {stats.capacityPercent === 100 && (
              <p className="text-xs text-destructive font-medium text-center mt-1">
                已达最大容量！
              </p>
            )}
          </div>
        </div>
      </Card>

      {/* --- Mapa de Espacios (HU7) --- */}
      <Card className="p-6 bg-card border border-border">
        <h2 className="text-lg font-semibold mb-4 flex items-center">
          <Map className="w-5 h-5 mr-2" />
          停车场地图
        </h2>
        <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
          {spaces.map((space) => (
            <SpaceButton
              key={space.id}
              space={space}
              onClick={handleSpaceClick}
            />
          ))}
        </div>
      </Card>

      {/* --- Renderizado de Modales --- */}
      <ReserveModal
        space={modalSpace}
        onClose={() => setModalSpace(null)}
        onConfirm={handleConfirmReservation}
      />
      <ReservationDetailsModal
        space={detailsSpace}
        onClose={() => setDetailsSpace(null)}
        onCancel={handleCancelReservation}
      />
      <CapacityAlert show={showAlert} onClose={() => setShowAlert(false)} />
    </div>
  )
}