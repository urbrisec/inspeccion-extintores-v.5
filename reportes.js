let inspecciones = [];
let inspeccionesFiltradas = [];
let empresas = [];
let empresaSeleccionadaFiltro = null;

// Cargar datos al iniciar
document.addEventListener('DOMContentLoaded', function() {
    console.log('Reportes.js iniciado');
    cargarEmpresas();
    cargarDatos();
    
    // Establecer mes actual por defecto
    const hoy = new Date();
    const mesActual = hoy.toISOString().slice(0, 7);
    document.getElementById('filterMes').value = mesActual;
});

function cargarEmpresas() {
    try {
        const empresasData = localStorage.getItem('empresasData');
        const selectEmpresa = document.getElementById('filterEmpresa');
        
        if (!selectEmpresa) return;
        
        selectEmpresa.innerHTML = '<option value="">Todas las Empresas</option>';
        
        if (empresasData) {
            empresas = JSON.parse(empresasData);
            console.log('Empresas cargadas:', empresas.length);
            
            empresas.forEach(function(empresa) {
                const option = document.createElement('option');
                option.value = empresa.id;
                option.textContent = empresa.nombre;
                selectEmpresa.appendChild(option);
            });
        }
        
        // Event listener para cambio de empresa
        selectEmpresa.addEventListener('change', function() {
            if (this.value) {
                empresaSeleccionadaFiltro = empresas.find(function(e) { 
                    return e.id == this.value; 
                }.bind(this));
            } else {
                empresaSeleccionadaFiltro = null;
            }
            aplicarFiltros();
        });
        
    } catch (error) {
        console.error('Error al cargar empresas:', error);
    }
}

function cargarDatos() {
    try {
        if (typeof(Storage) !== "undefined") {
            const data = localStorage.getItem('inspeccionesData');
            if (data) {
                inspecciones = JSON.parse(data);
                console.log('Datos cargados:', inspecciones.length, 'inspecciones');
                aplicarFiltros();
            } else {
                mostrarMensaje('No hay inspecciones registradas. Ve a la aplicación principal (index.html) para crear inspecciones.');
            }
        }
    } catch (error) {
        console.error('Error al cargar datos:', error);
        mostrarMensaje('Error al cargar datos: ' + error.message);
    }
}

function aplicarFiltros() {
    const empresaId = document.getElementById('filterEmpresa').value;
    const mes = document.getElementById('filterMes').value;
    const desde = document.getElementById('filterDesde').value;
    const hasta = document.getElementById('filterHasta').value;
    const estado = document.getElementById('filterEstado').value;

    console.log('Aplicando filtros:', { empresaId, mes, desde, hasta, estado });

    inspeccionesFiltradas = inspecciones.filter(function(insp) {
        let cumpleFiltro = true;

        // Filtro por empresa
        if (empresaId && insp.empresaId != empresaId) {
            cumpleFiltro = false;
        }

        // Filtro por mes
        if (mes) {
            const fechaInsp = insp.fechaInspeccion.slice(0, 7);
            if (fechaInsp !== mes) cumpleFiltro = false;
        }

        // Filtro por rango de fechas
        if (desde && insp.fechaInspeccion < desde) cumpleFiltro = false;
        if (hasta && insp.fechaInspeccion > hasta) cumpleFiltro = false;

        // Filtro por estado
        if (estado && insp.estado !== estado) cumpleFiltro = false;

        return cumpleFiltro;
    });

    console.log('Inspecciones filtradas:', inspeccionesFiltradas.length);
    mostrarResultados();
}

