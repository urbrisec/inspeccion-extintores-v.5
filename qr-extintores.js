let inspecciones = [];
let extintoresUnicos = [];
let html5QrCode = null;
let extintorActual = null;

// Cargar datos al iniciar
document.addEventListener('DOMContentLoaded', function() {
    cargarDatos();
    document.getElementById('quickFecha').valueAsDate = new Date();
    
    // Configurar formulario de inspección rápida
    document.getElementById('quickInspectionForm').addEventListener('submit', guardarInspeccionRapida);
});

function cargarDatos() {
    try {
        if (typeof(Storage) !== "undefined") {
            const data = localStorage.getItem('inspeccionesData');
            if (data) {
                inspecciones = JSON.parse(data);
                extraerExtintoresUnicos();
                console.log('Datos cargados:', inspecciones.length, 'inspecciones');
                console.log('Extintores únicos:', extintoresUnicos.length);
            }
        }
    } catch (error) {
        console.error('Error al cargar datos:', error);
    }
}

function extraerExtintoresUnicos() {
    const extintoresMap = new Map();
    
    inspecciones.forEach(function(insp) {
        const key = insp.numeroSerie;
        if (!extintoresMap.has(key)) {
            extintoresMap.set(key, {
                numeroSerie: insp.numeroSerie,
                ubicacion: insp.ubicacion,
                tipoExtintor: insp.tipoExtintor,
                ultimaInspeccion: insp.fechaInspeccion,
                proximoMantenimiento: insp.fechaProximoMantenimiento,
                historial: []
            });
        }
        
        // Actualizar si esta inspección es más reciente
        const extintor = extintoresMap.get(key);
        if (insp.fechaInspeccion > extintor.ultimaInspeccion) {
            extintor.ubicacion = insp.ubicacion;
            extintor.tipoExtintor = insp.tipoExtintor;
            extintor.ultimaInspeccion = insp.fechaInspeccion;
            extintor.proximoMantenimiento = insp.fechaProximoMantenimiento;
        }
        
        extintor.historial.push(insp);
    });
    
    extintoresUnicos = Array.from(extintoresMap.values());
}

function cambiarTab(tab) {
    // Ocultar todos los tabs
    document.querySelectorAll('.tab-content').forEach(function(content) {
        content.classList.remove('active');
    });
    document.querySelectorAll('.tab').forEach(function(button) {
        button.classList.remove('active');
    });
    
    // Mostrar tab seleccionado
    document.getElementById('tab-' + tab).classList.add('active');
    event.target.classList.add('active');
    
    // Detener escáner si cambió de tab
    if (tab !== 'escanear' && html5QrCode) {
        detenerEscaneo();
    }
    
    // Cargar contenido según tab
    if (tab === 'listado') {
        mostrarListadoQR();
    }
}

function generarTodosLosQR() {
    if (extintoresUnicos.length === 0) {
        alert('No hay extintores registrados. Crea inspecciones primero en la aplicación principal.');
        return;
    }
    
    const container = document.getElementById('qr-container');
    container.innerHTML = '';
    
    extintoresUnicos.forEach(function(extintor) {
        const card = document.createElement('div');
        card.className = 'qr-card';
        
        const qrData = JSON.stringify({
            serie: extintor.numeroSerie,
            ubicacion: extintor.ubicacion,
            tipo: extintor.tipoExtintor,
            ultimaInsp: extintor.ultimaInspeccion
        });
        
        card.innerHTML = `
            <h3>🔥 ${extintor.numeroSerie}</h3>
            <p><strong>Ubicación:</strong> ${extintor.ubicacion}</p>
            <p><strong>Tipo:</strong> ${extintor.tipoExtintor}</p>
            <p style="font-size: 12px; color: #999; margin-top: 10px;">
                Última inspección: ${new Date(extintor.ultimaInspeccion).toLocaleDateString('es-DO')}
            </p>
            <div class="qr-code" id="qr-${extintor.numeroSerie.replace(/[^a-zA-Z0-9]/g, '_')}"></div>
            <div class="btn-group">
                <button class="btn-small btn-info" onclick="descargarQRIndividual('${extintor.numeroSerie}')">
                    ⬇ Descargar
                </button>
                <button class="btn-small btn-success" onclick="imprimirQRIndividual('${extintor.numeroSerie}')">
                    🖨️ Imprimir
                </button>
            </div>
        `;
        
        container.appendChild(card);
        
        // Generar QR
        setTimeout(function() {
            const qrDiv = document.getElementById('qr-' + extintor.numeroSerie.replace(/[^a-zA-Z0-9]/g, '_'));
            if (qrDiv) {
                qrDiv.innerHTML = '';
                new QRCode(qrDiv, {
                    text: qrData,
                    width: 180,
                    height: 180,
                    colorDark: "#667eea",
                    colorLight: "#ffffff",
                    correctLevel: QRCode.CorrectLevel.H
                });
            }
        }, 100);
    });
    
    alert('✅ Se generaron ' + extintoresUnicos.length + ' códigos QR');
}

