"use client"

import { useState, useEffect, useCallback, useMemo } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Trash2, CalendarClock } from "lucide-react"
import { getTicketHistory, type TicketHistorial } from "@/services/ticketService"
import { format, startOfWeek, endOfWeek, addWeeks, subWeeks, startOfMonth, endOfMonth, addMonths, subMonths } from "date-fns"
import { zhCN } from "date-fns/locale"

const STATUS_MAP: Record<string, string> = {
    "Emitido": "已开单", "Pagado": "已结算", "Anulado": "已作废", "Reservado": "已预约"
};

export function TicketHistory() {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [viewMode, setViewMode] = useState<'week' | 'month'>('week');
    const [statusFilter, setStatusFilter] = useState<string>("all");
    const [historyData, setHistoryData] = useState<TicketHistorial[]>([]);
    const [loadingHistory, setLoadingHistory] = useState(false);

    const fetchHistory = useCallback(async () => {
        setLoadingHistory(true);
        try {
            let start, end;
            if (viewMode === 'week') {
                start = format(startOfWeek(currentDate, { weekStartsOn: 1 }), 'yyyy-MM-dd');
                end = format(endOfWeek(currentDate, { weekStartsOn: 1 }), 'yyyy-MM-dd');
            } else {
                start = format(startOfMonth(currentDate), 'yyyy-MM-dd');
                end = format(endOfMonth(currentDate), 'yyyy-MM-dd');
            }
            const data = await getTicketHistory(start, end);
            setHistoryData(data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoadingHistory(false);
        }
    }, [currentDate, viewMode]);

    useEffect(() => {
        fetchHistory();
    }, [fetchHistory]);

    const nextPeriod = () => {
        if (viewMode === 'week') setCurrentDate(addWeeks(currentDate, 1));
        else setCurrentDate(addMonths(currentDate, 1));
    }

    const prevPeriod = () => {
        if (viewMode === 'week') setCurrentDate(subWeeks(currentDate, 1));
        else setCurrentDate(subMonths(currentDate, 1));
    }

    const filteredData = useMemo(() => historyData.filter(t => {
        if (statusFilter === "all") return true;
        return t.estado === statusFilter;
    }), [historyData, statusFilter]);

    // --- 分页逻辑：每页 20 条，避免一次渲染全部 DOM ---
    const PAGE_SIZE = 20;
    const [currentPage, setCurrentPage] = useState(1);
    const totalPages = Math.max(1, Math.ceil(filteredData.length / PAGE_SIZE));
    const paginatedData = useMemo(() => {
        const start = (currentPage - 1) * PAGE_SIZE;
        return filteredData.slice(start, start + PAGE_SIZE);
    }, [filteredData, currentPage]);

    // 筛选条件变化时重置到第一页
    useEffect(() => {
        setCurrentPage(1);
    }, [statusFilter, historyData]);

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold text-foreground mb-2">停车记录</h1>
                <p className="text-muted-foreground">查询按周/月的停车工单记录</p>
            </div>

            <Card className="p-6 bg-card border border-border">
                <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
                    <div className="flex items-center gap-2">
                        <h2 className="text-xl font-bold">
                            {viewMode === 'week' ? '周' : '月'}记录
                        </h2>
                        <div className="flex bg-muted rounded-md p-1">
                            <button
                                onClick={() => setViewMode('week')}
                                className={`px-3 py-1 text-xs rounded-sm transition-all ${viewMode === 'week' ? 'bg-background shadow-sm font-medium' : 'text-muted-foreground hover:text-foreground'}`}
                            >
                                按周
                            </button>
                            <button
                                onClick={() => setViewMode('month')}
                                className={`px-3 py-1 text-xs rounded-sm transition-all ${viewMode === 'month' ? 'bg-background shadow-sm font-medium' : 'text-muted-foreground hover:text-foreground'}`}
                            >
                                按月
                            </button>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 justify-center">
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="px-3 py-1 bg-input border border-border rounded-md text-sm"
                        >
                            <option value="all">全部状态</option>
                            <option value="Emitido">已开单</option>
                            <option value="Pagado">已结算</option>
                            <option value="Anulado">已作废</option>
                            <option value="Reservado">已预约</option>
                        </select>

                        <div className="flex items-center gap-2">
                            <Button variant="outline" size="sm" onClick={prevPeriod}>&lt;</Button>
                            <div className="text-center min-w-[150px]">
                                <p className="text-sm font-medium">
                                    {viewMode === 'week' ? '第' : ''}
                                </p>
                                <p className="text-sm text-muted-foreground capitalize">
                                    {viewMode === 'week'
                                        ? `${format(startOfWeek(currentDate, { weekStartsOn: 1 }), "MM月dd日", { locale: zhCN })} 至 ${format(endOfWeek(currentDate, { weekStartsOn: 1 }), "MM月dd日", { locale: zhCN })}`
                                        : format(currentDate, "MMMM yyyy", { locale: zhCN })
                                    }
                                </p>
                            </div>
                            <Button variant="outline" size="sm" onClick={nextPeriod}>&gt;</Button>
                        </div>
                    </div>
                </div>

                {loadingHistory ? (
                    <p className="text-center py-8">加载记录中...</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="bg-muted/50">
                                    <th className="text-left py-2 px-4 rounded-l-md">工单号</th>
                                    <th className="text-left py-2 px-4">车牌号</th>
                                    <th className="text-left py-2 px-4">入场</th>
                                    <th className="text-left py-2 px-4">出场</th>
                                    <th className="text-left py-2 px-4">状态</th>
                                    <th className="text-left py-2 px-4 rounded-r-md">详情 / 原因</th>
                                </tr>
                            </thead>
                            <tbody>
                                {paginatedData.length === 0 ? (
                                    <tr><td colSpan={6} className="text-center py-4 text-muted-foreground">当前筛选条件下没有工单记录</td></tr>
                                ) : (
                                    paginatedData.map(t => (
                                        <tr key={t.id_ticket} className="border-b border-border hover:bg-muted/20">
                                            <td className="py-2 px-4 font-mono">{t.codigo_ticket}</td>
                                            <td className="py-2 px-4">{t.placa} <span className="text-xs text-muted-foreground">({t.tipo_vehiculo})</span></td>
                                            <td className="py-2 px-4">{t.hora_entrada}</td>
                                            <td className="py-2 px-4">{t.hora_salida || "-"}</td>
                                            <td className="py-2 px-4">
                                                <span className={`px-2 py-0.5 rounded text-xs font-semibold
                                        ${t.estado === 'Emitido' ? 'bg-blue-100 text-blue-700' :
                                                        t.estado === 'Pagado' ? 'bg-green-100 text-green-700' :
                                                            t.estado === 'Reservado' ? 'bg-yellow-100 text-yellow-700' :
                                                                'bg-red-100 text-red-700'}
                                    `}>
                                                    {STATUS_MAP[t.estado] || t.estado}
                                                </span>
                                            </td>
                                            <td className="py-2 px-4 text-xs text-muted-foreground">
                                                {t.estado === 'Reservado' ? (
                                                    <span className="flex items-center gap-1 text-yellow-700">
                                                        <CalendarClock className="w-3 h-3" /> {t.motivo_anulacion}
                                                    </span>
                                                ) : t.motivo_anulacion ? (
                                                    <span className="text-destructive flex items-center gap-1">
                                                        <Trash2 className="w-3 h-3" /> 已作废: {t.motivo_anulacion}
                                                    </span>
                                                ) : t.monto_total ? `合计: ¥${t.monto_total}` : "进行中"}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* --- 分页控件 --- */}
                {filteredData.length > PAGE_SIZE && (
                    <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
                        <p className="text-sm text-muted-foreground">
                            共 {filteredData.length} 条记录，第 {currentPage}/{totalPages} 页
                        </p>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={currentPage <= 1}
                                onClick={() => setCurrentPage(p => p - 1)}
                            >
                                上一页
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={currentPage >= totalPages}
                                onClick={() => setCurrentPage(p => p + 1)}
                            >
                                下一页
                            </Button>
                        </div>
                    </div>
                )}
            </Card>
        </div>
    )
}
