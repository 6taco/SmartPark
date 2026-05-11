"use client"

import { createPortal } from "react-dom"

import { useState, useEffect, useCallback } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Plus, Trash2, Eye, Search, Edit2, Printer, RefreshCcw, X } from "lucide-react"
import { getEspaciosLibres, getVehiculosActivos, registrarEntrada, verificarPlaca, type EspacioLibre, type VehiculoActivo } from "@/services/vehiculoService"
import { useDebounce } from "@/lib/useDebounce"
import { updateTicket, anularTicket } from "@/services/ticketService"
import { generateEntryTicket } from "@/lib/ticketUtils"

export interface DetailModalProps {
  vehicle: VehiculoActivo | null
  onClose: () => void
  onEdit: (vehicle: VehiculoActivo) => void
  onAnulate?: (id_vehiculo: number) => void
}

export function DetailModal({ vehicle, onClose, onEdit, onAnulate }: DetailModalProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editData, setEditData] = useState({ plate: "", type: "" })
  const [showAnulConfirm, setShowAnulConfirm] = useState(false)
  const [anulReason, setAnulReason] = useState("")

  // Estado para controlar montaje en cliente (necesario para portal)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    return () => setMounted(false)
  }, [])

  useEffect(() => {
    if (vehicle) {
      setEditData({ plate: vehicle.placa, type: vehicle.tipo_vehiculo })
      // Resetear estados internos al abrir nuevo vehículo
      setShowAnulConfirm(false)
      setIsEditing(false)
      setAnulReason("")
    }
  }, [vehicle])

  if (!vehicle || !mounted) return null

  // --- LÓGICA DE EDICIÓN Y ANULACIÓN ---
  const handleSaveEdit = async () => {
    try {
      if (!vehicle.id_ticket) {
        alert("错误：未找到工单ID");
        return;
      }
      await updateTicket(vehicle.id_ticket, {
        nueva_placa: editData.plate,
        nuevo_tipo: editData.type
      });
      alert("工单更新成功");
      setIsEditing(false);
      onEdit({ ...vehicle, placa: editData.plate, tipo_vehiculo: editData.type });
      onClose();
    } catch (e: any) {
      alert("更新失败：" + e.message);
    }
  }

  const handleAnular = async () => {
    if (!anulReason) return alert("请输入原因");
    try {
      if (!vehicle.id_ticket) {
        alert("错误：未找到工单ID");
        return;
      }
      await anularTicket(vehicle.id_ticket, anulReason);
      alert("工单作废成功");
      if (onAnulate) onAnulate(vehicle.id_vehiculo);
      onClose();
    } catch (e: any) {
      alert("作废失败：" + e.message);
    }
  }

  return createPortal(
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] p-4">
      <Card className="w-full max-w-md bg-card border border-border p-6 animate-slide-up">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">车辆详情</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        {!isEditing ? (
          <div className="space-y-4">
            {/* VISTA SOLO LECTURA */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">车牌号</p>
                <p className="text-lg font-semibold">{vehicle.placa}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">车型</p>
                <p className="text-lg font-semibold">{VEHICLE_TYPE_MAP[vehicle.tipo_vehiculo] || vehicle.tipo_vehiculo}</p>
              </div>
            </div>
            {/* Info Extra */}
            <div>
              <p className="text-sm text-muted-foreground">工单号</p>
              <p className="text-lg text-primary font-bold">{vehicle.codigo_ticket}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">入场时间</p>
              <p className="font-mono">{vehicle.hora_ingreso}</p>
            </div>

            {showAnulConfirm ? (
              <div className="bg-destructive/10 p-4 rounded-md border border-destructive/20 animate-in fade-in zoom-in-95">
                <p className="text-sm font-semibold text-destructive mb-2">确定作废工单并释放车位？</p>
                <Input
                  placeholder="作废原因..."
                  value={anulReason}
                  onChange={e => setAnulReason(e.target.value)}
                  className="bg-background mb-2"
                />
                <div className="flex gap-2">
                  <Button variant="destructive" size="sm" onClick={handleAnular} className="flex-1">确认作废</Button>
                  <Button variant="ghost" size="sm" onClick={() => setShowAnulConfirm(false)}>取消</Button>
                </div>
              </div>
            ) : (
              <div className="flex gap-2 mt-6">
                <Button onClick={() => setIsEditing(true)} variant="secondary" className="flex-1">
                  <Edit2 className="w-4 h-4 mr-2" /> 编辑
                </Button>
                <Button onClick={() => setShowAnulConfirm(true)} variant="destructive" className="flex-1">
                  <Trash2 className="w-4 h-4 mr-2" /> 作废
                </Button>
                <Button onClick={onClose} variant="outline">
                  关闭
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {/* VISTA EDICIÓN */}
            <div>
              <label className="text-sm font-medium">车牌号</label>
              <Input
                value={editData.plate}
                onChange={e => setEditData({ ...editData, plate: e.target.value })}
              />
            </div>
            <div>
              <label className="text-sm font-medium">车型</label>
              <select
                value={editData.type}
                onChange={(e) => setEditData({ ...editData, type: e.target.value })}
                className="w-full px-3 py-2 bg-input border border-border rounded-md text-foreground"
              >
                <option value="Sedan">轿车</option>
                <option value="SUV">SUV</option>
                <option value="Compacto">小型车</option>
                <option value="Camioneta">皮卡</option>
                <option value="Moto">摩托车</option>
              </select>
            </div>
            <div className="flex gap-2 mt-4">
              <Button onClick={handleSaveEdit} className="flex-1">保存修改</Button>
              <Button onClick={() => setIsEditing(false)} variant="outline">取消</Button>
            </div>
          </div>
        )}
      </Card>
    </div>,
    document.body
  )
}