function descargarQRIndividual(numeroSerie) {
    const extintor = extintoresUnicos.find(e => e.numeroSerie === numeroSerie);
    if (!extintor) return;
    
    const qrDiv = document.getElementById('qr-' + numeroSerie.replace(/[^a-zA-Z0-9]/g, '_'));
    const canvas = qrDiv.querySelector('canvas');
    
    if (canvas) {
        const link = document.createElement('a');
        link.download = 'QR_' + numeroSerie + '.png';
        link.href = canvas.toDataURL();
        link.click();
    }
}

function imprimirQRIndividual(numeroSerie) {
    const card = document.querySelector(`#qr-${numeroSerie.replace(/[^a-zA-Z0-9]/g, '_')}`).closest('.qr-card');
    
    const ventanaImpresion = window.open('', '_blank');
    ventanaImpresion.document.write(`
        <html>
        <head>
            <title>QR - ${numeroSerie}</title>
            <style>
                body { font-family: Arial, sans-serif; text-align: center; padding: 20px; }
                .qr-card { border: 2px solid #667eea; padding: 20px; border-radius: 10px; display: inline-block; }
                h3 { color: #667eea; margin-bottom: 10px; }
                p { margin: 5px 0; }
            </style>
        </head>
        <body>
            ${card.outerHTML}
            <script>
                window.onload = function() {
                    window.print();
                    setTimeout(function() { window.close(); }, 100);
                };
            </script>
        </body>
        </html>
    `);
    ventanaImpresion.document.close();
}

function imprimirQRs() {
    if (extintoresUnicos.length === 0) {
        alert('No hay QR generados para imprimir');
        return;
    }
    
    window.print();
}

function iniciarEscaneo() {
    const readerDiv = document.getElementById('reader');
    
    if (!html5QrCode) {
        html5QrCode = new Html5Qrcode("reader");
    }
    
    html5QrCode.start(
        { facingMode: "environment" },
        {
            fps: 10,
            qrbox: { width: 250, height: 250 }
        },
        function(decodedText) {
            console.log('QR Escaneado:', decodedText);
            procesarQREscaneado(decodedText);
            detenerEscaneo();
        },
        function(error) {
            // Error de escaneo (normal, sigue intentando)
        }
    ).catch(function(err) {
        console.error('Error al iniciar cámara:', err);
        alert('No se pudo acceder a la cámara. Por favor, permite el acceso a la cámara o usa el código manual.');
    });
}

function detenerEscaneo() {
    if (html5QrCode && html5QrCode.isScanning) {
        html5QrCode.stop().then(function() {
            console.log('Escaneo detenido');
        }).catch(function(err) {
            console.error('Error al detener:', err);
        });
    }
}

function buscarPorCodigo() {
    const codigo = document.getElementById('codigoManual').value.trim();
    if (!codigo) {
        alert('Por favor ingresa un código');
        return;
    }
    
    const extintor = extintoresUnicos.find(e => e.numeroSerie === codigo);
    if (extintor) {
        const qrData = JSON.stringify({
            serie: extintor.numeroSerie,
            ubicacion: extintor.ubicacion,
            tipo: extintor.tipoExtintor,
            ultimaInsp: extintor.ultimaInspeccion
        });
        procesarQREscaneado(qrData);
    } else {
        alert('❌ No se encontró un extintor con el código: ' + codigo);
    }
}

