import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { generarReporte } from '@/services/reportesService';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Loader2, DollarSign, Car, Clock, Calendar, BarChart3, Search, Download, FileText } from 'lucide-react';
import * as XLSX from 'xlsx';
// --- INTERFACES ---
interface PaidTicket {
    id_ticket: number;
    codigo_ticket: string;
    hora_entrada: string;
    hora_salida: string;
    tiempo_permanencia: number;
    monto_total: number;
    placa: string;
    tipo_vehiculo: string;
    codigo_espacio: string;
}

export function ReportsModule() {
    const [fechaInicio, setFechaInicio] = useState('');
    const [fechaFin, setFechaFin] = useState('');
    const [loading, setLoading] = useState(false);
    const [reportData, setReportData] = useState<any>(null);

    // Estados para la Tabla de Detalle
    const [paidTickets, setPaidTickets] = useState<PaidTicket[]>([]);
    const [loadingTickets, setLoadingTickets] = useState(false);

    const handleGenerate = async () => {
        if (!fechaInicio || !fechaFin) {
            alert("请选择起止日期");
            return;
        }

        setLoading(true);
        setLoadingTickets(true);

        try {
            // 1. Generar estadísticas y gráficos
            const data = await generarReporte(fechaInicio, fechaFin);
            setReportData(data);

            // 2. Cargar el detalle de tickets (Tabla)
            const res = await fetch('http://localhost:8800/api/tickets?estado=Pagado');
            if (res.ok) {
                const tickets: PaidTicket[] = await res.json();
                setPaidTickets(tickets);
            }

        } catch (error) {
            console.error(error);
            alert("生成报表失败");
        } finally {
            setLoading(false);
            setLoadingTickets(false);
        }
    };

    const handleExportExcel = () => {
        if (paidTickets.length === 0) return;

        // A. Formatear los datos para que el Excel se vea profesional
        const datosParaExcel = paidTickets.map(ticket => ({
            "工单号": ticket.codigo_ticket,
            "车牌号": ticket.placa,
            "车型": ticket.tipo_vehiculo,
            "车位": ticket.codigo_espacio,
            "入场": new Date(ticket.hora_entrada).toLocaleString(),
            "出场": new Date(ticket.hora_salida).toLocaleString(),
            "时长(分钟)": ticket.tiempo_permanencia,
            "金额(¥)": Number(ticket.monto_total).toFixed(2)
        }));

        // B. Crear una hoja de trabajo (Worksheet)
        const worksheet = XLSX.utils.json_to_sheet(datosParaExcel);

        // C. Ajustar ancho de columnas automáticamente (Opcional, mejora visual)
        const wscols = [
            { wch: 15 }, // Ticket
            { wch: 10 }, // Placa
            { wch: 12 }, // Tipo
            { wch: 8 },  // Espacio
            { wch: 20 }, // Entrada
            { wch: 20 }, // Salida
            { wch: 12 }, // Tiempo
            { wch: 12 }  // Monto
        ];
        worksheet['!cols'] = wscols;
        alert("正在生成包含 " + paidTickets.length + " 条工单的Excel文件...");

        // D. Crear el libro de trabajo (Workbook) y agregar la hoja
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "工单报表");

        // E. Generar el nombre del archivo con la fecha actual
        const fechaHoy = new Date().toISOString().split('T')[0];
        const nombreArchivo = `停车报表_${fechaHoy}.xlsx`;

        // F. Descargar el archivo
        XLSX.writeFile(workbook, nombreArchivo);
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">

            {/* --- SECCIÓN DE FILTROS --- */}
            <div className="flex flex-col md:flex-row justify-between items-end gap-4 bg-background p-4 rounded-lg shadow-sm border">
                <div className="space-y-2 w-full md:w-auto">
                    <h2 className="text-2xl font-bold tracking-tight">财务报表</h2>
                    <p className="text-muted-foreground text-sm">查看收入、占用率和交易明细</p>
                </div>

                <div className="flex gap-2 items-end w-full md:w-auto">
                    <div className="grid gap-1.5">
                        <label className="text-xs font-medium">开始日期</label>
                        <Input
                            type="date"
                            value={fechaInicio}
                            onChange={(e) => setFechaInicio(e.target.value)}
                            className="w-full md:w-40"
                        />
                    </div>
                    <div className="grid gap-1.5">
                        <label className="text-xs font-medium">结束日期</label>
                        <Input
                            type="date"
                            value={fechaFin}
                            onChange={(e) => setFechaFin(e.target.value)}
                            className="w-full md:w-40"
                        />
                    </div>
                    <Button onClick={handleGenerate} disabled={loading} className="bg-blue-600 hover:bg-blue-700">
                        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
                        生成
                    </Button>
                </div>
            </div>

            {reportData ? (
                <div className="space-y-6">
                    {/* --- KPI CARDS (RESUMEN) --- */}
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">总收入</CardTitle>
                                <DollarSign className="h-4 w-4 text-green-600" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">¥{reportData.resumen.total_ingresos}</div>
                                <p className="text-xs text-muted-foreground">所选时间段内</p>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">服务车辆数</CardTitle>
                                <Car className="h-4 w-4 text-blue-600" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{reportData.resumen.total_vehiculos}</div>
                                <p className="text-xs text-muted-foreground">已结算工单</p>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">平均停车时长</CardTitle>
                                <Clock className="h-4 w-4 text-orange-600" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{reportData.resumen.promedio_minutos_permanencia} min</div>
                                <p className="text-xs text-muted-foreground">每车平均时长</p>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">平均工单金额</CardTitle>
                                <DollarSign className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">¥{parseFloat(reportData.resumen.ticket_promedio).toFixed(2)}</div>
                                <p className="text-xs text-muted-foreground">每笔平均收入</p>
                            </CardContent>
                        </Card>
                    </div>

                    {/* --- GRÁFICO --- */}
                    <Card className="col-span-4">
                        <CardHeader>
                            <CardTitle>收入趋势</CardTitle>
                        </CardHeader>
                        <CardContent className="pl-2">
                            <div className="h-[300px] w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={reportData.grafica}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                        <XAxis
                                            dataKey="fecha"
                                            stroke="#888888"
                                            fontSize={12}
                                            tickLine={false}
                                            axisLine={false}
                                            tickFormatter={(value) => new Date(value).toLocaleDateString()}
                                        />
                                        <YAxis
                                            stroke="#888888"
                                            fontSize={12}
                                            tickLine={false}
                                            axisLine={false}
                                            tickFormatter={(value) => `¥${value}`}
                                        />
                                        <Tooltip
                                            formatter={(value) => [`¥${value}`, '收入']}
                                            labelFormatter={(label) => new Date(label).toLocaleDateString()}
                                        />
                                        <Legend />
                                        <Bar dataKey="ingresos_dia" name="收入 (¥)" fill="#2563eb" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </CardContent>
                    </Card>

                    {/* --- TABLA DE DETALLE (MIGRADA DE ADMINISTRACIÓN) --- */}
                    <Card className="col-span-4">
                        <CardHeader className="flex flex-row items-center justify-between">
                            <div className="flex items-center gap-2">
                                <FileText className="h-5 w-5 text-gray-500" />
                                <CardTitle>交易明细</CardTitle>
                            </div>
                            <Button variant="outline" size="sm" onClick={handleExportExcel} disabled={paidTickets.length === 0}>
                                <Download className="w-4 h-4 mr-2" />
                                导出
                            </Button>
                        </CardHeader>
                        <CardContent>
                            {loadingTickets ? (
                                <div className="flex justify-center p-8"><Loader2 className="animate-spin" /></div>
                            ) : (
                                <div className="overflow-x-auto border rounded-md">
                                    <table className="w-full text-sm text-left">
                                        <thead className="bg-muted/50 text-muted-foreground uppercase text-xs">
                                            <tr>
                                                <th className="p-3">工单号</th>
                                                <th className="p-3">车牌号</th>
                                                <th className="p-3">车型</th>
                                                <th className="p-3">入场</th>
                                                <th className="p-3">出场</th>
                                                <th className="p-3 text-center">时长(分钟)</th>
                                                <th className="p-3 text-right">金额</th>
                                                <th className="p-3 text-center">车位</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border bg-background">
                                            {paidTickets.length > 0 ? (
                                                paidTickets.map((t) => (
                                                    <tr key={t.id_ticket} className="hover:bg-muted/50 transition-colors">
                                                        <td className="p-3 font-medium">{t.codigo_ticket}</td>
                                                        <td className="p-3">{t.placa}</td>
                                                        <td className="p-3">{t.tipo_vehiculo}</td>
                                                        <td className="p-3 text-muted-foreground">{new Date(t.hora_entrada).toLocaleTimeString()} <span className="text-xs">{new Date(t.hora_entrada).toLocaleDateString()}</span></td>
                                                        <td className="p-3 text-muted-foreground">{new Date(t.hora_salida).toLocaleTimeString()} <span className="text-xs">{new Date(t.hora_salida).toLocaleDateString()}</span></td>
                                                        <td className="p-3 text-center">{t.tiempo_permanencia}</td>
                                                        <td className="p-3 text-right font-bold text-green-600">¥{Number(t.monto_total).toFixed(2)}</td>
                                                        <td className="p-3 text-center"><span className="bg-background px-2 py-1 rounded">{t.codigo_espacio}</span></td>
                                                    </tr>
                                                ))
                                            ) : (
                                                <tr>
                                                    <td colSpan={8} className="text-center p-8 text-muted-foreground">
                                                        所选时间段内没有已结算的工单
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                </div>
            ) : (
                <div className="flex flex-col items-center justify-center h-96 border-2 border-dashed rounded-lg bg-background">
                    <div className="bg-background p-4 rounded-full shadow-sm mb-4">
                        <BarChart3 className="h-10 w-10 text-blue-600" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">报表生成器</h3>
                    <p className="text-muted-foreground max-w-sm text-center mt-1">
                        请在上方选择日期范围，查看财务指标、业绩图表和工单明细。
                    </p>
                </div>
            )}
        </div>
    );
}