// 数据库值 -> 中文显示映射
const VEHICLE_TYPE_MAP: Record<string, string> = {
  "Sedan": "轿车", "SUV": "SUV", "Compacto": "小型车", "Camioneta": "皮卡", "Moto": "摩托车"
};
const STATUS_MAP: Record<string, string> = {
  "Activo": "在场", "Emitido": "已开单", "Pagado": "已结算", "Anulado": "已作废"
};

export function VehicleRegistration() {
  // Estados de datos
  const [vehicles, setVehicles] = useState<VehiculoActivo[]>([])
  const [espaciosLibres, setEspaciosLibres] = useState<EspacioLibre[]>([])
  const [loading, setLoading] = useState(false)

  // Estados del formulario
  const [formData, setFormData] = useState({
    plate: "",
    type: "Sedan",
    autoAssign: true
  })
  const [selectedSpaceId, setSelectedSpaceId] = useState("")

  // Estados de UI
  const [detailModal, setDetailModal] = useState<VehiculoActivo | null>(null)
  const [filterTicket, setFilterTicket] = useState("")

  // --- Cargar Datos Iniciales ---
  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [espaciosData, vehiculosData] = await Promise.all([
        getEspaciosLibres(),
        getVehiculosActivos()
      ])
      setEspaciosLibres(espaciosData)
      setVehicles(vehiculosData)
    } catch (error) {
      console.error("Error cargando datos:", error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // --- Manejador de Registro ---
  const handleRegister = async () => {
    if (!formData.plate) {
      alert("请输入车牌号")
      return
    }

    if (formData.plate.length < 7) {
      alert("请输入正确的车牌号（例如：京A12345）")
      return;
    }

    if (!formData.autoAssign && !selectedSpaceId) {
      alert("请手动选择一个车位")
      return
    }

    try {
      setLoading(true);

      const existe = await verificarPlaca(formData.plate.toUpperCase());
      if (existe) {
        alert(`❌ 错误：车牌号 ${formData.plate} 的车辆已在停车场内。`);
        setLoading(false);
        return;
      }

      const response = await registrarEntrada({
        placa: formData.plate.toUpperCase(),
        tipo_vehiculo: formData.type,
        modo_asignacion: formData.autoAssign ? "auto" : "manual",
        id_espacio_manual: formData.autoAssign ? undefined : selectedSpaceId
      })

      alert(`✅ 登记成功！\n工单号: ${response.ticket}\n车位: ${response.espacio}`)

      setFormData({ ...formData, plate: "" })
      setSelectedSpaceId("")
      fetchData()

    } catch (err: any) {
      console.error(err)
      alert(`❌ 错误: ${err.message || "无法登记车辆"}`)
    } finally {
      setLoading(false);
    }
  }

  const handleReprint = (vehicle: VehiculoActivo) => {
    generateEntryTicket(vehicle);
  }

  // 防抖搜索：延迟 300ms 再执行筛选，减少高频输入导致的重复计算
  const debouncedFilter = useDebounce(filterTicket, 300)

  const filteredVehicles = vehicles.filter((v) => {
    if (debouncedFilter && !v.codigo_ticket.includes(debouncedFilter.toUpperCase()) && !v.placa.includes(debouncedFilter.toUpperCase())) return false
    return true
  })

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">车辆登记</h1>
          <p className="text-muted-foreground">登记新车辆入场并生成停车工单</p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchData} disabled={loading}>
          <RefreshCcw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          刷新
        </Button>
      </div>

      {/* --- Formulario de Registro --- */}
      <Card className="p-6 bg-card border border-border">
        <h2 className="text-lg font-semibold mb-4">登记入场</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">

          {/* Placa */}
          <div>
            <label className="block text-sm font-medium mb-2">车牌号</label>
            <Input
              placeholder="京A12345"
              value={formData.plate}
              onChange={(e) => setFormData({ ...formData, plate: e.target.value })}
              className="bg-input border-border"
              maxLength={8}
            />
          </div>

          {/* Tipo */}
          <div>
            <label className="block text-sm font-medium mb-2">车辆类型</label>
            <select
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              className="w-full px-3 py-2 bg-input border border-border rounded-md text-foreground"
            >
              <option value="Sedan">轿车</option>
              <option value="SUV">SUV</option>
              <option value="Compacto">小型车</option>
              <option value="Camioneta">皮卡</option>
              <option value="Moto">摩托车</option>
            </select>
          </div>

          {/* Asignación */}
          <div>
            <label className="block text-sm font-medium mb-2">分配方式</label>
            <select
              value={formData.autoAssign ? "auto" : "manual"}
              onChange={(e) => setFormData({ ...formData, autoAssign: e.target.value === "auto" })}
              className="w-full px-3 py-2 bg-input border border-border rounded-md text-foreground"
            >
              <option value="auto">自动分配（下一个空位）</option>
              <option value="manual">手动选择</option>
            </select>
          </div>

          {/* Espacio Manual (Condicional) */}
          {!formData.autoAssign ? (
            <div>
              <label className="block text-sm font-medium mb-2">选择车位</label>
              <select
                value={selectedSpaceId}
                onChange={(e) => setSelectedSpaceId(e.target.value)}
                className="w-full px-3 py-2 bg-input border border-border rounded-md text-foreground"
              >
                <option value="">-- 请选择车位 --</option>
                {espaciosLibres.map((espacio) => (
                  <option key={espacio.id_espacio} value={espacio.id_espacio}>
                    {espacio.codigo}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="flex items-end">
              <Button onClick={handleRegister} className="w-full bg-primary text-primary-foreground hover:bg-primary/90">
                <Plus className="w-4 h-4 mr-2" />
                登记入场
              </Button>
            </div>
          )}
        </div>

        {!formData.autoAssign && (
          <div className="mt-4 flex justify-end">
            <Button onClick={handleRegister} className="w-full md:w-1/4 bg-primary text-primary-foreground hover:bg-primary/90">
              <Plus className="w-4 h-4 mr-2" />
              登记入场
            </Button>
          </div>
        )}
      </Card>

      {/* --- Filtros --- */}
      <Card className="p-6 bg-card border border-border">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">按工单号或车牌号搜索</label>
            <div className="flex gap-2">
              <Input
                placeholder="例如：TK-001 或 京A12345"
                value={filterTicket}
                onChange={(e) => setFilterTicket(e.target.value)}
                className="flex-1 bg-input border-border"
              />
              <Button variant="outline" size="sm">
                <Search className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* --- Tabla de Activos --- */}
      <Card className="p-6 bg-card border border-border">
        <h2 className="text-lg font-semibold mb-4">场内车辆工单 ({filteredVehicles.length})</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-3 px-4 font-semibold">工单号</th>
                <th className="text-left py-3 px-4 font-semibold">车牌号</th>
                <th className="text-left py-3 px-4 font-semibold">车型</th>
                <th className="text-left py-3 px-4 font-semibold">入场时间</th>
                <th className="text-left py-3 px-4 font-semibold">车位</th>
                <th className="text-left py-3 px-4 font-semibold">状态</th>
                <th className="text-left py-3 px-4 font-semibold">操作</th>
              </tr>
            </thead>
            <tbody>
              {filteredVehicles.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-muted-foreground">
                    当前没有已登记的车辆
                  </td>
                </tr>
              ) : (
                filteredVehicles.map((vehicle) => (
                  <tr key={vehicle.id_vehiculo} className="border-b border-border hover:bg-muted/50">
                    <td className="py-3 px-4 font-medium text-primary">{vehicle.codigo_ticket}</td>
                    <td className="py-3 px-4 font-medium">{vehicle.placa}</td>
                    <td className="py-3 px-4">{VEHICLE_TYPE_MAP[vehicle.tipo_vehiculo] || vehicle.tipo_vehiculo}</td>
                    <td className="py-3 px-4">{vehicle.hora_ingreso}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium">
                        {vehicle.espacio}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs font-medium">
                        {STATUS_MAP[vehicle.status] || vehicle.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 flex gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDetailModal(vehicle)}
                        className="text-primary hover:bg-primary/10"
                        title="查看详情 / 编辑 / 作废"
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleReprint(vehicle)}
                        className="text-primary hover:bg-secondary/10"
                      >
                        <Printer className="w-4 h-4" />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>



      <DetailModal
        vehicle={detailModal}
        onClose={() => setDetailModal(null)}
        onEdit={(updated) => {
          setVehicles(prev => prev.map(v => v.id_vehiculo === updated.id_vehiculo ? updated : v))
        }}
        onAnulate={(id) => {
          setVehicles(prev => prev.filter(v => v.id_vehiculo !== id));
          fetchData(); // Refrescar espacios libres también
        }}
      />
    </div >
  )
}