function procesarQREscaneado(qrText) {
    try {
        const data = JSON.parse(qrText);
        
        // BUSCAR EN LA BASE DE DATOS COMPLETA
        let extintorEncontrado = null;
        let empresaDelExtintor = null;
        
        // Buscar en todas las empresas
        const empresasData = localStorage.getItem('empresasData');
        const extintoresDBData = localStorage.getItem('extintoresDB');
        
        if (extintoresDBData) {
            const dbExtintores = JSON.parse(extintoresDBData);
            
            // Buscar el extintor por serie
            for (let empresaId in dbExtintores) {
                if (dbExtintores[empresaId][data.serie]) {
                    extintorEncontrado = dbExtintores[empresaId][data.serie];
                    empresaDelExtintor = empresaId;
                    break;
                }
            }
        }
        
        if (!extintorEncontrado) {
            alert('❌ Extintor no encontrado en el sistema.\n\nPuede que necesites registrarlo primero.');
            return;
        }
        
        extintorActual = extintorEncontrado;
        
        // Cargar datos de la empresa
        let nombreEmpresa = 'Desconocida';
        if (empresasData) {
            const empresas = JSON.parse(empresasData);
            const empresa = empresas.find(function(e) { return e.id == empresaDelExtintor; });
            if (empresa) {
                nombreEmpresa = empresa.nombre;
            }
        }
        
        mostrarInfoExtintorCompleta(extintorEncontrado, nombreEmpresa);
        precargarFormularioInspeccion(extintorEncontrado);
        document.getElementById('formulario-inspeccion').style.display = 'block';
        
        // Scroll suave al formulario
        document.getElementById('formulario-inspeccion').scrollIntoView({ behavior: 'smooth' });
        
    } catch (error) {
        console.error('Error al procesar QR:', error);
        alert('❌ Código QR inválido');
    }
}

function mostrarInfoExtintorCompleta(extintor, nombreEmpresa) {
    const container = document.getElementById('extintor-info-container');
    
    const diasDesdeUltima = Math.floor((new Date() - new Date(extintor.ultimaInspeccion)) / (1000 * 60 * 60 * 24));
    const diasHastaProxima = Math.floor((new Date(extintor.proximoMantenimiento) - new Date()) / (1000 * 60 * 60 * 24));
    
    let alertaMantenimiento = '';
    if (diasHastaProxima < 0) {
        alertaMantenimiento = '<div class="alert" style="background: #f8d7da; border-color: #dc3545; color: #721c24; padding: 15px; border-radius: 10px; margin-bottom: 15px;">⚠️ <strong>Mantenimiento Vencido!</strong> Hace ' + Math.abs(diasHastaProxima) + ' días</div>';
    } else if (diasHastaProxima <= 7) {
        alertaMantenimiento = '<div class="alert alert-info">🔔 <strong>Mantenimiento Próximo:</strong> En ' + diasHastaProxima + ' días</div>';
    }
    
    let estadoBadge = '';
    if (extintor.ultimoEstado === 'aprobado') {
        estadoBadge = '<span style="background: #d4edda; color: #155724; padding: 8px 15px; border-radius: 20px; font-size: 13px; font-weight: 600;">✓ ÚLTIMA INSPECCIÓN APROBADA</span>';
    } else {
        estadoBadge = '<span style="background: #f8d7da; color: #721c24; padding: 8px 15px; border-radius: 20px; font-size: 13px; font-weight: 600;">✗ REQUIRIÓ ATENCIÓN</span>';
    }
    
    container.innerHTML = `
        <div class="alert alert-success">
            ✅ <strong>Extintor Encontrado en Base de Datos!</strong> ${extintor.numeroSerie}
        </div>
        ${alertaMantenimiento}
        <div class="extintor-info">
            <h3>📋 Información del Extintor</h3>
            <div class="info-grid">
                <div class="info-item">
                    <strong>🏢 Empresa</strong>
                    ${nombreEmpresa}
                </div>
                <div class="info-item">
                    <strong>Número de Serie</strong>
                    ${extintor.numeroSerie}
                </div>
                <div class="info-item">
                    <strong>Ubicación</strong>
                    ${extintor.ubicacion}
                </div>
                <div class="info-item">
                    <strong>Tipo</strong>
                    ${extintor.tipoExtintor}
                </div>
                <div class="info-item">
                    <strong>Primera Inspección</strong>
                    ${new Date(extintor.fechaPrimeraInspeccion).toLocaleDateString('es-DO')}
                </div>
                <div class="info-item">
                    <strong>Última Inspección</strong>
                    ${new Date(extintor.ultimaInspeccion).toLocaleDateString('es-DO')} (hace ${diasDesdeUltima} días)
                </div>
                <div class="info-item">
                    <strong>Próximo Mantenimiento</strong>
                    ${new Date(extintor.proximoMantenimiento).toLocaleDateString('es-DO')}
                </div>
                <div class="info-item">
                    <strong>Total Inspecciones</strong>
                    ${extintor.totalInspecciones} registradas
                </div>
            </div>
            <div style="margin-top: 15px; padding: 15px; background: #e3f2fd; border-radius: 8px;">
                <h4 style="color: #1976d2; margin-bottom: 10px;">📊 Última Inspección Registrada</h4>
                <p style="margin: 5px 0;"><strong>Inspector:</strong> ${extintor.ultimoInspector}</p>
                <p style="margin: 5px 0;">${estadoBadge}</p>
                ${extintor.ultimasObservaciones ? '<p style="margin: 5px 0;"><strong>Observaciones:</strong> ' + extintor.ultimasObservaciones + '</p>' : ''}
            </div>
        </div>
    `;
}