function mostrarResultados() {
    const resultsDiv = document.getElementById('results');
    const empresaInfoHeader = document.getElementById('empresaInfoHeader');
    
    // Mostrar info de empresa si está filtrada
    if (empresaSeleccionadaFiltro) {
        const totalExtintores = new Set(
            inspeccionesFiltradas.map(function(i) { return i.numeroSerie; })
        ).size;
        
        empresaInfoHeader.innerHTML = 
            '<div class="empresa-info-header">' +
            '<h3>🏢 Reporte de: ' + empresaSeleccionadaFiltro.nombre + '</h3>' +
            '<p><strong>RNC:</strong> ' + (empresaSeleccionadaFiltro.rnc || 'N/A') + '</p>' +
            '<p><strong>Contacto:</strong> ' + (empresaSeleccionadaFiltro.contacto || 'N/A') + '</p>' +
            '<p><strong>Extintores en este reporte:</strong> ' + totalExtintores + '</p>' +
            '</div>';
    } else {
        empresaInfoHeader.innerHTML = '';
    }
    
    if (inspeccionesFiltradas.length === 0) {
        resultsDiv.innerHTML = '<div class="no-data"><h3>No se encontraron inspecciones con estos filtros</h3><p>Intenta ajustar los filtros o crear nuevas inspecciones.</p></div>';
        return;
    }

    // Calcular estadísticas
    const aprobadas = inspeccionesFiltradas.filter(function(i) { return i.estado === 'aprobado'; }).length;
    const rechazadas = inspeccionesFiltradas.length - aprobadas;
    const promedioVerificaciones = inspeccionesFiltradas.reduce(function(sum, i) { 
        return sum + (i.checksAprobados / i.totalChecks * 100); 
    }, 0) / inspeccionesFiltradas.length;

    let html = '<h2 style="margin-bottom: 20px;">Resultados: ' + inspeccionesFiltradas.length + ' inspecciones</h2>';
    
    // Tarjetas de estadísticas
    html += '<div class="stats-grid">';
    html += '<div class="stat-card"><div class="stat-number">' + inspeccionesFiltradas.length + '</div><div class="stat-label">Total Inspecciones</div></div>';
    html += '<div class="stat-card"><div class="stat-number">' + aprobadas + '</div><div class="stat-label">Aprobadas</div></div>';
    html += '<div class="stat-card"><div class="stat-number">' + rechazadas + '</div><div class="stat-label">Requieren Atención</div></div>';
    html += '<div class="stat-card"><div class="stat-number">' + Math.round(promedioVerificaciones) + '%</div><div class="stat-label">Cumplimiento Promedio</div></div>';
    html += '</div>';

    // Lista de inspecciones
    html += '<h3 style="margin-bottom: 15px;">Detalle de Inspecciones</h3>';
    
    inspeccionesFiltradas.forEach(function(insp) {
        html += '<div class="inspection-card">';
        html += '<h4>📍 ' + insp.ubicacion + ' - Serie: ' + insp.numeroSerie + '</h4>';
        
        // Mostrar empresa si no está filtrado por empresa específica
        if (!empresaSeleccionadaFiltro && insp.empresaNombre) {
            html += '<span class="empresa-badge">🏢 ' + insp.empresaNombre + '</span><br>';
        }
        
        html += '<p><strong>Tipo:</strong> ' + insp.tipoExtintor + ' | ';
        html += '<strong>Fecha:</strong> ' + new Date(insp.fechaInspeccion).toLocaleDateString('es-DO') + ' | ';
        html += '<strong>Inspector:</strong> ' + insp.inspector + '</p>';
        html += '<p><strong>Verificaciones:</strong> ' + insp.checksAprobados + '/' + insp.totalChecks + ' (' + Math.round(insp.checksAprobados/insp.totalChecks*100) + '%)</p>';
        if (insp.observaciones) {
            html += '<p><strong>Observaciones:</strong> ' + insp.observaciones + '</p>';
        }
        html += '<span style="display: inline-block; padding: 5px 15px; border-radius: 20px; font-size: 12px; font-weight: 600; margin-top: 10px; background: ' + (insp.estado === 'aprobado' ? '#d4edda' : '#f8d7da') + '; color: ' + (insp.estado === 'aprobado' ? '#155724' : '#721c24') + ';">';
        html += insp.estado === 'aprobado' ? '✓ APROBADO' : '✗ REQUIERE ATENCIÓN';
        html += '</span></div>';
    });

    resultsDiv.innerHTML = html;
}

