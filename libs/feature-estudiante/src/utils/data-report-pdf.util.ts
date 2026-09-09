import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

interface JsPdfWithAutoTable extends jsPDF {
  lastAutoTable: { finalY: number };
}

interface UsuarioData {
  tipoIdentificacion: string;
  identificacion: string;
  nombres: string;
  apellidos: string;
  correo: string;
  telefono?: string;
  direccion?: string;
  nombreEntidadEdu?: string;
  activo: boolean;
}

interface PoliticaData {
  version: string;
  contenido: string;
}

interface ActividadData {
  semana: string;
  fecha: string | Date;
  actividad: string;
  horas: number;
  estado: string;
}

export function generarReporteDatosPDF(
  usuario: UsuarioData,
  politica: PoliticaData,
  actividades: ActividadData[]
): void {
  const doc = new jsPDF() as JsPdfWithAutoTable;
  const pageWidth = doc.internal.pageSize.width;
  const img = new Image();
  img.src = '/full-logo.png';

  img.onload = () => {
    agregarEncabezado(doc, pageWidth);
    agregarSeccionUsuario(doc, usuario);
    agregarSeccionActividades(doc, actividades);
    agregarSeccionPolitica(doc, politica, pageWidth);
    agregarPiePagina(doc);
    
    doc.save(`Reporte_Tratamiento_Datos_${usuario.identificacion}.pdf`);
  };

  img.onerror = () => {
    console.warn('No se pudo cargar el logo, generando PDF sin imagen.');
    agregarSeccionUsuario(doc, usuario);
    agregarSeccionActividades(doc, actividades);
    agregarSeccionPolitica(doc, politica, pageWidth);
    agregarPiePagina(doc);
    doc.save(`Reporte_Tratamiento_Datos_${usuario.identificacion}.pdf`);
  };
}

function agregarEncabezado(doc: jsPDF, pageWidth: number): void {
  doc.addImage('/full-logo.png', 'PNG', 15, 10, 50, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(30, 41, 59);
  doc.text('Reporte de Tratamiento de Datos Personales', 70, 22);
  doc.setFontSize(9);
  doc.setTextColor(100);
  doc.text(`Generado el: ${new Date().toLocaleString('es-CO')}`, pageWidth - 70, 15);
  doc.text('Ley 1581 de 2012 · Habéas Data', pageWidth - 70, 20);
  doc.setDrawColor(226, 232, 240);
  doc.line(15, 35, pageWidth - 15, 35);
}

function agregarSeccionUsuario(doc: jsPDF, usuario: UsuarioData): void {
  doc.setFontSize(12);
  doc.setTextColor(30, 41, 59);
  doc.text('1. Información del Titular de los Datos', 15, 45);

  autoTable(doc, {
    startY: 50,
    head: [['Campo', 'Valor']],
    body: [
      ['Identificación', `${usuario.tipoIdentificacion} ${usuario.identificacion}`],
      ['Nombre Completo', `${usuario.nombres} ${usuario.apellidos}`],
      ['Correo Electrónico', usuario.correo],
      ['Teléfono', usuario.telefono || 'No registrado'],
      ['Dirección', usuario.direccion || 'No registrada'],
      ['Entidad Educativa', usuario.nombreEntidadEdu || 'UDENAR'],
      ['Estado de Cuenta', usuario.activo ? 'Activo' : 'Inactivo']
    ],
    theme: 'striped',
    headStyles: { fillColor: [79, 70, 229], textColor: 255 },
    styles: { fontSize: 10, cellPadding: 3 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 50 } }
  });
}

function agregarSeccionActividades(doc: jsPDF, actividades: ActividadData[]): void {
  const docWithTable = doc as JsPdfWithAutoTable;
  const currentY = docWithTable.lastAutoTable.finalY + 15;
  
  doc.text('2. Resumen de Actividades de Servicio Social', 15, currentY);
  
  const actividadesData = actividades.map(act => [
    act.semana,
    new Date(act.fecha).toLocaleDateString('es-CO'),
    act.actividad,
    `${act.horas}h`,
    act.estado
  ]);

  autoTable(doc, {
    startY: currentY + 5,
    head: [['Semana', 'Fecha', 'Actividad', 'Horas', 'Estado']],
    body: actividadesData.length > 0 ? actividadesData : [['-', '-', 'No hay actividades registradas', '-', '-']],
    theme: 'grid',
    headStyles: { fillColor: [71, 85, 105], textColor: 255 },
    styles: { fontSize: 9 }
  });
}

function agregarSeccionPolitica(doc: jsPDF, politica: PoliticaData, pageWidth: number): void {
  const docWithTable = doc as JsPdfWithAutoTable;
  let currentY = docWithTable.lastAutoTable.finalY + 15;
  
  if (currentY > 230) {
    doc.addPage();
    currentY = 20;
  }

  doc.setFont('helvetica', 'bold');
  doc.text(`3. Política de Privacidad Vigente (Versión ${politica.version})`, 15, currentY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100);
  
  const splitContent = doc.splitTextToSize(politica.contenido, pageWidth - 30);
  doc.text(splitContent, 15, currentY + 7);
}

function agregarPiePagina(doc: jsPDF): void {
  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  doc.text('Documento generado automáticamente por el sistema de gestión de Servicio Social.', 15, doc.internal.pageSize.height - 10);
}