function precargarFormularioInspeccion(extintor) {
    // PRE-CARGAR DATOS DEL EXTINTOR
    // Nota: Estos campos deberían estar deshabilitados o en modo solo-lectura
    // porque los datos vienen de la base de datos
    
    // Si quieres mostrar los datos previos como referencia, puedes usar esto:
    const ultimasVerificaciones = extintor.ultimasVerificaciones || [];
    
    // Marcar las verificaciones de la última inspección como referencia
    document.querySelectorAll('input[name="qverificacion"]').forEach(function(checkbox) {
        const labelText = checkbox.nextElementSibling.textContent;
        const estabaAprobado = ultimasVerificaciones.includes(labelText);
        
        // Opcional: Pre-marcar si estaba aprobado antes
        // checkbox.checked = estabaAprobado;
        
        // O simplemente no marcar nada para que sea una inspección nueva
        checkbox.checked = false;
    });
}

function mostrarInfoExtintor(extintor) {
    const container = document.getElementById('extintor-info-container');
    
    const diasDesdeUltima = Math.floor((new Date() - new Date(extintor.ultimaInspeccion)) / (1000 * 60 * 60 * 24));
    const diasHastaProxima = Math.floor((new Date(extintor.proximoMantenimiento) - new Date()) / (1000 * 60 * 60 * 24));
    
    let alertaMantenimiento = '';
    if (diasHastaProxima < 0) {
        alertaMantenimiento = '<div class="alert alert-warning" style="background: #f8d7da; border-color: #dc3545; color: #721c24;">⚠️ <strong>Mantenimiento Vencido!</strong> Hace ' + Math.abs(diasHastaProxima) + ' días</div>';
    } else if (diasHastaProxima <= 7) {
        alertaMantenimiento = '<div class="alert alert-info">🔔 <strong>Mantenimiento Próximo:</strong> En ' + diasHastaProxima + ' días</div>';
    }
    
    container.innerHTML = `
        <div class="alert alert-success">
            ✅ <strong>Extintor Encontrado!</strong> ${extintor.numeroSerie}
        </div>
        ${alertaMantenimiento}
        <div class="extintor-info">
            <h3>📋 Información del Extintor</h3>
            <div class="info-grid">
                <div class="info-item">
                    <strong>Número de Serie</strong>
                    ${extintor.numeroSerie}
                </div>
                <div class="info-item">
                    <strong>Ubicación</strong>
                    ${extintor.ubicacion}
                </div>
                <div class="info-item">
                    <strong>Tipo</strong>
                    ${extintor.tipoExtintor}
                </div>
                <div class="info-item">
                    <strong>Última Inspección</strong>
                    ${new Date(extintor.ultimaInspeccion).toLocaleDateString('es-DO')} (hace ${diasDesdeUltima} días)
                </div>
                <div class="info-item">
                    <strong>Próximo Mantenimiento</strong>
                    ${new Date(extintor.proximoMantenimiento).toLocaleDateString('es-DO')}
                </div>
                <div class="info-item">
                    <strong>Total Inspecciones</strong>
                    ${extintor.historial.length} registradas
                </div>
            </div>
        </div>
    `;
}