function mostrarMensaje(mensaje) {
    document.getElementById('results').innerHTML = '<div class="no-data"><h3>' + mensaje + '</h3></div>';
    document.getElementById('empresaInfoHeader').innerHTML = '';
}

function generarReportePDF() {
    console.log('Iniciando generación de PDF...');
    
    if (inspeccionesFiltradas.length === 0) {
        alert('No hay datos para generar el reporte. Aplica los filtros primero.');
        return;
    }

    if (typeof window.jspdf === 'undefined') {
        alert('⚠️ Error: No se pudo cargar la librería de PDF.\n\nPor favor:\n1. Verifica tu conexión a internet\n2. Recarga la página (F5)\n3. Intenta de nuevo');
        console.error('window.jspdf no está definido');
        return;
    }

    try {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        
        // Obtener info de empresa si está filtrada
        let tituloEmpresa = '';
        let infoEmpresa = {};
        
        if (empresaSeleccionadaFiltro) {
            tituloEmpresa = empresaSeleccionadaFiltro.nombre;
            infoEmpresa = empresaSeleccionadaFiltro;
        }
        
        // Portada
        doc.setFillColor(102, 126, 234);
        doc.rect(0, 0, pageWidth, 70, 'F');
        
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(22);
        doc.setFont(undefined, 'bold');
        doc.text('REPORTE DE INSPECCIONES', pageWidth / 2, 25, { align: 'center' });
        
        doc.setFontSize(14);
        if (tituloEmpresa) {
            doc.text(tituloEmpresa, pageWidth / 2, 40, { align: 'center' });
            if (infoEmpresa.rnc) {
                doc.setFontSize(10);
                doc.text('RNC: ' + infoEmpresa.rnc, pageWidth / 2, 48, { align: 'center' });
            }
        } else {
            doc.text('Todas las Empresas', pageWidth / 2, 40, { align: 'center' });
        }
        
        doc.setFontSize(10);
        doc.setTextColor(255, 255, 255);
        doc.text('Fecha: ' + new Date().toLocaleDateString('es-DO'), pageWidth / 2, 60, { align: 'center' });
        
        doc.setTextColor(0, 0, 0);

        // Período del reporte
        const mes = document.getElementById('filterMes').value;
        const desde = document.getElementById('filterDesde').value;
        const hasta = document.getElementById('filterHasta').value;
        
        let periodo = '';
        if (mes) {
            const fecha = new Date(mes + '-01');
            const nombreMes = fecha.toLocaleDateString('es-DO', { month: 'long', year: 'numeric' });
            periodo = 'Mes: ' + nombreMes.charAt(0).toUpperCase() + nombreMes.slice(1);
        } else if (desde || hasta) {
            periodo = 'Período: ';
            if (desde) periodo += 'Desde ' + new Date(desde).toLocaleDateString('es-DO');
            if (hasta) periodo += ' Hasta ' + new Date(hasta).toLocaleDateString('es-DO');
        }
        
        if (periodo) {
            doc.setFontSize(11);
            doc.text(periodo, pageWidth / 2, 80, { align: 'center' });
        }

        // Estadísticas
        const aprobadas = inspeccionesFiltradas.filter(function(i) { return i.estado === 'aprobado'; }).length;
        const rechazadas = inspeccionesFiltradas.length - aprobadas;
        const porcentajeAprobadas = Math.round(aprobadas/inspeccionesFiltradas.length*100);
        
        // Contar extintores únicos
        const extintoresUnicos = new Set(inspeccionesFiltradas.map(function(i) { return i.numeroSerie; })).size;
        
        let yPos = 95;
        doc.setFillColor(248, 249, 250);
        doc.rect(15, yPos, pageWidth - 30, 50, 'F');
        
        doc.setFontSize(12);
        doc.setFont(undefined, 'bold');
        doc.text('RESUMEN EJECUTIVO', 20, yPos + 10);
        
        doc.setFont(undefined, 'normal');
        doc.setFontSize(10);
        doc.text('Total de Inspecciones: ' + inspeccionesFiltradas.length, 20, yPos + 20);
        doc.text('Extintores Inspeccionados: ' + extintoresUnicos, 20, yPos + 28);
        doc.text('Aprobadas: ' + aprobadas + ' (' + porcentajeAprobadas + '%)', 20, yPos + 36);
        doc.text('Requieren Atención: ' + rechazadas + ' (' + (100 - porcentajeAprobadas) + '%)', 20, yPos + 44);

        // Tabla de inspecciones
        yPos = 155;
        
        // Encabezados de tabla
        doc.setFillColor(102, 126, 234);
        doc.rect(15, yPos, pageWidth - 30, 10, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(8);
        doc.setFont(undefined, 'bold');
        
        if (!empresaSeleccionadaFiltro) {
            doc.text('Empresa', 18, yPos + 7);
            doc.text('Ubicación', 50, yPos + 7);
            doc.text('Serie', 90, yPos + 7);
            doc.text('Fecha', 115, yPos + 7);
            doc.text('Checks', 140, yPos + 7);
            doc.text('Estado', 165, yPos + 7);
        } else {
            doc.text('Ubicación', 18, yPos + 7);
            doc.text('Serie', 65, yPos + 7);
            doc.text('Tipo', 90, yPos + 7);
            doc.text('Fecha', 110, yPos + 7);
            doc.text('Inspector', 135, yPos + 7);
            doc.text('Checks', 165, yPos + 7);
            doc.text('Estado', 180, yPos + 7);
        }
        
        doc.setTextColor(0, 0, 0);
        doc.setFont(undefined, 'normal');
        
        yPos += 10;
        
        // Datos de la tabla
        inspeccionesFiltradas.forEach(function(insp, index) {
            if (yPos > pageHeight - 30) {
                doc.addPage();
                yPos = 20;
                
                // Re-dibujar encabezados
                doc.setFillColor(102, 126, 234);
                doc.rect(15, yPos, pageWidth - 30, 10, 'F');
                doc.setTextColor(255, 255, 255);
                doc.setFontSize(8);
                doc.setFont(undefined, 'bold');
                
                if (!empresaSeleccionadaFiltro) {
                    doc.text('Empresa', 18, yPos + 7);
                    doc.text('Ubicación', 50, yPos + 7);
                    doc.text('Serie', 90, yPos + 7);
                    doc.text('Fecha', 115, yPos + 7);
                    doc.text('Checks', 140, yPos + 7);
                    doc.text('Estado', 165, yPos + 7);
                } else {
                    doc.text('Ubicación', 18, yPos + 7);
                    doc.text('Serie', 65, yPos + 7);
                    doc.text('Tipo', 90, yPos + 7);
                    doc.text('Fecha', 110, yPos + 7);
                    doc.text('Inspector', 135, yPos + 7);
                    doc.text('Checks', 165, yPos + 7);
                    doc.text('Estado', 180, yPos + 7);
                }
                
                doc.setTextColor(0, 0, 0);
                doc.setFont(undefined, 'normal');
                yPos += 10;
            }
            
            // Fondo alternado
            if (index % 2 === 0) {
                doc.setFillColor(248, 249, 250);
                doc.rect(15, yPos, pageWidth - 30, 8, 'F');
            }
            
            // Datos
            doc.setFontSize(7);
            
            if (!empresaSeleccionadaFiltro) {
                const empresaNombre = (insp.empresaNombre || 'N/A').substring(0, 12);
                const ubicacion = insp.ubicacion.substring(0, 15);
                const serie = insp.numeroSerie.substring(0, 10);
                
                doc.text(empresaNombre, 18, yPos + 6);
                doc.text(ubicacion, 50, yPos + 6);
                doc.text(serie, 90, yPos + 6);
                doc.text(new Date(insp.fechaInspeccion).toLocaleDateString('es-DO'), 115, yPos + 6);
                doc.text(insp.checksAprobados + '/' + insp.totalChecks, 140, yPos + 6);
            } else {
                const ubicacion = insp.ubicacion.substring(0, 18);
                const serie = insp.numeroSerie.substring(0, 10);
                const inspector = insp.inspector.substring(0, 12);
                
                doc.text(ubicacion, 18, yPos + 6);
                doc.text(serie, 65, yPos + 6);
                doc.text(insp.tipoExtintor, 90, yPos + 6);
                doc.text(new Date(insp.fechaInspeccion).toLocaleDateString('es-DO'), 110, yPos + 6);
                doc.text(inspector, 135, yPos + 6);
                doc.text(insp.checksAprobados + '/' + insp.totalChecks, 165, yPos + 6);
            }
            
            // Estado con color
            const xEstado = empresaSeleccionadaFiltro ? 180 : 165;
            if (insp.estado === 'aprobado') {
                doc.setTextColor(21, 87, 36);
                doc.text('Aprobado', xEstado, yPos + 6);
            } else {
                doc.setTextColor(114, 28, 36);
                doc.text('Atención', xEstado, yPos + 6);
            }
            doc.setTextColor(0, 0, 0);
            
            yPos += 8;
        });

        // Firma
        yPos += 20;
        if (yPos < pageHeight - 40) {
            doc.setDrawColor(0, 0, 0);
            doc.line(50, yPos, 100, yPos);
            doc.setFontSize(10);
            
            let firmaNombre = '';
            if (empresaSeleccionadaFiltro && empresaSeleccionadaFiltro.contacto) {
                firmaNombre = empresaSeleccionadaFiltro.contacto;
            } else {
                firmaNombre = 'Responsable de Seguridad';
            }
            
            doc.text(firmaNombre, 75, yPos + 7, { align: 'center' });
            doc.setFontSize(8);
            doc.text('Firma y Sello', 75, yPos + 13, { align: 'center' });
        }

        // Pie de página
        const totalPages = doc.internal.getNumberOfPages();
        for (let i = 1; i <= totalPages; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            doc.setTextColor(150, 150, 150);
            doc.text('Página ' + i + ' de ' + totalPages, pageWidth / 2, pageHeight - 10, { align: 'center' });
            doc.text(tituloEmpresa || 'Sistema de Inspección de Extintores', pageWidth / 2, pageHeight - 5, { align: 'center' });
        }

        // Guardar

        const nombreArchivo = 'Reporte_' + (tituloEmpresa ? tituloEmpresa.replace(/\s+/g, '_') : 'General') + '_' + (mes || 'Filtrado') + '_' + new Date().toISOString().split('T')[0] + '.pdf';
        doc.save(nombreArchivo);
        
        alert('✅ Reporte PDF generado exitosamente!\n\nArchivo: ' + nombreArchivo);
        console.log('PDF generado correctamente:', nombreArchivo);
        
    } catch (error) {
        console.error('Error al generar PDF:', error);
        alert('❌ Error al generar el PDF: ' + error.message + '\n\nRevisa la consola (F12) para más detalles.');
    }
}

function exportarReporteExcel() {
    if (inspeccionesFiltradas.length === 0) {
        alert('No hay datos para exportar. Aplica los filtros primero.');
        return;
    }

    let csv = 'Empresa,Ubicación,Número de Serie,Tipo,Fecha Inspección,Inspector,Verificaciones Aprobadas,Total Verificaciones,Porcentaje,Estado,Próximo Mantenimiento,Observaciones\n';
    
    inspeccionesFiltradas.forEach(function(insp) {
        const porcentaje = Math.round((insp.checksAprobados / insp.totalChecks) * 100);
        csv += '"' + (insp.empresaNombre || 'N/A') + '","' + insp.ubicacion + '","' + insp.numeroSerie + '","' + insp.tipoExtintor + '","' + 
               insp.fechaInspeccion + '","' + insp.inspector + '",' + insp.checksAprobados + ',' + 
               insp.totalChecks + ',' + porcentaje + '%,"' + 
               (insp.estado === 'aprobado' ? 'Aprobado' : 'Requiere Atención') + '","' + 
               insp.fechaProximoMantenimiento + '","' + (insp.observaciones || '').replace(/"/g, '""') + '"\n';
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    
    const empresaNombre = empresaSeleccionadaFiltro ? empresaSeleccionadaFiltro.nombre.replace(/\s+/g, '_') : 'General';
    const mes = document.getElementById('filterMes').value;
    a.download = 'Reporte_Excel_' + empresaNombre + '_' + (mes || 'Filtrado') + '_' + new Date().toISOString().split('T')[0] + '.csv';
    a.click();
    URL.revokeObjectURL(url);
    
    alert('✅ Reporte Excel exportado exitosamente!');
}

function generarReporteHTML() {
    if (inspeccionesFiltradas.length === 0) {
        alert('No hay datos para generar el reporte');
        return;
    }
    
    const aprobadas = inspeccionesFiltradas.filter(function(i) { return i.estado === 'aprobado'; }).length;
    const rechazadas = inspeccionesFiltradas.length - aprobadas;
    const extintoresUnicos = new Set(inspeccionesFiltradas.map(function(i) { return i.numeroSerie; })).size;
    
    const ventana = window.open('', '_blank');
    
    let tituloReporte = 'REPORTE DE INSPECCIONES';
    let subtituloReporte = '';
    
    if (empresaSeleccionadaFiltro) {
        tituloReporte = 'REPORTE DE INSPECCIONES - ' + empresaSeleccionadaFiltro.nombre;
        subtituloReporte = '<div style="background: #e3f2fd; padding: 15px; border-radius: 10px; margin: 20px 0;">';
        subtituloReporte += '<h3 style="color: #1976d2; margin-bottom: 10px;">Información de la Empresa</h3>';
        if (empresaSeleccionadaFiltro.rnc) {
            subtituloReporte += '<p><strong>RNC:</strong> ' + empresaSeleccionadaFiltro.rnc + '</p>';
        }
        if (empresaSeleccionadaFiltro.direccion) {
            subtituloReporte += '<p><strong>Dirección:</strong> ' + empresaSeleccionadaFiltro.direccion + '</p>';
        }
        if (empresaSeleccionadaFiltro.contacto) {
            subtituloReporte += '<p><strong>Contacto:</strong> ' + empresaSeleccionadaFiltro.contacto + '</p>';
        }
        subtituloReporte += '</div>';
    }
    
    let html = `
    <!DOCTYPE html>
    <html>
    <head>
        <title>Reporte de Inspecciones</title>
        <style>
            body { 
                font-family: Arial, sans-serif; 
                padding: 20px; 
                max-width: 1200px;
                margin: 0 auto;
            }
            h1 { 
                color: #667eea; 
                text-align: center; 
                margin-bottom: 10px;
            }
            .subtitle {
                text-align: center;
                color: #666;
                margin-bottom: 30px;
            }
            table { 
                width: 100%; 
                border-collapse: collapse; 
                margin-top: 20px; 
            }
            th { 
                background: #667eea; 
                color: white; 
                padding: 12px; 
                text-align: left;
                font-size: 13px;
            }
            td { 
                border: 1px solid #ddd; 
                padding: 10px; 
                font-size: 12px;
            }
            tr:nth-child(even) { 
                background: #f8f9fa; 
            }
            tr:hover {
                background: #e9ecef;
            }
            .stats { 
                display: flex; 
                gap: 20px; 
                justify-content: center; 
                margin: 30px 0; 
                flex-wrap: wrap;
            }
            .stat-box { 
                background: #667eea; 
                color: white; 
                padding: 25px; 
                border-radius: 10px; 
                text-align: center;
                min-width: 150px;
            }
            .stat-box h2 {
                margin: 0 0 10px 0;
                font-size: 36px;
            }
            .stat-box p {
                margin: 0;
                font-size: 14px;
            }
            .estado-aprobado {
                color: #28a745;
                font-weight: bold;
            }
            .estado-rechazado {
                color: #dc3545;
                font-weight: bold;
            }
            .empresa-badge {
                background: #e3f2fd;
                color: #1976d2;
                padding: 4px 10px;
                border-radius: 12px;
                font-size: 11px;
                font-weight: 600;
            }
            button {
                padding: 15px 30px;
                background: #667eea;
                color: white;
                border: none;
                border-radius: 10px;
                cursor: pointer;
                font-size: 16px;
                margin: 20px 0;
                display: block;
                margin-left: auto;
                margin-right: auto;
            }
            button:hover {
                background: #5568d3;
            }
            @media print { 
                button { display: none; }
                body { padding: 10px; }
            }
        </style>
    </head>
    <body>
        <h1>${tituloReporte}</h1>
        <p class="subtitle">Generado el ${new Date().toLocaleDateString('es-DO')} a las ${new Date().toLocaleTimeString('es-DO')}</p>
        
        ${subtituloReporte}
        
        <div class="stats">
            <div class="stat-box">
                <h2>${inspeccionesFiltradas.length}</h2>
                <p>Total Inspecciones</p>
            </div>
            <div class="stat-box">
                <h2>${extintoresUnicos}</h2>
                <p>Extintores</p>
            </div>
            <div class="stat-box">
                <h2>${aprobadas}</h2>
                <p>Aprobadas</p>
            </div>
            <div class="stat-box">
                <h2>${rechazadas}</h2>
                <p>Requieren Atención</p>
            </div>
            <div class="stat-box">
                <h2>${Math.round(aprobadas/inspeccionesFiltradas.length*100)}%</h2>
                <p>Cumplimiento</p>
            </div>
        </div>
        
        <table>
            <thead>
                <tr>
                    <th>#</th>
                    ${empresaSeleccionadaFiltro ? '' : '<th>Empresa</th>'}
                    <th>Ubicación</th>
                    <th>N° Serie</th>
                    <th>Tipo</th>
                    <th>Fecha</th>
                    <th>Inspector</th>
                    <th>Checks</th>
                    <th>Estado</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    inspeccionesFiltradas.forEach(function(insp, index) {
        const estadoClass = insp.estado === 'aprobado' ? 'estado-aprobado' : 'estado-rechazado';
        const estadoTexto = insp.estado === 'aprobado' ? '✓ Aprobado' : '✗ Atención';
        
        html += '<tr>';
        html += '<td>' + (index + 1) + '</td>';
        
        if (!empresaSeleccionadaFiltro) {
            html += '<td><span class="empresa-badge">' + (insp.empresaNombre || 'N/A') + '</span></td>';
        }
        
        html += '<td>' + insp.ubicacion + '</td>';
        html += '<td>' + insp.numeroSerie + '</td>';
        html += '<td>' + insp.tipoExtintor + '</td>';
        html += '<td>' + new Date(insp.fechaInspeccion).toLocaleDateString('es-DO') + '</td>';
        html += '<td>' + insp.inspector + '</td>';
        html += '<td>' + insp.checksAprobados + '/' + insp.totalChecks + ' (' + Math.round(insp.checksAprobados/insp.totalChecks*100) + '%)</td>';
        html += '<td class="' + estadoClass + '">' + estadoTexto + '</td>';
        html += '</tr>';
    });
    
    html += `
            </tbody>
        </table>
        
        <button onclick="window.print()">🖨️ Imprimir / Guardar como PDF</button>
        
        <p style="text-align: center; color: #999; margin-top: 30px; font-size: 12px;">
            Sistema de Inspección de Extintores - Reporte Generado Automáticamente
        </p>
    </body>
    </html>
    `;
    
    ventana.document.write(html);
    ventana.document.close();
}

console.log('✅ reportes.js cargado correctamente');
