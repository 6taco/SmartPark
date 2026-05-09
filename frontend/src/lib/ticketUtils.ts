import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { VehiculoActivo } from "@/services/vehiculoService";
import type { Ticket } from "@/services/ticketService";

// Helper to format date
// Helper to format date
const formatDate = (dateString: string | Date | undefined | null) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleString();
};

const COMPANY_NAME = "智能停车管理系统";

export const generateEntryTicket = (vehicle: VehiculoActivo) => {
    const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: [80, 200] // Thermal printer width approx 80mm
    });

    // Header
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text(COMPANY_NAME, 40, 10, { align: "center" });

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text("入场凭证", 40, 18, { align: "center" });

    // Details
    const startY = 25;
    const lineHeight = 6;

    doc.setFontSize(9);
    doc.text(`工单: ${vehicle.codigo_ticket}`, 5, startY);
    doc.text(`日期: ${formatDate(new Date())}`, 5, startY + lineHeight);

    doc.line(5, startY + lineHeight * 1.5, 75, startY + lineHeight * 1.5);

    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text(`车牌: ${vehicle.placa}`, 5, startY + lineHeight * 3);
    doc.setFont("helvetica", "normal");
    doc.text(`车型: ${vehicle.tipo_vehiculo}`, 5, startY + lineHeight * 4);
    doc.text(`车位: ${vehicle.espacio}`, 5, startY + lineHeight * 5);
    doc.text(`入场时间:`, 5, startY + lineHeight * 6);
    doc.text(`${vehicle.hora_ingreso}`, 5, startY + lineHeight * 7);

    // Footer
    const footerY = startY + lineHeight * 9;
    doc.line(5, footerY, 75, footerY);

    doc.setFontSize(8);
    doc.text("请妥善保管此凭证", 40, footerY + 5, { align: "center" });
    doc.text("出场时需出示", 40, footerY + 9, { align: "center" });

    // Auto Print
    doc.autoPrint();
    window.open(doc.output('bloburl'), '_blank');
};

export const generateExitTicket = (ticket: Ticket) => {
    const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: [80, 200]
    });

    // Header
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text(COMPANY_NAME, 40, 10, { align: "center" });

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text("付款凭证", 40, 18, { align: "center" });

    // Details
    const startY = 25;
    const lineHeight = 6;

    doc.setFontSize(9);
    doc.text(`工单: ${ticket.codigo_ticket}`, 5, startY);
    doc.text(`日期: ${formatDate(new Date())}`, 5, startY + lineHeight);

    doc.line(5, startY + lineHeight * 1.5, 75, startY + lineHeight * 1.5);

    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text(`车牌: ${ticket.placa}`, 5, startY + lineHeight * 3);
    doc.setFont("helvetica", "normal");
    doc.text(`车型: ${ticket.tipo_vehiculo}`, 5, startY + lineHeight * 4);
    doc.text(`车位: ${ticket.codigo_espacio}`, 5, startY + lineHeight * 5);

    doc.text(`入场: ${formatDate(ticket.hora_entrada)}`, 5, startY + lineHeight * 6);
    doc.text(`出场: ${formatDate(ticket.hora_salida)}`, 5, startY + lineHeight * 7);

    // Tiempo formatting
    const timeStr = ticket.tiempo_permanencia ? `${Math.floor(ticket.tiempo_permanencia / 60)}h ${ticket.tiempo_permanencia % 60}m` : "0m";
    doc.text(`时长: ${timeStr}`, 5, startY + lineHeight * 8);

    doc.line(5, startY + lineHeight * 8.5, 75, startY + lineHeight * 8.5);

    // Total
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    const total = ticket.monto_total ? ticket.monto_total.toFixed(2) : "0.00";
    doc.text(`合计: ¥${total}`, 40, startY + lineHeight * 10, { align: "center" });

    // Footer
    const footerY = startY + lineHeight * 12;
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.text("感谢您的光临", 40, footerY, { align: "center" });
    doc.text("欢迎再次光临", 40, footerY + 4, { align: "center" });

    doc.autoPrint();
    window.open(doc.output('bloburl'), '_blank');
};