function guardarInspeccionRapida(e) {
    e.preventDefault();
    
    if (!extintorActual) {
        alert('Error: No hay extintor seleccionado');
        return;
    }
    
    const checkboxes = document.querySelectorAll('input[name="qverificacion"]:checked');
    const verificaciones = Array.from(checkboxes).map(function(cb) {
        return cb.nextElementSibling.textContent;
    });
    const totalChecks = 6;
    const checksAprobados = verificaciones.length;
    
    const fechaInspeccion = new Date(document.getElementById('quickFecha').value);
    const diasMantenimiento = parseInt(document.getElementById('quickProximoMantenimiento').value) || 30;
    const fechaProximoMantenimiento = new Date(fechaInspeccion);
    fechaProximoMantenimiento.setDate(fechaProximoMantenimiento.getDate() + diasMantenimiento);
    
    const nuevaInspeccion = {
        id: Date.now(),
        empresaId: extintorActual.empresaId,  // DESDE LA BASE DE DATOS
        empresaNombre: extintorActual.empresaNombre,  // DESDE LA BASE DE DATOS
        ubicacion: extintorActual.ubicacion,
        tipoExtintor: extintorActual.tipoExtintor,
        numeroSerie: extintorActual.numeroSerie,
        fechaInspeccion: document.getElementById('quickFecha').value,
        fechaProximoMantenimiento: fechaProximoMantenimiento.toISOString().split('T')[0],
        inspector: document.getElementById('quickInspector').value,
        verificaciones: verificaciones,
        checksAprobados: checksAprobados,
        totalChecks: totalChecks,
        observaciones: document.getElementById('quickObservaciones').value,
        fotos: [],
        estado: checksAprobados === totalChecks ? 'aprobado' : 'rechazado',
        metodo: 'qr-scan'
    };
    
    // Cargar inspecciones actuales
    let todasInspecciones = [];
    try {
        const data = localStorage.getItem('inspeccionesData');
        if (data) {
            todasInspecciones = JSON.parse(data);
        }
    } catch (error) {
        console.error('Error al cargar inspecciones:', error);
    }
    
    // Agregar nueva inspección
    todasInspecciones.push(nuevaInspeccion);
    
    // ACTUALIZAR BASE DE DATOS DE EXTINTORES
    actualizarExtintorEnDBDesdeQR(nuevaInspeccion);
    
    // Guardar
    try {
        localStorage.setItem('inspeccionesData', JSON.stringify(todasInspecciones));
        
        alert('✅ Inspección guardada exitosamente!\n\n' +
              'Empresa: ' + extintorActual.empresaNombre + '\n' +
              'Extintor: ' + extintorActual.numeroSerie + '\n' +
              'Estado: ' + (nuevaInspeccion.estado === 'aprobado' ? 'Aprobado ✓' : 'Requiere Atención ✗') + '\n' +
              'Verificaciones: ' + checksAprobados + '/' + totalChecks + '\n' +
              'Total de inspecciones para este extintor: ' + (extintorActual.totalInspecciones + 1));
        
        // Limpiar formulario
        document.getElementById('quickInspectionForm').reset();
        document.getElementById('quickFecha').valueAsDate = new Date();
        document.getElementById('quickProximoMantenimiento').value = '30';
        
        // Ocultar formulario
        document.getElementById('formulario-inspeccion').style.display = 'none';
        document.getElementById('extintor-info-container').innerHTML = '';
        document.getElementById('codigoManual').value = '';
        
        // Recargar datos
        cargarDatos();
        
        // Scroll al inicio
        window.scrollTo({ top: 0, behavior: 'smooth' });
        
    } catch (error) {
        console.error('Error al guardar:', error);
        alert('❌ Error al guardar la inspección. Por favor intenta de nuevo.');
    }
}

