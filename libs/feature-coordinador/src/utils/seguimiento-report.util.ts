import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { SeguimientoEstudiante } from '../models/coordinador.model';

export function exportarReporteSeguimiento(data: SeguimientoEstudiante[]): void {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.width;

  const img = new Image();
  img.src = '/full-logo.png';
  img.onload = () => {
    doc.addImage(img, 'PNG', 15, 10, 50, 30);

    doc.setFont('times', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(124, 58, 237);
    doc.text('Reporte de Seguimiento Estudiantil', 70, 28);

    doc.setFontSize(9);
    doc.setTextColor(150);
    doc.text(`Generado el: ${new Date().toLocaleString('es-CO')}`, pageWidth - 70, 20);

    doc.setDrawColor(230);
    doc.line(15, 45, pageWidth - 15, 45);

    const tableData = data.map(est => [
      est.nombre,
      est.grado || '—',
      est.entidadNombre || 'Sin asignar',
      `${est.horasValidadas}/${est.horasTotales}`,
      est.estado
    ]);

    autoTable(doc, {
      startY: 55,
      head: [['Estudiante', 'Grado', 'Entidad', 'Progreso de Horas', 'Estado']],
      body: tableData,
      theme: 'striped',
      styles: {
        font: 'times'
      },
      headStyles: {
        fillColor: [124, 58, 237],
        textColor: [255, 255, 255],
        fontSize: 10,
        fontStyle: 'bold',
        halign: 'center'
      },
      bodyStyles: {
        fontSize: 9,
        cellPadding: 4
      },
      columnStyles: {
        3: { halign: 'center' },
        4: { halign: 'center' }
      },
      alternateRowStyles: {
        fillColor: [250, 245, 255]
      },
      margin: { top: 50 }
    });

    const finalY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
    doc.setFont('times', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(180);
    doc.text('Este documento es un reporte informativo generado por la plataforma ServiSocial.', 15, finalY);

    window.open(doc.output('bloburl'), '_blank');
  };
}