function actualizarExtintorEnDBDesdeQR(inspeccion) {
    try {
        const extintoresDBData = localStorage.getItem('extintoresDB');
        let extintoresDB = extintoresDBData ? JSON.parse(extintoresDBData) : {};
        
        const empresaId = inspeccion.empresaId;
        const serie = inspeccion.numeroSerie;
        
        if (!extintoresDB[empresaId]) {
            extintoresDB[empresaId] = {};
        }
        
        if (extintoresDB[empresaId][serie]) {
            // Actualizar extintor existente
            extintoresDB[empresaId][serie].ultimaInspeccion = inspeccion.fechaInspeccion;
            extintoresDB[empresaId][serie].proximoMantenimiento = inspeccion.fechaProximoMantenimiento;
            extintoresDB[empresaId][serie].totalInspecciones++;
            extintoresDB[empresaId][serie].ultimoEstado = inspeccion.estado;
            extintoresDB[empresaId][serie].ultimasVerificaciones = inspeccion.verificaciones;
            extintoresDB[empresaId][serie].ultimoInspector = inspeccion.inspector;
            extintoresDB[empresaId][serie].ultimasObservaciones = inspeccion.observaciones;
            
            localStorage.setItem('extintoresDB', JSON.stringify(extintoresDB));
            console.log('Extintor actualizado en DB');
        }
    } catch (error) {
        console.error('Error al actualizar DB:', error);
    }
}

function mostrarListadoQR() {
    const container = document.getElementById('listado-container');
    
    if (extintoresUnicos.length === 0) {
        container.innerHTML = '<div class="no-data"><h3>No hay extintores registrados</h3></div>';
        return;
    }
    
    let html = '<div style="margin-bottom: 20px;">';
    html += '<p><strong>Total de extintores:</strong> ' + extintoresUnicos.length + '</p>';
    html += '</div>';
    
    html += '<div class="qr-grid">';
    
    extintoresUnicos.forEach(function(extintor) {
        const diasHastaProxima = Math.floor((new Date(extintor.proximoMantenimiento) - new Date()) / (1000 * 60 * 60 * 24));
        let alertaColor = diasHastaProxima < 0 ? '#dc3545' : (diasHastaProxima <= 7 ? '#ffc107' : '#28a745');
        
        html += '<div class="qr-card">';
        html += '<h3>🔥 ' + extintor.numeroSerie + '</h3>';
        html += '<p><strong>Ubicación:</strong> ' + extintor.ubicacion + '</p>';
        html += '<p><strong>Tipo:</strong> ' + extintor.tipoExtintor + '</p>';
        html += '<p style="font-size: 12px; color: #666; margin-top: 5px;">';
        html += 'Última inspección: ' + new Date(extintor.ultimaInspeccion).toLocaleDateString('es-DO');
        html += '</p>';
        html += '<p style="font-size: 12px; color: ' + alertaColor + '; font-weight: 600; margin-top: 5px;">';
        if (diasHastaProxima < 0) {
            html += '⚠️ Mantenimiento vencido';
        } else if (diasHastaProxima <= 7) {
            html += '🔔 Mantenimiento en ' + diasHastaProxima + ' días';
        } else {
            html += '✓ Al día';
        }
        html += '</p>';
        html += '<div class="qr-code" id="qr-list-' + extintor.numeroSerie.replace(/[^a-zA-Z0-9]/g, '_') + '"></div>';
        html += '<p style="font-size: 11px; color: #999; margin-top: 10px;">' + extintor.historial.length + ' inspección(es)</p>';
        html += '</div>';
    });
    
    html += '</div>';
    
    container.innerHTML = html;
    
    // Generar QRs
    setTimeout(function() {
        extintoresUnicos.forEach(function(extintor) {
            const qrData = JSON.stringify({
                serie: extintor.numeroSerie,
                ubicacion: extintor.ubicacion,
                tipo: extintor.tipoExtintor,
                ultimaInsp: extintor.ultimaInspeccion
            });
            
            const qrDiv = document.getElementById('qr-list-' + extintor.numeroSerie.replace(/[^a-zA-Z0-9]/g, '_'));
            if (qrDiv) {
                qrDiv.innerHTML = '';
                new QRCode(qrDiv, {
                    text: qrData,
                    width: 180,
                    height: 180,
                    colorDark: "#667eea",
                    colorLight: "#ffffff",
                    correctLevel: QRCode.CorrectLevel.H
                });
            }
        });
    }, 100);
}

function descargarTodosPDF() {
    if (typeof jsPDF === 'undefined') {
        alert('Error: No se pudo cargar la librería de PDF');
        return;
    }
    
    if (extintoresUnicos.length === 0) {
        alert('No hay extintores para generar PDF');
        return;
    }
    
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    
    // Obtener configuración de empresa
    let nombreEmpresa = 'Sistema de Inspección de Extintores';
    try {
        const config = JSON.parse(localStorage.getItem('configuracionEmpresa') || '{}');
        nombreEmpresa = config.nombreEmpresa || nombreEmpresa;
    } catch (e) {}
    
    // Portada
    doc.setFillColor(102, 126, 234);
    doc.rect(0, 0, pageWidth, 60, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.setFont(undefined, 'bold');
    doc.text('CÓDIGOS QR - EXTINTORES', pageWidth / 2, 30, { align: 'center' });
    
    doc.setFontSize(12);
    doc.text(nombreEmpresa, pageWidth / 2, 45, { align: 'center' });
    
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(10);
    doc.text('Fecha: ' + new Date().toLocaleDateString('es-DO'), pageWidth / 2, 70, { align: 'center' });
    doc.text('Total de extintores: ' + extintoresUnicos.length, pageWidth / 2, 78, { align: 'center' });
    
    // Generar una página por cada 4 extintores (2x2)
    let yPos = 95;
    let xPos = 15;
    let contador = 0;
    
    extintoresUnicos.forEach(function(extintor, index) {
        if (contador === 4) {
            doc.addPage();
            yPos = 20;
            xPos = 15;
            contador = 0;
        }
        
        // Crear QR en canvas temporal
        const tempDiv = document.createElement('div');
        tempDiv.style.display = 'none';
        document.body.appendChild(tempDiv);
        
        const qrData = JSON.stringify({
            serie: extintor.numeroSerie,
            ubicacion: extintor.ubicacion,
            tipo: extintor.tipoExtintor,
            ultimaInsp: extintor.ultimaInspeccion
        });
        
        new QRCode(tempDiv, {
            text: qrData,
            width: 180,
            height: 180,
            colorDark: "#667eea",
            colorLight: "#ffffff",
            correctLevel: QRCode.CorrectLevel.H
        });
        
        setTimeout(function() {
            const canvas = tempDiv.querySelector('canvas');
            if (canvas) {
                const qrImage = canvas.toDataURL('image/png');
                
                // Añadir al PDF
                doc.setDrawColor(102, 126, 234);
                doc.setLineWidth(0.5);
                doc.rect(xPos, yPos, 85, 100);
                
                doc.setFontSize(11);
                doc.setFont(undefined, 'bold');
                doc.text(extintor.numeroSerie, xPos + 42.5, yPos + 8, { align: 'center' });
                
                doc.addImage(qrImage, 'PNG', xPos + 10, yPos + 12, 65, 65);
                
                doc.setFontSize(9);
                doc.setFont(undefined, 'normal');
                doc.text('Ubicación: ' + extintor.ubicacion.substring(0, 20), xPos + 42.5, yPos + 82, { align: 'center' });
                doc.text('Tipo: ' + extintor.tipoExtintor, xPos + 42.5, yPos + 88, { align: 'center' });
                doc.setFontSize(7);
                doc.text('Última inspección: ' + new Date(extintor.ultimaInspeccion).toLocaleDateString('es-DO'), xPos + 42.5, yPos + 94, { align: 'center' });
            }
            
            document.body.removeChild(tempDiv);
        }, 50 * index);
        
        // Posicionar siguiente QR
        if (contador % 2 === 0) {
            xPos = 110;
        } else {
            xPos = 15;
            yPos += 110;
        }
        
        contador++;
    });
    
    // Esperar a que se generen todos los QRs y luego guardar
    setTimeout(function() {
        // Pie de página en todas las páginas
        const totalPages = doc.internal.getNumberOfPages();
        for (let i = 1; i <= totalPages; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            doc.setTextColor(150, 150, 150);
            doc.text('Página ' + i + ' de ' + totalPages, pageWidth / 2, pageHeight - 10, { align: 'center' });
            doc.text(nombreEmpresa, pageWidth / 2, pageHeight - 5, { align: 'center' });
        }
        
        doc.save('Codigos_QR_Extintores_' + new Date().toISOString().split('T')[0] + '.pdf');
        alert('✅ PDF generado con ' + extintoresUnicos.length + ' códigos QR');
    }, extintoresUnicos.length * 100);
}

console.log('Sistema QR cargado correctamente');